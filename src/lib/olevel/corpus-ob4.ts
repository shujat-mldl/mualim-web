import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB4 Paper 2 Directed Writing Corpus — 8 deep 5-Stage lessons (`ob4-l1`..`ob4-l8`)
 * covering Cambridge 1123 Sec A (25m), IGCSE 0500 (40m), IGCSE 0510 (120–160w),
 * and FBISE/BISE formal letters & reports. Includes dual opposing stimulus texts,
 * genre convention locks, Band 3 -> Band 5 Redline Surgery, and Blind Examiner Calibration.
 */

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

export const OB4_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob4-l1',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 1,
    title: 'Evaluating Opposing Stimulus Texts Without Fence-Sitting (R3)',
    summary:
      'Weigh, challenge, and expose hidden assumptions across two opposing viewpoints.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['R3_analyze_evaluate', 'W1_articulate_experience'],
    errorGenomeFocus: ['EG-OB-05'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l2',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 2,
    title: 'Persuasive Speeches: Opening Hooks, Audience Address & Rhetoric',
    summary:
      'Write commanding assembly and council speeches with controlled rhetorical pace.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W4_register_audience', 'R3_analyze_evaluate'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-08'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l3',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 3,
    title: 'Formal Letters & Policy Emails: Modern Diplomatic Authority',
    summary:
      'Craft razor-sharp letters to principals, editors, and municipal directors free of colonial clichés.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W4_register_audience', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-07'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l4',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 4,
    title: 'Structured Formal Reports: Findings, Risks & Recommendations',
    summary:
      'Organize clear subheaded reports synthesizing survey findings for school or civic committees.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W2_organize_structure', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-05'],
    trackRelevance: ['cambridge_1123', 'igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l5',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 5,
    title: 'Magazine & Newspaper Articles: Headlines, Angles & Reader Appeal',
    summary:
      'Balance vivid journalistic voice with rigorous stimulus-based evaluation.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W4_register_audience', 'W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l6',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 6,
    title:
      'IGCSE 0500 Extended Response: Persona Transformation (Journal/Interview)',
    summary:
      'Inhabit a character’s authentic voice while weaving implicit Text C details seamlessly.',
    deliveryWave: 3,
    estimatedTotalMin: 35,
    targetAos: ['R2_implicit_attitude', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-05'],
    trackRelevance: ['igcse_0500'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l7',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 7,
    title:
      'IGCSE 0510 Informative Emails, Reviews & Balanced Articles (120–160w)',
    summary:
      'Hit every content bullet cleanly with crisp register control for high 0510 Paper 1 marks.',
    deliveryWave: 3,
    estimatedTotalMin: 30,
    targetAos: ['W2_organize_structure', 'W4_register_audience'],
    errorGenomeFocus: ['EG-OB-08', 'EG-OB-07'],
    trackRelevance: ['igcse_0510'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'authored',
  },
  {
    id: 'ob4-l8',
    moduleId: 'ob4',
    moduleCode: 'OB4',
    orderIndex: 8,
    title: 'Directed Writing Redline Surgery & Blind Examiner Calibration',
    summary:
      'Upgrade a Band 3 (13/25) script to Band 5 (23/25) and calibrate your grading eye.',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetAos: ['R3_analyze_evaluate', 'W4_register_audience', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-07', 'EG-OB-08'],
    trackRelevance: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
];

export const OB4_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB4-L1: Evaluating Opposing Stimulus Texts Without Fence-Sitting (R3)
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Paper 2 Section A (25 marks: 10 Reading + 15 Writing) and IGCSE 0500 Paper 2 Q1 (40 marks) DO NOT reward neutral summary of Text 1 followed by Text 2. To enter Band 5 Reading (R3), you must interrogate hidden assumptions, expose practical flaws, and take a principled, evidence-grounded stance.',
        pakistaniMarkLossTrap:
          'Writing "Both texts have merits and demerits; therefore everyone can decide for themselves" (neutral fence-sitting, EG-OB-05) while lifting 6-word chunks straight out of Text 1.',
        aStarShiftRule:
          'Use the Concede -> Expose -> Propose frame: acknowledge one genuine merit in the opposing text, immediately dismantle its overlooked real-world flaw, and offer a grounded recommendation.',
        urduSummary:
          'Directed Writing میں دونوں متن کا غیر جانبدار خلاصہ کافی نہیں؛ Band 5 کے لیے مخالف دلیل کی پوشیدہ کمزوری کو بے نقاب کریں اور ٹھوس موقف اپنائیں۔',
        timeAllocationRows: [
          {
            section: 'Annotate Text 1 & Text 2 Hidden Flaws',
            marks: 'R3 Prep',
            timeBudget: '10 min',
            targetPace: 'Spot 2 weak assumptions',
          },
          {
            section: 'Draft Evaluative Response (250–350w)',
            marks: '25 / 50',
            timeBudget: '40 min',
            targetPace: '4 crisp own-words paragraphs',
          },
          {
            section: 'Lift, Calque & Comma-Splice Sweep',
            marks: 'W5 Guard',
            timeBudget: '10 min',
            targetPace: 'Verify 0 lifts & sharp stance',
          },
        ],
        microCheck: {
          questionText:
            'Text 1 claims a 4-day school week automatically cuts transport fuel by 20% and boosts student rest. What elevates your response from Band 3 summary into Band 5 R3 evaluation?',
          options: [
            'Conceding fuel savings while exposing how packing 35 lessons into four 9-hour days triggers late-afternoon exhaustion and childcare strain.',
            'Ignoring Text 1 completely and writing only about your favourite hobby.',
            'Copying the 20% bus-fuel saving claim verbatim from Text 1 and concluding diplomatically that both policy proposals make equally fair points.',
          ],
          correctAnswer:
            'Conceding fuel savings while exposing how packing 35 lessons into four 9-hour days triggers late-afternoon exhaustion and childcare strain.',
          examinerExplanation:
            'Challenging an unstated consequence proves Level 5 R3 critical evaluation.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare passive summary against authoritative Band 5 counter-evaluation.',
        pairs: [
          {
            id: 'ob4-l1-c1',
            label: 'Exposing Flawed Assumptions vs. Neutral Fence-Sitting',
            weakBandLabel: 'Band 2 (12/25) — Fence-Sitting Summary',
            weakScript:
              'Text 1 says a four-day week saves electricity and transport money. Text 2 says longer school days make younger children tired. Both sides are important to think about.',
            targetBandLabel: 'Band 5 (23/25) — Incisive R3 Counter-Evaluation',
            targetScript:
              'While advocates rightly note a twenty-percent cut in commuter vans, their budget model overlooks an obvious classroom reality: compressing laboratory science into nine-hour marathons drains concentration precisely during afternoon practicals.',
            examinerAnnotation:
              'Concedes fuel savings, then exposes afternoon cognitive decline in fresh syntax.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l1-c2',
            label: 'Synthesizing Both Texts Into One Nuanced Solution',
            weakBandLabel: 'Band 2 — Disconnected Blocks',
            weakScript:
              'Paragraph 2 is about Text 1. Paragraph 3 is about Text 2. That is my opinion.',
            targetBandLabel: 'Band 5 — Integrated Compromise Proposal',
            targetScript:
              'Rather than forcing weary ten-year-olds through dusk schedules, piloting a flexible Friday lab-and-project morning preserves fuel savings for senior self-study without abandoning working families.',
            examinerAnnotation:
              'Weaves both stimulus concerns into one mature policy proposal.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l1-c3',
            label: 'Zero 5-Word Stimulus Lifting',
            weakBandLabel: 'Band 1 — Lifted Sentence',
            weakScript:
              'Working parents face expensive private supervision costs on unsupervised Fridays across crowded urban households.',
            targetBandLabel: 'Band 5 — Clean Own-Words Rebuilding',
            targetScript:
              'Salaried households would inevitably shoulder unplanned Friday childcare expenses.',
            examinerAnnotation:
              'Tight, original phrasing with zero multi-word copy.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Diagnose four Directed Writing evaluation choices before entering the 3-Tab Studio.',
        items: [
          {
            id: 'ob4-l1-t1',
            stimulusLine:
              'Text 1 praises extra rest on a 3-day weekend; Text 2 warns of evening homework backlog.',
            questionText: 'Which opening line signals Band 5 R3 evaluation immediately?',
            options: [
              'I beg to state that four days are fewer than five days.',
              'Although a three-day weekend appears restful on paper, lengthening Monday-to-Thursday shifts merely shifts fatigue rather than curing it.',
              'There are two contrasting timetable articles printed above and both writers naturally present several positive advantages alongside negative ideas for schools.',
            ],
            correctAnswer:
              'Although a three-day weekend appears restful on paper, lengthening Monday-to-Thursday shifts merely shifts fatigue rather than curing it.',
            explanation:
              'Takes an immediate evaluative angle using crisp concessive syntax.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l1-t2',
            stimulusLine:
              'Cambridge 1123 Paper 2 Section A word target.',
            questionText: 'What is the ideal target word window for a 25-mark Directed Writing task?',
            options: [
              '90 words in bullet form.',
              '750 words copying half of both stimulus texts.',
              '250–350 tightly structured words across 4 clear paragraphs.',
            ],
            correctAnswer:
              '250–350 tightly structured words across 4 clear paragraphs.',
            explanation:
              '250–350 words balances deep R3 evaluation with spotless W5 accuracy.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob4-l1-t3',
            stimulusLine:
              'A candidate mentions ideas ONLY from Text 1 because they strongly agree with Text 1.',
            questionText: 'Why does ignoring Text 2 cap Reading marks in Band 2–3?',
            options: [
              'Full R3 credit requires weighing and engaging with arguments across BOTH stimulus texts.',
              'Text 2 always carries the official hidden Cambridge stance, so agreeing blindly with Text 2 guarantees full reading marks.',
              'Examiners dislike agreeing with Text 1.',
            ],
            correctAnswer:
              'Full R3 credit requires weighing and engaging with arguments across BOTH stimulus texts.',
            explanation:
              'Always engage and counter-weigh both sides even when holding a firm stance.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l1-t4',
            stimulusLine:
              'A candidate copies a 7-word statistical clause straight from Text 2.',
            questionText: 'How does that affect the Reading score?',
            options: [
              'Only Paper 1 penalizes lifting.',
              'Examiners withhold own-words synthesis credit whenever candidates lift multi-word stimulus chains verbatim.',
              'Copying exact multi-word evidence lines verbatim from Text 1 demonstrates faithful reading accuracy and boosts R3 marks.',
            ],
            correctAnswer:
              'Examiners withhold own-words synthesis credit whenever candidates lift multi-word stimulus chains verbatim.',
            explanation:
              'Paraphrase all stimulus evidence freshly (EG-OB-01).',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section A · Dual-Stimulus Evaluation (1123 / 0500)',
        examConditionLabel: '25 Marks (10 R1–R3 + 15 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'formal_letter',
          audienceLabel: 'Chair of the School Board of Governors',
          registerLabel: 'Modern Diplomatic Formal Authority',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Modern formal salutation ("Dear Chair of Governors,") — zero "Respected Sir, I beg to state"',
            'Evaluate BOTH Text 1 (4-day week savings) AND Text 2 (afternoon fatigue & childcare risks)',
            'Expose at least 1 hidden flaw rather than sitting neutrally on the fence',
            'Close cleanly with "Yours sincerely," and full name',
          ],
          taskInstruction:
            'Write a formal letter (250–350 words) to the Chair of the School Board evaluating both proposals on introducing a 4-day school week with longer daily hours. Weigh the competing claims critically and recommend a practical policy.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Pro-Proposal Administrative Memo',
              authorVoice: 'District Operations Consultant',
              text: 'Switching secondary campuses to a four-day teaching week—extending Monday through Thursday by ninety minutes while keeping Fridays closed—offers immediate relief to strained urban school budgets. Eliminating one full day of diesel bus runs and generator cooling cuts monthly utility and transport expenditure by nearly twenty percent. Moreover, teachers report that uninterrupted three-day weekends give exhausted teenagers space for independent revision, sports training, and family rest, reducing Monday absenteeism markedly. Pilot academies in two rural districts observed quieter hallways and higher teacher retention once staff gained an extra grading day free from classroom noise.',
              hiddenFlawHint:
                'Rural pilot results assume low commute congestion and overlook afternoon heat/concentration crashes during 9-hour school days.',
            },
            {
              id: 't2',
              label: 'Text 2 · Parent & Science Faculty Response',
              authorVoice: 'Senior Biology Coordinator & Parent Council',
              text: 'Compressing thirty-five rigorous periods into four marathon days looks tidy on an accounting spreadsheet yet ignores adolescent biology and household realities. By four o’clock on a warm afternoon, even motivated ninth-graders struggle to retain quantitative chemistry equations or run safe microscope practicals, meaning the extra ninety minutes yield diminishing academic returns. Equally concerning, working parents in dual-income city households cannot simply abandon Friday shifts; closing campuses leaves younger siblings unsupervised or forces families into expensive private daycare. If schools genuinely wish to cut burnout and fuel waste, staggered hybrid lab mornings offer far less disruption than abolishing Friday altogether.',
              hiddenFlawHint:
                'Does not directly solve school transport fuel costs unless senior self-study rotation trims van trips.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-fuel-budget',
              label: 'Fuel / utility savings & teacher retention claim (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['fuel'], ['utility'], ['budget'], ['transport', 'cost'], ['electricity']],
            },
            {
              id: 'a-rest-revision',
              label: 'Three-day weekend rest / independent revision claim (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['weekend'], ['revision'], ['absentee'], ['retention'], ['burnout']],
            },
            {
              id: 'a-fatigue-labs',
              label: 'Late-afternoon exhaustion & diminished science/practical focus (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['fatigue'], ['exhaust'], ['afternoon'], ['concentration'], ['practical'], ['science']],
            },
            {
              id: 'a-childcare',
              label: 'Working parents’ Friday childcare burden & supervision risks (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['childcare'], ['working parent'], ['supervis'], ['daycare'], ['dual-income'], ['sibling']],
            },
            {
              id: 'a-compromise',
              label: 'Practical alternative (staggered / senior hybrid Friday model)',
              sourceTextId: 't2',
              keywordGroups: [['hybrid'], ['staggered'], ['pilot'], ['alternative'], ['compromise'], ['optional'], ['senior']],
            },
          ],
          modelBand5Script:
            'Dear Chair of Governors,\n\nI am writing to evaluate the proposed four-day teaching timetable ahead of next month’s board vote. While trimming campus operating costs merits serious attention, compressing five days of instruction into four extended shifts is ultimately shortsighted; a targeted compromise would achieve fiscal savings without undermining academic focus or family stability.\n\nProponents understandably emphasize that cancelling Friday bus routes and generator hours could trim monthly transport and utility outlays by roughly a fifth, while giving overstretched teachers uninterrupted grading time. However, citing small rural pilot schools overlooks our city’s acute afternoon heat and traffic strain. Expecting fourteen-year-olds to absorb complex mathematics or conduct safe laboratory practicals near four o’clock ignores how rapidly adolescent concentration declines after six consecutive periods. Far from curing burnout, nine-hour school days merely repackage exhaustion into midweek fatigue.\n\nEqually flawed is the assumption that every household can accommodate an empty Friday. For dual-income families unable to leave office shifts, closing gates outright either leaves younger pupils unsupervised or shifts hidden daycare fees onto parents—negating the very affordability the board seeks to protect. Yet dismissing the administration’s budget warning completely would be equally unrealistic, as diesel and cooling expenses continue rising sharply.\n\nConsequently, I urge the board to reject an all-campus Friday closure and instead pilot a staggered Friday schedule: keeping junior classrooms open for supervised reading and practical clubs while rotating senior O-Level classes onto fortnightly independent study days. This balanced approach reduces peak van trips responsibly while safeguarding both afternoon learning quality and working households.\n\nYours sincerely,\nZainab Mahmood',
        },
        redlineChallenge: {
          id: 'redline-ob4-l1',
          title: 'Upgrade a Band 3 Fence-Sitting Letter to Band 5 (A*)',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (22+/25 A*)',
          minWords: 80,
          maxWords: 260,
          stimulusContext:
            'Excise the colonial opener, neutral fence-sitting, Pakistani calque ("cope up with"), comma splice, and verbatim stimulus lift while keeping a sharp diplomatic recommendation.',
          flawedBand3Script:
            'Respected Sir, I beg to state that I am writing about the four-day school week proposal. Eliminating one full day of diesel bus runs and generator cooling cuts monthly utility expenditure, however students cannot cope up with nine-hour schedules in afternoon heat. Working parents also worry about Friday supervision. In conclusion, both articles have good points and bad points so everyone can think carefully. Thanking you in anticipation, Zainab Mahmood.',
          defects: [
            {
              id: 'd-colonial-open',
              genomeId: 'EG-OB-08',
              label: 'Colonial petition opener ("Respected Sir, I beg to state")',
              flawedSnippetPattern: 'respected\\s+sir|i\\s+beg\\s+to\\s+state',
              fixHint: 'Replace with modern diplomatic opening ("Dear Chair of Governors, I am writing to evaluate...").',
            },
            {
              id: 'd-lift',
              genomeId: 'EG-OB-01',
              label: 'Verbatim lift from Text 1 ("Eliminating one full day of diesel bus runs")',
              flawedSnippetPattern: 'eliminating\\s+one\\s+full\\s+day\\s+of\\s+diesel\\s+bus',
              fixHint: 'Paraphrase fuel savings in your own concise words.',
            },
            {
              id: 'd-calque-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice before "however" + "cope up with" calque',
              flawedSnippetPattern: ',\\s*however\\b|cope\\s+up\\s+with',
              fixHint: 'Use a semicolon or full stop before "However," and replace "cope up with" with "manage" or "sustain".',
            },
            {
              id: 'd-fence',
              genomeId: 'EG-OB-05',
              label: 'Neutral fence-sitting conclusion ("both articles have good points and bad points")',
              flawedSnippetPattern: 'good\\s+points\\s+and\\s+bad\\s+points|thanking\\s+you\\s+in\\s+anticipation',
              fixHint: 'Take a decisive recommendation and close cleanly with "Yours sincerely,".',
            },
          ],
          upgradedBand5Reference:
            'Dear Chair of Governors,\n\nI am writing to evaluate the proposed four-day school timetable. Although cancelling Friday transport and cooling runs would sensibly trim monthly operating costs, extending Monday-to-Thursday shifts overlooks severe afternoon fatigue; younger students simply cannot sustain rigorous laboratory focus during nine-hour summer days.\n\nFurthermore, shutting campuses outright transfers unexpected Friday childcare costs onto working families. Rather than adopting an inflexible closure, I strongly recommend piloting a staggered Friday schedule that keeps junior supervision intact while allowing senior candidates fortnightly independent revision days to curb bus expenses responsibly.\n\nYours sincerely,\nZainab Mahmood',
        },
        recommendedCalibrationIds: ['cal-dw-d', 'cal-dw-b', 'cal-dw-astar'],
        spokenPitchQuestion:
          'In 30 seconds, state aloud which hidden flaw in Text 1 you plan to expose first and what compromise you will recommend.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Dual-Stimulus Evaluation Letter',
        examConditionLabel: '25 Marks · Paper 2 Section A',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: '4-Day School Week Debate',
        stimulusText:
          'Text 1 claims a 4-day week cuts bus fuel by 20% and gives rest; Text 2 warns 9-hour days cause afternoon science fatigue and Friday childcare strain.',
        taskInstruction:
          'Write a modern formal letter evaluating both viewpoints without fence-sitting.',
        requiredContentAnchors: ['fatigue', 'childcare', 'however'],
        modelResponseTitle: 'Band 5 Evaluation Reference',
        modelResponseText:
          'Dear Chair of Governors, While trimming Friday bus and utility bills appears appealing, compressing lessons into nine-hour shifts ignores acute afternoon exhaustion during science practicals and burdens working parents with Friday childcare gaps. I urge the board to pilot a staggered senior-study Friday instead. Yours sincerely, Zainab Mahmood.',
        spokenDefenseQuestion:
          'Explain aloud how your letter avoids neutral fence-sitting.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l1-r1',
            questionText:
              'Why does concluding a Directed Writing script with "both sides have valid points" cap Reading marks below Band 5?',
            options: [
              'Conclusions are not scored on Paper 2.',
              'R3 explicitly demands evaluating, challenging assumptions, and taking an evidence-backed stance rather than fence-sitting.',
              'Examiners ban the word "valid".',
              'Cambridge Section A mark schemes silently expect candidates to endorse the second printed article on every exam sitting.',
            ],
            correctAnswer:
              'R3 explicitly demands evaluating, challenging assumptions, and taking an evidence-backed stance rather than fence-sitting.',
            explanation:
              'Decisive, nuanced evaluation defeats EG-OB-05.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l1-r2',
            questionText:
              'Which opening proves modern formal register for a Cambridge letter to a School Board Chair?',
            options: [
              '"Hey Chair, just dropping a quick note..."',
              '"To Whom It May Concern, thanking you in anticipation..."',
              '"Dear Chair of Governors, I am writing to evaluate..."',
              '"Respected Sir, most respectfully I beg to state..."',
            ],
            correctAnswer:
              '"Dear Chair of Governors, I am writing to evaluate..."',
            explanation:
              'Modern diplomatic opening avoids colonial petition calques (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L2: Persuasive Speeches: Opening Hooks, Audience Address & Rhetoric
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'A Band 5 Directed Writing speech must SOUND spoken in a live auditorium, not read like a formal petition taped to a noticeboard. Examiners listen for direct audience engagement ("Good morning, fellow students and governors"), rhythmic tricolons, sharp rhetorical questions, and controlled evaluative counter-punching.',
        pakistaniMarkLossTrap:
          'Opening a school speech with "Respected Principal, I beg to state..." or ending with "Yours sincerely" (genre confusion), or shouting vague emotional slogans without evaluating Text 1 & Text 2.',
        aStarShiftRule:
          'Hook listeners in 15 words with a concrete scene, weave inclusive spoken pronouns ("we", "ask yourselves"), dismantle opposing claims calmly, and close with one memorable spoken call to action.',
        urduSummary:
          'تقریر (Speech) میں خط والے القابات (Dear Sir / Yours sincerely) ہرگز نہ لکھیں؛ سامعین سے براہِ راست مخاطب ہوں اور مدلل انداز میں مخالف نکات کا تجزیہ کریں۔',
        timeAllocationRows: [
          {
            section: 'Spoken Hook & Clear Stance',
            marks: 'W4 Tone',
            timeBudget: '5 min',
            targetPace: 'Immediate auditorium voice',
          },
          {
            section: 'Evaluative Body (Weigh Text 1 & 2)',
            marks: '10 R1–R3',
            timeBudget: '28 min',
            targetPace: 'Concede + counter + real evidence',
          },
          {
            section: 'Resonant Spoken Closing',
            marks: 'W1–W3',
            timeBudget: '7 min',
            targetPace: 'Memorable call to action',
          },
        ],
        microCheck: {
          questionText:
            'Which opening immediately secures Band 5 W4 audience register for a student assembly speech?',
          options: [
            'Dear Sir, I most humbly beg to state my sincere thoughts regarding whether our school should retain annual prize ceremonies or replace them with neighbourhood engineering projects this spring.',
            'Good morning, fellow students and teachers. Look at the glass trophy cabinet outside this hall—how many of those silver cups actually solved a single problem in our neighbourhood?',
            'Report on School Prize Ceremonies: Introduction.',
          ],
          correctAnswer:
            'Good morning, fellow students and teachers. Look at the glass trophy cabinet outside this hall—how many of those silver cups actually solved a single problem in our neighbourhood?',
          examinerExplanation:
            'Establishes live audience presence and sharp rhetorical focus in 28 words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Hear the difference between stiff letter prose and natural, persuasive auditorium cadence.',
        pairs: [
          {
            id: 'ob4-l2-c1',
            label: 'Authentic Spoken Opening vs. Letter Salutation',
            weakBandLabel: 'Band 1 — Wrong Genre Format',
            weakScript:
              'Dear Principal and Teachers, I am writing this speech to inform you about annual prize day.',
            targetBandLabel: 'Band 5 — Live Auditorium Hook',
            targetScript:
              'Good morning, fellow students and faculty. Every November we applaud polished trophies for ninety minutes—yet by Monday morning, what lasting skill has that applause left behind?',
            examinerAnnotation:
              'Sounds unmistakably spoken and frames the debate immediately.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l2-c2',
            label: 'Rhetorical Counter-Evaluation (R3)',
            weakBandLabel: 'Band 2 — Simplistic Attack',
            weakScript:
              'Traditionalists in Text 1 are completely wrong and old-fashioned about certificates.',
            targetBandLabel: 'Band 5 — Measured Persuasive Rebuttal',
            targetScript:
              'Tradition deserves respect: celebrating quiet exam discipline does motivate diligent learners. Yet ask yourselves whether honouring only the top three percent truly lifts the other ninety-seven percent sitting in this hall.',
            examinerAnnotation:
              'Concedes merit, then pivots with a sharp rhetorical question.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l2-c3',
            label: 'Spoken Closing vs. Letter Sign-Off',
            weakBandLabel: 'Band 1 — Letter Sign-Off Leak',
            weakScript:
              'Therefore I hope you agree. Yours faithfully, Bilal.',
            targetBandLabel: 'Band 5 — Resonant Spoken Finale',
            targetScript:
              'Keep our academic honours—yes—but pair them with community engineering sprints that turn textbook formulas into clean water and solar benches. Thank you for listening.',
            examinerAnnotation:
              'Closes with parallel rhythm and crisp spoken farewell.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four persuasive speech rules before drafting.',
        items: [
          {
            id: 'ob4-l2-t1',
            stimulusLine:
              'Task: "Deliver a speech to your school assembly."',
            questionText: 'Which feature is an instant genre breach?',
            options: [
              'Using a rhetorical question to engage listeners.',
              'Addressing "fellow students and teachers" aloud inside your opening paragraph instead of writing a neutral essay introduction.',
              'Writing "Dear Sir" at the top and "Yours sincerely" at the bottom.',
            ],
            correctAnswer:
              'Writing "Dear Sir" at the top and "Yours sincerely" at the bottom.',
            explanation:
              'Never mix letter conventions into an oral speech.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l2-t2',
            stimulusLine:
              'Text 2 warns community projects cost material budgets and risk free-riders in group work.',
            questionText: 'How does a Band 5 speaker handle Text 2’s warning?',
            options: [
              'Concede the free-rider risk directly and propose individual logbooks plus recycled-material caps.',
              'Pretend Text 2 never mentioned costs.',
              'Concede completely to Text 2’s budget warning and reverse your opening speech recommendation midway through Paragraph 3.',
            ],
            correctAnswer:
              'Concede the free-rider risk directly and propose individual logbooks plus recycled-material caps.',
            explanation:
              'Pre-empting counter-arguments makes speeches far more persuasive (R3).',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l2-t3',
            stimulusLine:
              'Rhetorical restraint in Cambridge speeches.',
            questionText: 'Why do five exclamation marks in a row ("Wake up now!!!!!") lower W4 marks?',
            options: [
              'Speeches must sound sleepy and monotonous.',
              'Examiners reward controlled, mature rhetorical cadence rather than melodramatic shouting.',
              'Exclamation marks are completely forbidden anywhere across Cambridge Paper 2 Directed Writing and Composition scripts.',
            ],
            correctAnswer:
              'Examiners reward controlled, mature rhetorical cadence rather than melodramatic shouting.',
            explanation:
              'Quiet authority outperforms shrill melodrama.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob4-l2-t4',
            stimulusLine:
              'Synthesizing stimulus facts aloud.',
            questionText: 'Should a speech say "According to Text 1 paragraph 2..."?',
            options: [
              'Yes — citing "According to Text 1 line 14" aloud throughout your assembly speech proves careful textual referencing to markers.',
              'No — ignore all stimulus facts.',
              'No — weave stimulus points naturally into your speech voice ("Supporters of traditional prize days argue...") without meta-referencing "Text 1".',
            ],
            correctAnswer:
              'No — weave stimulus points naturally into your speech voice ("Supporters of traditional prize days argue...") without meta-referencing "Text 1".',
            explanation:
              'Natural persona framing preserves realistic auditorium immersion (W4).',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section A · Persuasive Assembly Speech (1123 / 0500)',
        examConditionLabel: '25 Marks (10 R1–R3 + 15 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'speech',
          audienceLabel: 'School Assembly (Students, Teachers & Governors)',
          registerLabel: 'Commanding, Inclusive Spoken Persuasion',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Direct spoken opening addressing fellow students and teachers (ZERO "Dear Sir / Yours sincerely")',
            'Weave rhetorical cadence (tricolon, rhetorical question, rhythmic contrast)',
            'Critically weigh Text 1 (academic trophies) AND Text 2 (community engineering sprints + free-rider/cost risks)',
            'End with a memorable spoken closing call to action',
          ],
          taskInstruction:
            'Write a persuasive assembly speech (250–350 words) evaluating whether your school should replace traditional annual trophy ceremonies with community engineering sprints. Address fellow students and faculty directly.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Alumni & Academic Tradition Essay',
              authorVoice: 'Senior Alumni Trustee',
              text: 'For six decades, annual prize distribution has stood as the quiet backbone of academic ambition. Walking across the auditorium stage to receive a gold-embossed shield validates months of solitary evening revision that teenagers rarely receive applause for elsewhere. Critics who dismiss individual medals as elitist overlook a simple truth: rigorous universities and scholarship committees still measure individual mastery, not vague group participation. Replacing structured prize days with messy weekend projects risks rewarding loud talkers while letting free-riders coast on quiet classmates’ labour, besides draining tight science budgets on half-built prototypes.',
              hiddenFlawHint:
                'Assumes celebrating only the top few students motivates the broad majority and ignores how structured assessment eliminates free-riders.',
            },
            {
              id: 't2',
              label: 'Text 2 · Student Innovation Council Proposal',
              authorVoice: 'STEM Club President',
              text: 'Every autumn, ninety-five percent of our student body sits politely in wooden rows clapping for the same ten classmates who topped last year’s table too. Meanwhile, outside our school gate, heatwaves scorch bus stops and leaking taps waste thousands of litres weekly. Shifting even half our ceremony budget toward an annual Community Engineering Sprint—where mixed-ability teams design rainwater filters, shaded bicycle racks, or Braille signage using low-cost recycled parts—unlocks practical collaboration and real civic pride. Employers today prize adaptable problem-solvers far above dusty shelf trophies, though faculty mentors would need clear grading rubrics to keep teamwork fair.',
              hiddenFlawHint:
                'Abolishing academic recognition altogether could demoralize quietly diligent scholars unless both forms of achievement coexist.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-academic-validation',
              label: 'Academic trophies validate solitary revision & individual mastery (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['revision'], ['trophy'], ['trophies'], ['shield'], ['individual'], ['academic', 'honour']],
            },
            {
              id: 'a-freerider-budget',
              label: 'Free-rider risk & prototype budget strain (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['free-rider'], ['budget'], ['prototype'], ['group', 'work'], ['coast']],
            },
            {
              id: 'a-majority-disengaged',
              label: 'Only a tiny fraction win prizes while most students sit passively (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['ninety-five'], ['majority'], ['same ten'], ['clapping'], ['excluded'], ['most students']],
            },
            {
              id: 'a-civic-problem-solving',
              label: 'Practical civic prototypes (water filters, shade, accessibility) & employer skills (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['water'], ['recycled'], ['community'], ['problem-solv'], ['civic'], ['prototype']],
            },
            {
              id: 'a-rubric-blend',
              label: 'Balanced dual-format showcase with individual accountability logbooks',
              sourceTextId: 't2',
              keywordGroups: [['logbook'], ['rubric'], ['combine'], ['both'], ['hybrid'], ['pair'], ['coexist']],
            },
          ],
          modelBand5Script:
            'Good morning, fellow students, teachers, and governors. Pause for a moment and picture the glass cabinet outside this auditorium: row upon row of gleaming shields, yet ask yourselves honestly—how many of those silver cups have cooled a scorching bus stop or fixed a leaking campus tap?\n\nSupporters of our traditional prize ceremony make a fair initial point. Solitary late-night revision deserves visible honour, and universities rightly verify individual mastery rather than vague group effort. However, assuming that handing plaques to the same tiny handful of top scorers inspires the remaining ninety-five percent sitting quietly in these rows overlooks human reality. When excellence belongs exclusively to ten familiar names, most learners quietly disengage.\n\nThat is why the proposal for a Community Engineering Sprint holds genuine promise. Tasking mixed-ability teams to build low-cost rainwater filters, shaded bicycle shelters, or tactile signage from salvaged materials turns textbook physics into tangible civic service—the exact adaptable problem-solving modern workplaces demand. Yet we must not dismiss faculty warnings naively. Unstructured group projects do invite free-riders and wasted spending if left unmonitored; abolishing academic distinction completely would likewise demoralize quietly diligent scholars.\n\nWe do not face an all-or-nothing choice. Keep individual academic commendations for disciplined scholarship, yes; nevertheless, redirect half our trophy budget into an audited Spring Engineering Showcase governed by strict cost caps and individual work logbooks. That way, every student in this hall can earn respect—not merely by memorizing answers, but by building solutions our neighbourhood can actually use. Thank you for listening.',
        },
        redlineChallenge: {
          id: 'redline-ob4-l2',
          title: 'Rescue a Band 3 Letter-Disguised Speech to Band 5 (A*)',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (22+/25 A*)',
          minWords: 80,
          maxWords: 260,
          stimulusContext:
            'Fix the wrong letter greeting/sign-off, remove colonial phrasing, repair the comma splice, and replace fence-sitting with a crisp spoken persuasive call.',
          flawedBand3Script:
            'Dear Sir and Respected Principal, I beg to state my speech about trophies and engineering projects. Traditional awards honour individual study, however ninety percent of students only clap in rows. Group projects can have lazy free-riders and cost money. Both ideas are fine so our school can consider either one. Yours faithfully, Bilal.',
          defects: [
            {
              id: 'd-letter-open',
              genomeId: 'EG-OB-08',
              label: 'Letter greeting in a speech ("Dear Sir and Respected Principal, I beg to state")',
              flawedSnippetPattern: 'dear\\s+sir|respected\\s+principal|i\\s+beg\\s+to\\s+state',
              fixHint: 'Open directly to live listeners ("Good morning, fellow students and teachers...").',
            },
            {
              id: 'd-comma-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice before "however"',
              flawedSnippetPattern: ',\\s*however\\b',
              fixHint: 'Use a semicolon or start a fresh sentence with "However,".',
            },
            {
              id: 'd-fence',
              genomeId: 'EG-OB-05',
              label: 'Weak fence-sitting ("Both ideas are fine")',
              flawedSnippetPattern: 'both\\s+ideas\\s+are\\s+fine',
              fixHint: 'Propose combining academic awards with audited engineering sprints using logbooks.',
            },
            {
              id: 'd-letter-close',
              genomeId: 'EG-OB-08',
              label: 'Letter sign-off in a speech ("Yours faithfully")',
              flawedSnippetPattern: 'yours\\s+faithfully',
              fixHint: 'Replace with a spoken closing ("Thank you for listening.").',
            },
          ],
          upgradedBand5Reference:
            'Good morning, fellow students and teachers. Ask yourselves honestly: should school pride belong only to ten gleaming trophies while ninety-five percent of us merely clap from wooden rows?\n\nTraditional honours certainly reward solitary academic discipline; however, confining recognition to exam ranks overlooks practical innovators who thrive by solving real neighbourhood problems. While critics fairly warn that unstructured group projects can encourage free-riders, requiring individual work logbooks and modest recycled-material budgets eliminates that flaw cleanly. Keep academic medals, yes—yet redirect half our ceremony funds into an annual Community Engineering Sprint so every learner can build lasting civic impact. Thank you for listening.',
        },
        recommendedCalibrationIds: ['cal-dw-d', 'cal-dw-b', 'cal-dw-astar'],
        spokenPitchQuestion:
          'Deliver your 20-second opening auditorium hook aloud and verify it sounds naturally spoken.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Persuasive School Assembly Speech',
        examConditionLabel: '25 Marks · Spoken Rhetoric + R3',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Trophies vs. Community Engineering Sprints',
        stimulusText:
          'Text 1 defends individual academic shields and warns of free-riders; Text 2 urges practical engineering sprints for the disengaged 95% majority.',
        taskInstruction:
          'Write a persuasive assembly speech addressing fellow students and teachers.',
        requiredContentAnchors: ['students', 'free-rider', 'however'],
        modelResponseTitle: 'Band 5 Speech Reference',
        modelResponseText:
          'Good morning, fellow students and teachers. While academic shields rightly reward disciplined study, applauding the same ten names leaves ninety-five percent disengaged. Although unstructured group work risks free-riders, audited logbooks solve that weakness cleanly. Let us pair honours with community engineering sprints. Thank you for listening.',
        spokenDefenseQuestion:
          'Explain aloud why you avoided "Dear Sir" and "Yours sincerely".',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l2-r1',
            questionText:
              'Which pair of features destroys W4 register in a Cambridge Directed Writing Speech?',
            options: [
              'Opening with "Dear Sir, I beg to state" and closing with "Yours sincerely".',
              'Opening with "Good morning, fellow students" and using one rhetorical question.',
              'Conceding an opposing argument before rebutting it calmly.',
              'Closing with "Thank you for listening."',
            ],
            correctAnswer:
              'Opening with "Dear Sir, I beg to state" and closing with "Yours sincerely".',
            explanation:
              'Speeches require oral address, never letter salutations or sign-offs (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l2-r2',
            questionText:
              'How should a speaker incorporate evidence from Text 1 and Text 2 inside a live speech?',
            options: [
              'Use bullet points numbered 1 to 10.',
              'Weave ideas naturally into spoken phrasing ("Supporters of traditional prize days argue...") without reciting "Text 1 line 4".',
              'Summarize both printed stimulus passages verbatim in order so assembly listeners hear the exact evidence before your closing recommendation.',
              'Ignore Text 2 completely.',
            ],
            correctAnswer:
              'Weave ideas naturally into spoken phrasing ("Supporters of traditional prize days argue...") without reciting "Text 1 line 4".',
            explanation:
              'Authentic spoken persona secures Band 5 W4 marks.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L3: Formal Letters & Policy Emails: Modern Diplomatic Authority
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Modern international formal letters (Cambridge 1123, IGCSE 0500/0510, and FBISE SLO formal correspondence) value calm, diplomatic civic equality — NEVER archaic nineteenth-century subservience. Courteous modals ("I would urge the Authority to consider...") command far more respect than "Most respectfully I beg to state".',
        pakistaniMarkLossTrap:
          'Opening with "Respected Sir, I beg to state", writing L1 calques ("cope up with", "discuss about", "revert back"), and signing off "Thanking you in anticipation, your obedient student" (EG-OB-08).',
        aStarShiftRule:
          'Use "Dear Director / Dear Principal," -> clear purpose sentence -> evidence-backed evaluation of competing stakeholder concerns -> actionable closing -> "Yours sincerely / Yours faithfully,".',
        urduSummary:
          'جدید رسمی خط (Formal Letter) میں "Respected Sir, I beg to state" یا "Thanking you in anticipation" جیسے فرسودہ جملے نکال کر شائستہ اور باوقار بین الاقوامی اسلوب اپنائیں۔',
        timeAllocationRows: [
          {
            section: 'Modern Salutation & Purpose',
            marks: 'W4 Register',
            timeBudget: '4 min',
            targetPace: 'Zero archaic petition filler',
          },
          {
            section: 'Stakeholder Evaluation (Text 1 & 2)',
            marks: '10 R1–R3',
            timeBudget: '28 min',
            targetPace: 'Counter-weigh trader vs. safety claims',
          },
          {
            section: 'Calque & Comma-Splice Proofread',
            marks: 'W5 Accuracy',
            timeBudget: '8 min',
            targetPace: 'Check semicolons & modals',
          },
        ],
        microCheck: {
          questionText:
            'Which closing sentence reflects Band 5 modern diplomatic register in a letter to a Municipal Transport Director?',
          options: [
            'You must fix this road right now or else.',
            'Thanking you in anticipation for your kind cooperation, I humbly request your good office to do the needful regarding morning school buses and revert back soon.',
            'I would welcome the opportunity to share our student commuter survey with your planning team ahead of next month’s corridor trial. Yours faithfully,',
          ],
          correctAnswer:
            'I would welcome the opportunity to share our student commuter survey with your planning team ahead of next month’s corridor trial. Yours faithfully,',
          examinerExplanation:
            'Courteous, constructive, and completely free of colonial clichés.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare colonial petition habits against crisp Band 5 civic correspondence.',
        pairs: [
          {
            id: 'ob4-l3-c1',
            label: 'Purging Colonial Petition Openers',
            weakBandLabel: 'Band 2 — Archaic Petition (EG-OB-08)',
            weakScript:
              'Respected Sir, Most respectfully I beg to state that school buses cannot cope up with morning jams outside our gate.',
            targetBandLabel: 'Band 5 — Modern Diplomatic Opening',
            targetScript:
              'Dear Director of Urban Transport,\n\nI am writing on behalf of our student safety committee to evaluate the proposed morning bus-corridor scheme outside Canal Road campuses.',
            examinerAnnotation:
              'Establishes credible civic authority in 25 spotless words.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l3-c2',
            label: 'Eliminating L1 Preposition & Verb Calques',
            weakBandLabel: 'Band 2 — Multiple L1 Calques',
            weakScript:
              'We discussed about how students returning back after giving their exams wait on unsafe kerbs.',
            targetBandLabel: 'Band 5 — Clean Idiomatic English',
            targetScript:
              'Our committee discussed how candidates returning home after sitting their examinations wait beside unguarded traffic lanes.',
            examinerAnnotation:
              'Fixes "discussed about", "returning back", and "giving exams".',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l3-c3',
            label: 'Fixing Comma Splices With Semicolons',
            weakBandLabel: 'Band 2 — Comma Splice (EG-OB-07)',
            weakScript:
              'Shopkeepers fear losing morning sales, however most retail stores do not open until nine o’clock.',
            targetBandLabel: 'Band 5 — Controlled Semicolon Contrast',
            targetScript:
              'Shopkeepers understandably worry about morning footfall; however, local logs confirm most storefronts remain shuttered until nine o’clock—long after the 7:15–8:15 school rush ends.',
            examinerAnnotation:
              'Pairs Band 5 punctuation with an incisive R3 factual rebuttal.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Eliminate four high-frequency formal-letter errors immediately.',
        items: [
          {
            id: 'ob4-l3-t1',
            stimulusLine:
              'Sign-off rule in British / Cambridge formal letters.',
            questionText:
              'When you open with "Dear Director," (without a personal surname), which sign-off is standard?',
            options: [
              'Yours faithfully,',
              'Your obedient pupil,',
              'Thanking you in anticipation,',
            ],
            correctAnswer: 'Yours faithfully,',
            explanation:
              'Unnamed recipient -> "Yours faithfully,"; named surname ("Dear Ms. Malik,") -> "Yours sincerely,".',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l3-t2',
            stimulusLine:
              'Candidate writes: "Students cannot cope up with heavy exhaust fumes."',
            questionText: 'What is the clean international English fix?',
            options: [
              'Retain "cope up with" throughout formal correspondence because extra prepositions lend traditional academic weight.',
              'Remove "up": "cannot cope with" (or "struggle to endure").',
              'Change "with" to "from".',
            ],
            correctAnswer:
              'Remove "up": "cannot cope with" (or "struggle to endure").',
            explanation:
              '"Cope up with" is a classic L1 calque penalized under W3/W5 (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l3-t3',
            stimulusLine:
              'Candidate writes: "We discussed about the new parking ban, it will help buses."',
            questionText: 'Which two defects appear in that single line?',
            options: [
              'Inconsistent past-to-future tense shift inside the second clause without any punctuation problem.',
              'No errors.',
              'Redundant preposition ("discussed about") AND a comma splice before "it will help".',
            ],
            correctAnswer:
              'Redundant preposition ("discussed about") AND a comma splice before "it will help".',
            explanation:
              'Fix: "We discussed the new parking ban; it will speed up school buses."',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob4-l3-t4',
            stimulusLine:
              'Merchant association argues morning kerb bans hurt commerce.',
            questionText: 'Which diplomatic rebuttal earns top R3 + W4 marks?',
            options: [
              'While protecting neighbourhood traders matters, limiting kerbside restrictions strictly to 7:15–8:15 a.m. avoids peak commercial hours while protecting twelve-year-old pedestrians.',
              'Local roadside shopkeepers are completely selfish about morning parking profits and show zero concern for young primary pedestrians crossing busy bus corridors.',
              'We should ignore traders completely.',
            ],
            correctAnswer:
              'While protecting neighbourhood traders matters, limiting kerbside restrictions strictly to 7:15–8:15 a.m. avoids peak commercial hours while protecting twelve-year-old pedestrians.',
            explanation:
              'Diplomatic firmness + time-bound factual logic = Band 5.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section A · Formal Policy Letter (1123 / 0500 / Board)',
        examConditionLabel: '25 Marks (10 R1–R3 + 15 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'formal_letter',
          audienceLabel: 'Municipal Director of Urban Transport',
          registerLabel: 'Courteous Modern Diplomatic Formal Letter',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Modern opening ("Dear Director,") and sign-off ("Yours faithfully,")',
            'Zero colonial calques ("Respected Sir", "I beg to state", "cope up with", "do the needful")',
            'Weigh Text 1 (shopkeeper delivery/revenue worries) against Text 2 (student crossing safety & gridlock)',
            'Propose a phased time-window compromise using clean semicolon/colon punctuation',
          ],
          taskInstruction:
            'Write a formal letter (250–350 words) to the Municipal Director of Urban Transport evaluating the proposal to ban kerbside parking outside city schools during morning drop-off hours and dedicate one lane to school buses.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Market Traders’ Association Petition',
              authorVoice: 'Canal Road Traders’ Spokesperson',
              text: 'Banning roadside parking along the four-kilometre school corridor threatens the survival of small bakeries, pharmacies, and stationery shops that rely on brief morning stop-overs. Delivery vans unloading flour and medicine crates need kerb access before mid-morning heat peaks; pushing vehicles onto side streets will merely shift gridlock into residential alleys. Furthermore, shopkeepers already pay steep municipal trade fees and argue that hiring two extra traffic wardens at each gate would keep traffic flowing without penalizing commercial frontage.',
              hiddenFlawHint:
                'Overlooks that most non-essential retail opens after 9:00 a.m. and two wardens cannot physically separate double-parked cars from crossing children.',
            },
            {
              id: 't2',
              label: 'Text 2 · Civic Road-Safety Audit',
              authorVoice: 'Urban Mobility & Pedestrian Safety Engineer',
              text: 'Last term’s traffic audit recorded three near-collisions every week outside main school gates between 7:15 and 8:15 a.m., largely caused by double-parked private sedans blocking dedicated footpaths and forcing young teenagers to step into fast outer lanes. School vans idling in twenty-minute bottlenecks burn excessive diesel right beside open classroom windows, aggravating student asthma. Establishing a strictly time-bound one-hour morning bus corridor—combined with off-peak delivery permits before 7:00 a.m. and after 8:30 a.m.—has reduced gate congestion by fifty percent in comparable pilot zones without depressing daily shop revenue.',
              hiddenFlawHint:
                'Needs clear enforcement signage and parent carpool drop-off bays 200 metres away so parents do not clog side alleys.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-traders-delivery',
              label: 'Traders’ concern over bakery/pharmacy stop-overs and morning delivery vans (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['trader'], ['shopkeeper'], ['bakery'], ['delivery'], ['pharmacy'], ['alley']],
            },
            {
              id: 'a-wardens-flaw',
              label: 'Exposes why hiring two wardens alone fails against double-parking (Text 1 critique)',
              sourceTextId: 't1',
              keywordGroups: [['warden'], ['double-park'], ['insufficient'], ['overlook'], ['9:00'], ['open']],
            },
            {
              id: 'a-child-safety',
              label: 'Near-collisions forcing students into fast traffic lanes (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['collision'], ['safety'], ['pedestrian'], ['footpath'], ['lane']],
            },
            {
              id: 'a-fumes-asthma',
              label: 'Idling diesel exhaust worsening student asthma & 20-min delays (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['asthma'], ['exhaust'], ['diesel'], ['idling'], ['fume'], ['pollution']],
            },
            {
              id: 'a-timebound-plan',
              label: 'Time-bound 7:15–8:15 corridor + off-peak delivery windows & remote drop-off bays',
              sourceTextId: 't2',
              keywordGroups: [['7:15'], ['8:15'], ['time-bound'], ['off-peak'], ['drop-off'], ['pilot']],
            },
          ],
          modelBand5Script:
            'Dear Director,\n\nI am writing on behalf of local student commuters to evaluate the proposed morning school-bus corridor and kerbside parking restriction along Canal Road. While safeguarding neighbourhood shopkeepers is essential, pedestrian safety must take clear precedence; fortunately, a tightly scheduled one-hour corridor resolves both concerns without harming commercial trade.\n\nLocal merchants reasonably point out that early deliveries of bread and medical supplies require reliable kerb access, and they fear abrupt bans could push parked cars into cramped residential lanes. However, their suggestion that two extra traffic wardens alone can untangle gate gridlock overlooks physical reality: no warden can safely guide twelve-year-olds past double-parked sedans blocking every footpath. Equally telling, most retail storefronts experience peak customer traffic well after nine o’clock rather than during the brief school arrival window.\n\nRecent safety records make inaction indefensible. Frequent near-collisions force pupils into fast outer traffic, while vans idling in twenty-minute queues pump concentrated diesel fumes straight toward open classrooms—triggering respiratory distress among asthmatic learners. Pilot evidence confirms that dedicating a bus lane strictly between 7:15 and 8:15 a.m. halves bottlenecks while leaving traders full kerb access before 7:00 a.m. and throughout the rest of the business day.\n\nTo prevent spillover into nearby residential alleys, I respectfully urge your department to pair this sixty-minute corridor with clearly marked parent drop-off bays two hundred metres from campus gates and clear digital timing signs. Implemented thoughtfully, this policy will protect young commuters and preserve vibrant neighbourhood commerce alike.\n\nYours faithfully,\nHassan Raza',
        },
        alternateDirectedLabel: '1123 Policy Email (250–350w · 25m)',
        alternateDirectedSpec: {
          genre: 'directed_email_1123',
          audienceLabel: 'Chair of the District School Sustainability Committee',
          registerLabel: 'Cambridge 1123 Formal Policy Email (Modern Diplomatic)',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Clear email header lines ("To:" and "Subject:") plus modern formal salutation ("Dear Chair / Dear Ms. Qureshi,")',
            'Concise professional sign-off ("Kind regards," / "Yours sincerely,") with zero chat slang ("hey guys / lol / btw")',
            'Zero colonial petition calques ("Respected Sir", "I beg to state", "cope up with", "do the needful", "revert back")',
            'Synthesize and counter-evaluate Text 1 (digital textbook savings) against Text 2 (screen fatigue & power-cut resilience)',
          ],
          taskInstruction:
            'Write a formal policy email (250–350 words, 25 marks) to the Chair of the District School Sustainability Committee evaluating whether secondary campuses should replace all printed textbooks with shared classroom tablets next term.',
          stimulusTexts: [
            {
              id: 'e1',
              label: 'Text 1 · EdTech Procurement Briefing',
              authorVoice: 'District Digital Operations Lead',
              text: 'Replacing paper textbook bundles with district-owned classroom tablets would eliminate recurring printing costs and lighten overloaded backpacks that cause teenage shoulder strain. Digital editions update syllabus diagrams overnight without waiting for publisher reprints, and interactive search tools help students locate past-paper definitions rapidly during revision periods. Procurement modelling estimates that a three-year tablet lease pays for itself by Year 3 once paper, binding, and warehouse transport fees disappear from annual school budgets, positioning public campuses as modern paperless institutions.',
              hiddenFlawHint:
                'Assumes zero battery degradation, screen crack replacements, or summer load-shedding charging gaps across high-use shared devices.',
            },
            {
              id: 'e2',
              label: 'Text 2 · Classroom Reading & Infrastructure Review',
              authorVoice: 'Senior English Department Coordinator',
              text: 'Pilot classrooms that withdrew paper texts entirely reported sharper eye fatigue during two-hour comprehension papers and weaker recall of extended passages compared with students annotating printed margins by hand. Furthermore, frequent afternoon voltage dips left shared charging trolleys half-empty before Period 5, stalling entire classes whenever Wi-Fi or local servers dropped offline. Teachers also noted that replacement glass repairs consumed forty percent of the spare IT budget inside eight months. Rather than an all-or-nothing switch, educators advocate a hybrid bookshelf: keeping durable printed readers for core exam papers while reserving shared tablets for science simulations and audio labs.',
              hiddenFlawHint:
                'Needs a fair textbook-lending deposit or locker scheme so students are not forced back into carrying twelve heavy books daily.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'ea-cost-backpacks',
              label: 'Acknowledges backpack weight relief, instant syllabus updates, and printing savings (Text 1)',
              sourceTextId: 'e1',
              keywordGroups: [
                ['backpack'],
                ['printing'],
                ['diagram'],
                ['update'],
                ['budget'],
                ['paperless'],
              ],
            },
            {
              id: 'ea-hidden-repairs',
              label: 'Challenges procurement savings by exposing cracked-screen repair bills and battery wear (R3)',
              sourceTextId: 'e1',
              keywordGroups: [
                ['repair'],
                ['screen'],
                ['cracked'],
                ['maintenance'],
                ['overlook'],
                ['underestimat'],
                ['battery'],
              ],
            },
            {
              id: 'ea-fatigue-annotation',
              label: 'Evaluates eye fatigue and weaker comprehension recall vs. margin annotation on paper (Text 2)',
              sourceTextId: 'e2',
              keywordGroups: [
                ['fatigue'],
                ['eye'],
                ['annotat'],
                ['margin'],
                ['recall'],
                ['comprehension'],
              ],
            },
            {
              id: 'ea-power-outages',
              label: 'Highlights afternoon voltage dips, uncharged trolleys, and offline lesson stalls (Text 2)',
              sourceTextId: 'e2',
              keywordGroups: [
                ['voltage'],
                ['outage'],
                ['charging'],
                ['trolley'],
                ['power'],
                ['offline'],
                ['stalled'],
              ],
            },
            {
              id: 'ea-hybrid-locker',
              label: 'Recommends a pragmatic hybrid model paired with classroom lockers / lending sets',
              sourceTextId: 'e2',
              keywordGroups: [
                ['hybrid'],
                ['blend'],
                ['locker'],
                ['core'],
                ['simulation'],
                ['phased'],
              ],
            },
          ],
          modelBand5Script:
            'To: Chair, District School Sustainability Committee\nSubject: Evaluation of Proposed Full Replacement of Printed Textbooks with Classroom Tablets\n\nDear Chair,\n\nI am writing on behalf of our senior student council to evaluate the committee’s proposal to phase out printed textbooks across secondary campuses next term. While digital tools offer genuine academic advantages, eliminating paper books entirely would undermine exam literacy and strain school infrastructure; a targeted hybrid model offers a far more resilient solution.\n\nProponents rightly observe that lightweight devices ease teenage shoulder strain and allow teachers to revise syllabus diagrams immediately without publisher delays. However, the procurement forecast that leased hardware pays for itself inside three years overlooks harsh operational costs already visible in pilot schools: cracked-screen repairs absorbed forty percent of spare IT funds within eight months, wiping out anticipated savings on binding and printing.\n\nClassroom learning evidence raises equally serious reservations. During timed comprehension exercises, learners reading exclusively on screens experienced noticeable eye fatigue and weaker retention than peers annotating printed margins by hand. Worse still, afternoon voltage dips repeatedly left shared charging trolleys underpowered before final lessons, halting instruction whenever campus connectivity failed—a disruption no printed anthology ever suffers.\n\nRather than retreating to overloaded schoolbags, I recommend retaining durable printed texts for core reading and examination subjects while dedicating smaller tablet trolleys to science simulations and listening labs. Pairing printed sets with shared classroom lockers solves backpack weight directly without exposing daily lessons to power cuts or mounting repair bills. I would welcome the chance to present our student survey findings at next week’s committee review.\n\nKind regards,\nZainab Farooq\nSenior Student Council Representative',
        },
        redlineChallenge: {
          id: 'redline-ob4-l3',
          title: 'Purge Colonial Clichés & L1 Calques From a Band 3 Letter',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Remove all 5 colonial/L1 calques and comma splices while keeping sharp evaluation of shopkeepers vs. student safety.',
          flawedBand3Script:
            'Respected Sir, Most respectfully I beg to state that students cannot cope up with morning traffic outside Canal Road schools. We discussed about this matter yesterday, shopkeepers worry about delivery vans blocking alleys. However double-parked cars cause near-collisions and idling buses hurt asthma patients. Kindly do the needful and revert back soon. Thanking you in anticipation, Hassan Raza.',
          defects: [
            {
              id: 'd-respected',
              genomeId: 'EG-OB-08',
              label: 'Colonial petition opener ("Respected Sir, Most respectfully I beg to state")',
              flawedSnippetPattern: 'respected\\s+sir|i\\s+beg\\s+to\\s+state',
              fixHint: 'Use "Dear Director, I am writing to evaluate..."',
            },
            {
              id: 'd-cope-up',
              genomeId: 'EG-OB-08',
              label: 'L1 calques ("cope up with" & "discussed about")',
              flawedSnippetPattern: 'cope\\s+up\\s+with|discussed\\s+about',
              fixHint: 'Replace with "endure / manage" and "discussed this issue" (no "about").',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("yesterday, shopkeepers worry")',
              flawedSnippetPattern: 'yesterday,\\s+shopkeepers\\s+worry',
              fixHint: 'Split into two crisp sentences or connect with a semicolon/subordinator.',
            },
            {
              id: 'd-needful',
              genomeId: 'EG-OB-08',
              label: 'Archaic sign-off clichés ("do the needful", "revert back", "thanking you in anticipation")',
              flawedSnippetPattern: 'do\\s+the\\s+needful|revert\\s+back|thanking\\s+you\\s+in\\s+anticipation',
              fixHint: 'Replace with a courteous recommendation and "Yours faithfully,".',
            },
          ],
          upgradedBand5Reference:
            'Dear Director,\n\nI am writing to support a strictly time-bound morning bus corridor along Canal Road. Our student council discussed this safety concern thoroughly; while shopkeepers understandably require early delivery access, confining kerbside restrictions strictly to 7:15–8:15 a.m. protects retail hours while preventing dangerous double-parking.\n\nAt present, young commuters struggle to endure near-collisions and heavy diesel fumes from idling vans beside classroom windows. Pairing a one-hour morning bus lane with off-peak delivery permits and remote parent drop-off bays will keep children safe without disrupting neighbourhood businesses. I would welcome your office’s review of this proposal.\n\nYours faithfully,\nHassan Raza',
        },
        recommendedCalibrationIds: ['cal-dw-b', 'cal-dw-astar', 'cal-dw-d'],
        spokenPitchQuestion:
          'In 25 seconds, explain aloud how you replaced colonial petition language with calm diplomatic authority.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Modern Diplomatic Policy Letter',
        examConditionLabel: '25 Marks · Zero Colonial Calques',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Canal Road Bus Corridor Proposal',
        stimulusText:
          'Traders fear morning parking bans hurt deliveries; safety audits show near-collisions and diesel asthma from double-parked cars between 7:15 and 8:15 a.m.',
        taskInstruction:
          'Write a modern formal letter to the Director recommending a balanced time-bound corridor.',
        requiredContentAnchors: ['dear director', 'safety', 'however'],
        modelResponseTitle: 'Band 5 Diplomatic Letter Reference',
        modelResponseText:
          'Dear Director, While morning traders require delivery access, restricting kerb parking strictly between 7:15 and 8:15 a.m. protects young commuters from near-collisions and diesel exhaust without harming peak shop revenue. Yours faithfully, Hassan Raza.',
        spokenDefenseQuestion:
          'Name aloud two L1 calques you eliminated from your draft.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l3-r1',
            questionText:
              'Which set of expressions must be purged from Cambridge & IGCSE formal letters?',
            options: [
              '"Dear Director", "However", "Consequently", "I recommend", "Yours faithfully" — outdated administrative openings that stiffen formal correspondence.',
              '"While traders raise valid concerns...", "I recommend...".',
              'Semicolons and courteous modal verbs.',
              '"Respected Sir", "I beg to state", "cope up with", "kindly do the needful", "thanking you in anticipation".',
            ],
            correctAnswer:
              '"Respected Sir", "I beg to state", "cope up with", "kindly do the needful", "thanking you in anticipation".',
            explanation:
              'Colonial and L1 calques suppress W4/W3 band ceilings (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l3-r2',
            questionText:
              'Which verb phrase correctly replaces "students give their board exams" in international English?',
            options: [
              'Students sit (or take) their board examinations.',
              'Students donate their exams.',
              'Students discuss about their annual board exams.',
              'Students cope up with their exams.',
            ],
            correctAnswer: 'Students sit (or take) their board examinations.',
            explanation:
              'Examiners give/set exams; candidates sit/take them (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L4: Structured Formal Reports: Findings, Risks & Recommendations
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Formal reports on Cambridge 1123, IGCSE 0510, and FBISE SLO papers are judged heavily on scannable architecture (W2) and objective institutional tone (W4). Clear headings—Title, Purpose, Key Findings / Evaluation, Practical Risks, and Phased Recommendations—signal Band 5 control immediately.',
        pakistaniMarkLossTrap:
          'Writing a formal report as one unbroken wall of chatty first-person prose ("Hey Principal, I talked to my friends and they hate plastic bottles!") with zero subheadings or phased implementation.',
        aStarShiftRule:
          'Structure strictly across 4 titled sections, keep calm objective third-person/committee voice, challenge weak financial assumptions with survey evidence, and end with concrete, phased recommendations.',
        urduSummary:
          'رسمی رپورٹ (Formal Report) میں واضح عنوان اور 3 سے 4 ذیلی سرخیوں (Purpose, Findings, Risks, Recommendations) کے ساتھ غیر جانبدار اور پیشہ ورانہ انداز لازمی برقرار رکھیں۔',
        timeAllocationRows: [
          {
            section: 'Title + Purpose & Scope',
            marks: 'W2 Layout',
            timeBudget: '4 min',
            targetPace: 'Crisp 2-sentence institutional frame',
          },
          {
            section: 'Evaluation of Findings & Risks',
            marks: '10 R1–R3',
            timeBudget: '24 min',
            targetPace: 'Counter weak assumptions calmly',
          },
          {
            section: 'Phased Recommendations',
            marks: 'W4 Authority',
            timeBudget: '10 min',
            targetPace: 'Concrete timeline & cost realism',
          },
        ],
        microCheck: {
          questionText:
            'Which opening establishes authentic Band 5 Formal Report register for a Principal-commissioned canteen review?',
          options: [
            'Report on Campus Canteen Nutrition and Single-Use Plastic Reduction\n\nPurpose\nThis report evaluates two competing proposals regarding school canteen menus and bottled drinks ahead of next term.',
            'Hey everyone! Let us talk about canteen snacks today.',
            'Dear Principal, I most humbly beg to state that our school canteen currently sells unhealthy packaged snacks and disposable plastic bottles every break time, so kindly take urgent action immediately.',
          ],
          correctAnswer:
            'Report on Campus Canteen Nutrition and Single-Use Plastic Reduction\n\nPurpose\nThis report evaluates two competing proposals regarding school canteen menus and bottled drinks ahead of next term.',
          examinerExplanation:
            'Crisp report heading + Purpose subheading + measured objective register.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast informal chatty complaints against executive Band 5 committee reporting.',
        pairs: [
          {
            id: 'ob4-l4-c1',
            label: 'Structured Subheadings vs. Unbroken Essay Wall',
            weakBandLabel: 'Band 2 — No Subheadings, Chatty Tone',
            weakScript:
              'I noticed our canteen throws away loads of bottles every day and my friends say fried samosas make them sleepy in fifth period.',
            targetBandLabel: 'Band 5 — Objective Subheaded Finding',
            targetScript:
              'Audit Findings\nWaste logs indicate over six hundred disposable bottles are discarded weekly, while student surveys link heavy fried lunches directly to afternoon lethargy.',
            examinerAnnotation:
              'Subheading + impersonal evidence register earns Band 5 W2 & W4.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l4-c2',
            label: 'Dismantling Vendor Revenue Objections (R3)',
            weakBandLabel: 'Band 2 — Accepting Text 1 Passively',
            weakScript:
              'Contractors say banning fizzy bottles will lose them money so maybe we should not change anything.',
            targetBandLabel: 'Band 5 — Evidence-Based Counter-Evaluation',
            targetScript:
              'Evaluation of Contractor Objections\nAlthough kiosk operators predict falling sales if sugary bottles are removed, they overlook parent survey data showing seventy percent of families currently pack home lunches precisely because healthy campus choices are absent.',
            examinerAnnotation:
              'Turns Text 2 data directly against Text 1’s flawed revenue assumption.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l4-c3',
            label: 'Phased Actionable Recommendations',
            weakBandLabel: 'Band 2 — Vague Wish',
            weakScript:
              'Everyone should try to be healthier and stop using plastic soon.',
            targetBandLabel: 'Band 5 — Sequenced Implementation Plan',
            targetScript:
              'Recommendations\nInstall four filtered steel water stations during Weeks 1–3, subsidise fresh fruit cups through a modest Term 1 stall-rent adjustment, and phase out disposable bottles from Week 4.',
            examinerAnnotation:
              'Practical sequencing proves executive maturity.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four formal-report conventions before drafting.',
        items: [
          {
            id: 'ob4-l4-t1',
            stimulusLine:
              'Genre requirement: "Write a formal report for the Principal."',
            questionText: 'Which layout feature immediately lifts W2 organization marks?',
            options: [
              'Presenting every canteen finding inside one uninterrupted 300-word continuous block so the Principal reads smoothly without section headings.',
              'A clear report title followed by 3–4 short thematic subheadings (Purpose, Findings, Risks, Recommendations).',
              'Opening with "Dear Sir" and ending with "Lots of love".',
            ],
            correctAnswer:
              'A clear report title followed by 3–4 short thematic subheadings (Purpose, Findings, Risks, Recommendations).',
            explanation:
              'Subheadings make institutional reports immediately scannable.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l4-t2',
            stimulusLine:
              'Tone audit inside formal reports.',
            questionText: 'Which phrasing fits objective committee register best?',
            options: [
              '"I totally feel like kids will freak out if water taps break."',
              '"Kindly oblige us by doing the needful immediately."',
              '"Evidence indicates that phased installation minimizes student disruption."',
            ],
            correctAnswer:
              '"Evidence indicates that phased installation minimizes student disruption."',
            explanation:
              'Calm, measured objectivity separates Band 5 reports from slang or petitions.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l4-t3',
            stimulusLine:
              'Addressing maintenance risks in a canteen plastic ban.',
            questionText: 'Why does acknowledging water-filter maintenance strengthen your report?',
            options: [
              'Conceding operational risks and proposing weekly filter audits proves realistic, thorough evaluation (R3).',
              'It proves the proposal should be cancelled.',
              'Formal committee reports should exclude operational obstacles completely so the final proposal sounds confident and persuasive.',
            ],
            correctAnswer:
              'Conceding operational risks and proposing weekly filter audits proves realistic, thorough evaluation (R3).',
            explanation:
              'Addressing practical flaws proactively builds trust with decision-makers.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l4-t4',
            stimulusLine:
              'Subheading style discipline.',
            questionText: 'Should report subheadings be full 15-word sentences ending with full stops?',
            options: [
              'Only use emojis as headings.',
              'No — keep subheadings crisp 2–5 word noun phrases without full stops (e.g., "Key Findings", "Practical Risks").',
              'Yes — expand each report subheading into two explanatory complete sentences so the Principal understands every section before reading the body.',
            ],
            correctAnswer:
              'No — keep subheadings crisp 2–5 word noun phrases without full stops (e.g., "Key Findings", "Practical Risks").',
            explanation:
              'Short noun-phrase headings look crisp and executive.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section A · Structured Formal Report (1123 / 0510 / Board)',
        examConditionLabel: '25 Marks (10 R1–R3 + 15 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'formal_report',
          audienceLabel: 'School Principal & Campus Sustainability Committee',
          registerLabel: 'Objective Institutional Formal Report',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Clear Report Title + at least 3 concise subheadings (Purpose, Findings, Risks, Recommendations)',
            'Objective institutional tone (avoid slang, chatty "hey", or "I beg to state")',
            'Evaluate BOTH contractor profit fears (Text 1) AND health/plastic survey findings (Text 2)',
            'Conclude with phased, practical recommendations including water-filter maintenance',
          ],
          taskInstruction:
            'Write a formal report (250–350 words) for the Principal evaluating the proposal to replace sugary bottled drinks and deep-fried canteen snacks with healthier campus meals and reusable steel flasks.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Canteen Contractor Briefing Note',
              authorVoice: 'Campus Catering Manager',
              text: 'Over sixty percent of our daily kiosk turnover comes from chilled fizzy bottles and quick fried pastries sold during the fifteen-minute break. Fresh fruit salads, grilled wraps, and chilled herbal drinks spoil rapidly if left unsold during rainy days and require extra refrigeration electricity. Banning disposable plastic bottles overnight before installing reliable high-capacity water coolers will leave hundreds of thirsty students queuing endlessly after sports lessons, triggering complaints and slashing our staff wages.',
              hiddenFlawHint:
                'Ignores untapped demand from the majority of families currently boycotting the canteen due to poor nutrition.',
            },
            {
              id: 't2',
              label: 'Text 2 · Student Health & Eco-Club Survey',
              authorVoice: 'Campus Wellness & Environment Audit',
              text: 'Our term-long campus waste audit tallied more than six hundred single-use plastic bottles discarded into playground bins every week, clogging monsoon storm drains. Simultaneously, a survey of four hundred parents revealed that seventy-two percent currently pack home lunches and flasks specifically because nutritious affordable options are unavailable at the kiosk—indicating substantial untapped revenue for any vendor offering wholesome wraps, yoghurt pots, and chilled lemon-mint dispensers. Provided the school installs four audited filtration stations first and trims stall rent slightly during the first adjustment month, both health and vendor earnings can improve together.',
              hiddenFlawHint:
                'Must guarantee regular filter hygiene checks so students actually trust refill stations.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-vendor-spoilage',
              label: 'Vendor concern over perishable spoilage, quick break service & turnover (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['spoil'], ['turnover'], ['refrigerat'], ['vendor'], ['contractor'], ['wage']],
            },
            {
              id: 'a-water-queues',
              label: 'Risk of thirsty queues after sports if bottles vanish before coolers work (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['queue'], ['cooler'], ['station'], ['thirsty'], ['sports']],
            },
            {
              id: 'a-plastic-drains',
              label: '600+ weekly plastic bottles clogging drains (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['plastic'], ['drain'], ['six hundred'], ['waste'], ['bin']],
            },
            {
              id: 'a-untapped-demand',
              label: '72% of families currently pack lunch due to absent healthy choices -> untapped revenue (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['seventy'], ['72'], ['home'], ['untapped'], ['parent'], ['demand'], ['recapture']],
            },
            {
              id: 'a-phased-rent-filters',
              label: 'Phased rollout: install audited water filters first + brief rent adjustment',
              sourceTextId: 't2',
              keywordGroups: [['phased'], ['rent'], ['filter'], ['audit'], ['week'], ['transition']],
            },
          ],
          modelBand5Script:
            'Report on Campus Canteen Nutrition and Plastic-Waste Reform\n\nPurpose\nThis report evaluates two competing perspectives regarding healthier canteen menus and the proposed removal of single-use plastic bottles next term.\n\nEvaluation of Commercial and Environmental Findings\nWaste monitoring confirms that over six hundred disposable bottles enter playground bins weekly, frequently blocking monsoon drains. Although catering contractors reasonably warn that rapid-service snacks generate sixty percent of current sales and that fresh produce risks higher spoilage, their forecast overlooks decisive parent survey evidence: nearly three-quarters of households presently pack home meals solely because nutritious kiosk options do not exist. Introducing reasonably priced grilled wraps, fresh fruit cups, and chilled mint-lime drinks would capture this untapped demand rather than depress vendor wages.\n\nOperational Risks\nNevertheless, the contractor’s warning regarding sudden hydration bottlenecks deserves immediate attention. Enforcing an abrupt plastic ban before high-capacity filtration stations operate smoothly would cause long queues after games periods; moreover, refill taps quickly lose student trust unless filter cartridges undergo documented weekly hygiene inspections.\n\nPhased Recommendations\nTo balance environmental responsibility with commercial viability, the committee recommends a structured four-week transition:\nInstall and hygiene-certify four steel chilled-water dispensers during Weeks 1 and 2 while introducing pre-ordered healthy lunch boxes to curb daily food spoilage. Reduce kiosk rent modestly across Month 1 to offset cold-storage transition costs, and implement the disposable plastic bottle phase-out strictly from Week 4 once student flasks and refill queues run reliably.',
        },
        redlineChallenge: {
          id: 'redline-ob4-l4',
          title: 'Transform a Chatty Band 3 Note Into a Subheaded Band 5 Report',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 120,
          maxWords: 250,
          stimulusContext:
            'Add crisp report subheadings, remove chatty/colonial tone, fix the comma splice, and rebut the vendor’s profit claim with parent survey demand.',
          flawedBand3Script:
            'Respected Principal, Hey I checked our canteen and students throw loads of plastic bottles everywhere. Contractors say healthy food spoils fast, they cannot cope up with losing soda money so maybe we should keep plastic bottles. Kindly do the needful soon.',
          defects: [
            {
              id: 'd-no-headings',
              genomeId: 'EG-OB-08',
              label: 'Informal greeting & colonial opener instead of Report Title + Subheadings',
              flawedSnippetPattern: 'respected\\s+principal|hey\\s+i\\s+checked',
              fixHint: 'Begin with a formal Report Title and clear subheadings (Purpose, Findings, Recommendations).',
            },
            {
              id: 'd-calque-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("spoils fast, they") + "cope up with" calque',
              flawedSnippetPattern: 'spoils\\s+fast,\\s+they|cope\\s+up\\s+with',
              fixHint: 'Replace comma splice with a semicolon/full stop and remove "cope up with".',
            },
            {
              id: 'd-passive-surrender',
              genomeId: 'EG-OB-05',
              label: 'Passive surrender to vendor claim ("maybe we should keep plastic bottles")',
              flawedSnippetPattern: 'maybe\\s+we\\s+should\\s+keep\\s+plastic',
              fixHint: 'Counter using the 72% untapped parent demand + phased water-station plan.',
            },
            {
              id: 'd-needful',
              genomeId: 'EG-OB-08',
              label: 'Colonial closing ("Kindly do the needful")',
              flawedSnippetPattern: 'do\\s+the\\s+needful',
              fixHint: 'Close with crisp phased recommendations.',
            },
          ],
          upgradedBand5Reference:
            'Report on Campus Canteen Nutrition and Plastic Reduction\n\nPurpose\nThis report assesses canteen nutrition reforms and weekly single-use plastic waste across campus.\n\nFindings and Evaluation\nAlthough contractors note that perishable produce spoils faster than bottled sodas, their revenue warning overlooks decisive parent survey data; nearly three-quarters of families currently pack home lunches only because wholesome campus options are unavailable. Offering pre-ordered grilled wraps and chilled dispensers would recapture substantial lost turnover while clearing six hundred weekly bottles from storm drains.\n\nRecommendations\nThe committee recommends installing four hygiene-audited water coolers during Weeks 1–2, offering a modest Month 1 rent adjustment, and phasing out disposable plastic bottles from Week 4.',
        },
        recommendedCalibrationIds: ['cal-dw-astar', 'cal-dw-b', 'cal-dw-d'],
        spokenPitchQuestion:
          'In 25 seconds, recite the 3 section headings of your report and the core recommendation you will deliver.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Structured Campus Canteen Report',
        examConditionLabel: '25 Marks · Subheaded Formal Report',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Campus Canteen Reform Audit',
        stimulusText:
          'Vendors fear fresh-food spoilage and drink queues; eco-audits count 600 weekly plastic bottles and 72% untapped parent demand for healthy campus food.',
        taskInstruction:
          'Write a structured formal report with clear subheadings for the Principal.',
        requiredContentAnchors: ['findings', 'recommendations', 'however'],
        modelResponseTitle: 'Band 5 Report Reference',
        modelResponseText:
          'Report on Canteen Reform\n\nFindings\nAlthough vendors fear spoilage, 72% of parents pack home meals due to absent healthy choices.\n\nRecommendations\nInstall four audited water stations first, adjust Month 1 rent, and phase out disposable bottles in Week 4.',
        spokenDefenseQuestion:
          'Explain aloud why formal reports use subheadings instead of "Dear Principal".',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l4-r1',
            questionText:
              'Which structural combination guarantees Band 5 W2/W4 marks on a Formal Report?',
            options: [
              'Slangy dialogue + exclamation marks.',
              'Copying Text 1 and Text 2 into two columns.',
              'Report Title + concise thematic subheadings (Purpose, Findings, Risks, Recommendations) + objective committee voice.',
              'Formal letter salutation "Dear Sir" + one unbroken 320-word summary paragraph + traditional closing "Yours obediently".',
            ],
            correctAnswer:
              'Report Title + concise thematic subheadings (Purpose, Findings, Risks, Recommendations) + objective committee voice.',
            explanation:
              'Executive architecture + calm objectivity earn top report marks.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l4-r2',
            questionText:
              'How does including a "Practical Risks" section improve your R3 evaluation score?',
            options: [
              'Addressing filter-maintenance costs wastes valuable word budget on technical filler that belongs outside a committee report.',
              'It cancels out your recommendation.',
              'Risks are only for narratives.',
              'Conceding operational hurdles (like water-filter maintenance) and proposing phased safeguards shows realistic judgment.',
            ],
            correctAnswer:
              'Conceding operational hurdles (like water-filter maintenance) and proposing phased safeguards shows realistic judgment.',
            explanation:
              'Balanced risk-mitigation demonstrates Band 5 R3 maturity.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L5: Magazine & Newspaper Articles: Headlines, Angles & Reader Appeal
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Magazine and newspaper articles sit right between formal essays and spoken speeches: they require a sharp headline, a lively reader-facing angle ("Picture your Sunday morning..."), vivid concrete phrasing, and rigorous R3 evaluation of both stimulus viewpoints—never dry bulleted lecture notes.',
        pakistaniMarkLossTrap:
          'Forgetting the headline, writing stiff textbook prose ("In the modern era of technology since time immemorial..."), or throwing in memorized clichés ("double-edged sword", "bolt from the blue").',
        aStarShiftRule:
          'Lead with a punchy 5–10 word headline + relatable human vignette, engage the reader directly ("you / ask yourself"), evaluate both extremes sharply, and close on a memorable journalistic kicker.',
        urduSummary:
          'میگزین آرٹیکل میں جاذبِ نظر سرخی (Headline)، قاری کو جوڑنے والا زندہ اسلوب اور دونوں نقطہ ہائے نظر کا تنقیدی تجزیہ شامل کریں؛ فرسودہ مضمون نما جملوں سے بچیں۔',
        timeAllocationRows: [
          {
            section: 'Headline + Reader Hook Lead',
            marks: 'W4 Voice',
            timeBudget: '5 min',
            targetPace: 'Immediate journalistic angle',
          },
          {
            section: 'Evaluative Feature Paragraphs',
            marks: '10 R1–R3',
            timeBudget: '27 min',
            targetPace: 'Weigh digital detox hype vs. realism',
          },
          {
            section: 'Kicker & Cliché Audit',
            marks: 'W3/W5',
            timeBudget: '8 min',
            targetPace: 'Cut "double-edged sword" filler',
          },
        ],
        microCheck: {
          questionText:
            'Which headline + opening sentence best captures Band 5 youth magazine journalism?',
          options: [
            'Essay on Digital Detox Weekends: Since time immemorial, modern communication tools have acted like a double-edged sword across global teenage society, bringing remarkable academic convenience alongside worrying distractions every evening.',
            'Forty-Eight Hours Offline: Genuine Reset or Just Another Weekend Trend?\n\nTry counting how many times your thumb reached for a glowing screen before breakfast today—chances are you lost track before eight o’clock.',
            'Dear Editor, I beg to state that weekends have many phones.',
          ],
          correctAnswer:
            'Forty-Eight Hours Offline: Genuine Reset or Just Another Weekend Trend?\n\nTry counting how many times your thumb reached for a glowing screen before breakfast today—chances are you lost track before eight o’clock.',
          examinerExplanation:
            'Punchy headline + direct reader hook ("your thumb") immediately locks in magazine register.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how vivid journalistic voice replaces stiff textbook openings and empty clichés.',
        pairs: [
          {
            id: 'ob4-l5-c1',
            label: 'Journalistic Lead vs. Textbook Cliché',
            weakBandLabel: 'Band 2 — Stiff Crammed Essay Opener',
            weakScript:
              'In today’s modern era of science and technology, mobile phones are a double-edged sword with advantages and disadvantages.',
            targetBandLabel: 'Band 5 — Crisp Reader-Facing Lead',
            targetScript:
              'Unplugged Until Monday: Why Total Phone Bans Miss the Real Habit\n\nImagine handing over your smartphone every Friday at dusk. Enthusiasts promise instant tranquillity—yet does locking a handset inside a drawer actually cure Monday’s endless scrolling?',
            examinerAnnotation:
              'Fresh headline, immediate reader involvement, and sharp evaluative question.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob4-l5-c2',
            label: 'Evaluating Extremes With Nuance (R3)',
            weakBandLabel: 'Band 2 — One-Sided Rant',
            weakScript:
              'Phones are evil machines destroying every student’s life completely.',
            targetBandLabel: 'Band 5 — Measured Journalistic Analysis',
            targetScript:
              'While detox clubs rightly highlight deeper sleep and face-to-face cricket matches, demanding total weekend blackouts overlooks families who rely on shared rides, part-time shifts, and family check-ins.',
            examinerAnnotation:
              'Respects real benefits while puncturing privileged assumptions.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l5-c3',
            label: 'Memorable Kicker Ending',
            weakBandLabel: 'Band 2 — Flat Textbook Ending',
            weakScript:
              'In conclusion, we can say that balance is good for all people.',
            targetBandLabel: 'Band 5 — Resonant Feature Kicker',
            targetScript:
              'Real digital freedom rarely comes from dramatic forty-eight-hour stunts; it begins the quiet moment you leave your charger outside the bedroom door on an ordinary Tuesday night.',
            examinerAnnotation:
              'Lands a vivid, concrete image readers remember.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four magazine-article craft rules.',
        items: [
          {
            id: 'ob4-l5-t1',
            stimulusLine:
              'Format check for a student magazine article.',
            questionText: 'What should sit at the very top of your script?',
            options: [
              'A full right-aligned postal return address, formal calendar date, and traditional salutation "Dear Sir".',
              'A numbered list of 8 bullets.',
              'A crisp, engaging headline (4–12 words) that hints at your evaluative angle.',
            ],
            correctAnswer:
              'A crisp, engaging headline (4–12 words) that hints at your evaluative angle.',
            explanation:
              'Headlines frame journalistic voice cleanly.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l5-t2',
            stimulusLine:
              'Candidate opens with: "Since the dawn of civilisation, technology has been a double-edged sword."',
            questionText: 'Why do Cambridge markers groan at this sentence?',
            options: [
              'It is a memorized academy cliché unrelated to the specific stimulus debate (EG-OB-06).',
              'Civilisation is spelled with an s.',
              'School magazine feature articles should avoid everyday digital topics because examiners expect literary or historical essays instead.',
            ],
            correctAnswer:
              'It is a memorized academy cliché unrelated to the specific stimulus debate (EG-OB-06).',
            explanation:
              'Open directly inside the specific topic with fresh observation.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob4-l5-t3',
            stimulusLine:
              'Text 1 celebrates "48-hour weekend blackouts"; Text 2 highlights rebound binging on Monday.',
            questionText: 'Which synthesis shows Band 5 R3 insight?',
            options: [
              'Saying smartphones should be banned worldwide.',
              'Pointing out that crash detox weekends often trigger Monday rebound scrolling unless paired with daily weekday limits.',
              'Summarizing every single usage statistic from Text 1 neatly inside an indented bullet list without adding journalistic commentary.',
            ],
            correctAnswer:
              'Pointing out that crash detox weekends often trigger Monday rebound scrolling unless paired with daily weekday limits.',
            explanation:
              'Exposes behavioural rebound directly from Text 2.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l5-t4',
            stimulusLine:
              'Reader pronouns in youth magazine features.',
            questionText: 'Is addressing readers directly with "you" and "imagine" appropriate in a magazine article?',
            options: [
              'No — magazine articles must sound like legal contracts.',
              'Only if you pair direct reader questions with casual mobile-chat abbreviations like "LOL" and "BTW" to match teenage speech.',
              'Yes — lively, respectful direct address distinguishes an authentic magazine feature from a stiff formal report.',
            ],
            correctAnswer:
              'Yes — lively, respectful direct address distinguishes an authentic magazine feature from a stiff formal report.',
            explanation:
              'Engaging yet articulate semi-formal tone earns Band 5 W4.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section A · Youth Magazine Feature Article (1123 / 0500 / 0510)',
        examConditionLabel: '25 Marks (10 R1–R3 + 15 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'magazine_article',
          audienceLabel: 'Teenage & Sixth-Form Magazine Readers',
          registerLabel: 'Lively, Articulate Journalistic Feature',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Sharp engaging Headline on Line 1 (no letter salutation, no raw bullet lists)',
            'Lively reader-facing voice ("you / imagine / ask yourself") free of slang or crammed clichés',
            'Evaluate BOTH Text 1 (sleep, hobbies & conversation gains) AND Text 2 (rebound scrolling & practical safety/study needs)',
            'Close with a memorable journalistic kicker advocating daily sustainable boundaries',
          ],
          taskInstruction:
            'Write a magazine article (250–350 words) for your school magazine evaluating whether teenagers should take part in strict "Smartphone-Free Weekend" pledges.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · "Offline Saturday" Club Feature',
              authorVoice: 'Youth Wellness Coordinator',
              text: 'Students who locked their handsets in hallway baskets from Friday dusk to Sunday night reported startling shifts within a single month. Without midnight notifications glowing under pillows, average sleep climbed by over an hour, while forgotten hobbies—sketching, street cricket, and unhurried family dinners—quietly returned. Members described a rare relief from social-media comparison, realizing how much mental static evaporated once constant status updates paused for forty-eight uninterrupted hours.',
              hiddenFlawHint:
                'Assumes teenagers have zero legitimate weekend safety, transit, or academic coordination needs and overlooks Monday rebound habits.',
            },
            {
              id: 't2',
              label: 'Text 2 · Digital Psychology Column',
              authorVoice: 'Adolescent Media Researcher',
              text: 'Strict all-or-nothing weekend blackouts resemble crash diets: impressive for a social-media boast on Monday morning, yet notoriously unsustainable. Behavioural diaries show many teens who abstain fiercely on Saturday spend double their normal hours binge-scrolling on Sunday night to catch up on missed group chats. Worse still, teenagers commuting to coaching classes, helping family shops, or collaborating on shared lab slides genuinely rely on maps and quick messaging. Building calm weekday micro-boundaries—such as phone-free study blocks and banning screens from bedrooms—alters habits far more durably than dramatic weekend stunts.',
              hiddenFlawHint:
                'Underestimates how a single offline weekend can still serve as an eye-opening initial reset before daily habits stick.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-sleep-hobbies',
              label: 'Improved sleep, rediscovered hobbies & relief from social comparison (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['sleep'], ['hobby'], ['hobbies'], ['cricket'], ['comparison'], ['dinner']],
            },
            {
              id: 'a-crash-rebound',
              label: 'Crash-diet comparison & Sunday/Monday rebound binge-scrolling (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['crash'], ['rebound'], ['binge'], ['monday'], ['sunday night'], ['unsustainable']],
            },
            {
              id: 'a-practical-comms',
              label: 'Genuine safety, transport, family-work & study-group messaging needs (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['commut'], ['map'], ['safety'], ['group'], ['study'], ['family']],
            },
            {
              id: 'a-daily-boundaries',
              label: 'Sustainable daily boundaries (bedroom-free charging, quiet study blocks)',
              sourceTextId: 't2',
              keywordGroups: [['bedroom'], ['daily'], ['weekday'], ['boundar'], ['study block'], ['charger']],
            },
          ],
          modelBand5Script:
            'Forty-Eight Hours Offline: Genuine Reset or Crash-Diet Stunt?\n\nTry remembering the last Sunday you spent without checking a glowing screen before breakfast. Across dozens of campuses, "Smartphone-Free Weekend" pledges promise instant calm—yet before you lock your handset in a hall drawer, ask yourself whether dramatic blackouts actually fix our Monday habits.\n\nTo be fair, early offline clubs report undeniable rewards. Silencing midnight alerts stretches teenage sleep noticeably, revives neglected pursuits like sketching and neighbourhood cricket, and grants welcome breathing space from relentless online comparison. Experiencing even one unhurried family meal without pinging notifications can be genuinely eye-opening.\n\nHowever, treating total weekend abstinence as a cure-all overlooks stubborn everyday realities. Much like severe crash diets, rigid blackouts frequently spark rebound binge-scrolling the moment Sunday evening arrives as students scramble through unread group messages. Equally impractical, teenagers travelling to weekend coaching sessions, coordinating rides home, or editing shared science slides genuinely need maps and quick check-ins; banning devices outright mistakes helpful tools for pure addiction.\n\nIf you want real freedom from algorithmic distraction, skip the theatrical forty-eight-hour stunt—or use it strictly once as a wake-up experiment. Durable calm grows from quiet weekday routines: charging phones outside the bedroom overnight, muting non-urgent alerts during revision blocks, and keeping family tables screen-free every evening. Real self-control is not proven by surviving an empty Saturday; it shows in how calmly you handle an ordinary Tuesday night.',
        },
        redlineChallenge: {
          id: 'redline-ob4-l5',
          title: 'Upgrade a Stiff Band 3 Essay Into a Punchy Magazine Feature',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Add a sharp headline, cut the "bolt from the blue" / textbook cliché, remove bullet notes, fix the comma splice, and evaluate weekend blackouts critically.',
          flawedBand3Script:
            'In the modern era of technology smartphones hit teens like a bolt from the blue. Offline weekends help sleep, however students binge on Monday morning. Here are my points:\n- Better sleep and hobbies\n- Need phones for maps\nIn conclusion both views are nice so you decide.',
          defects: [
            {
              id: 'd-cliche',
              genomeId: 'EG-OB-06',
              label: 'Textbook cliché ("modern era of technology" + "bolt from the blue")',
              flawedSnippetPattern: 'modern\\s+era\\s+of\\s+technology|bolt\\s+from\\s+the\\s+blue',
              fixHint: 'Replace with a crisp magazine headline and relatable reader hook.',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice before "however"',
              flawedSnippetPattern: ',\\s*however\\b',
              fixHint: 'Use a semicolon or full stop before "However,".',
            },
            {
              id: 'd-bullets',
              genomeId: 'EG-OB-02',
              label: 'Raw bullet points inside a magazine feature',
              flawedSnippetPattern: '^\\s*-\\s+',
              fixHint: 'Weave ideas into lively, connected journalistic paragraphs.',
            },
            {
              id: 'd-fence',
              genomeId: 'EG-OB-05',
              label: 'Neutral fence-sitting ("both views are nice so you decide")',
              flawedSnippetPattern: 'both\\s+views\\s+are\\s+nice',
              fixHint: 'Take a clear editorial stance favouring sustainable daily boundaries.',
            },
          ],
          upgradedBand5Reference:
            'Unplugged Until Monday: Reset or Rebound Trap?\n\nImagine locking your phone in a drawer every Friday dusk. Supporters rightly highlight deeper sleep, revived weekend hobbies, and relief from social comparison; however, strict forty-eight-hour blackouts often act like crash diets that trigger frantic Monday rebound scrolling.\n\nJust as importantly, students commuting to weekend classes or coordinating family transport still need practical messaging and maps. Rather than relying on theatrical weekend bans, build calm weekday boundaries: keep chargers outside the bedroom and protect distraction-free evening study blocks.',
        },
        recommendedCalibrationIds: ['cal-dw-astar', 'cal-dw-b', 'cal-dw-d'],
        spokenPitchQuestion:
          'Read your headline and opening hook aloud in 20 seconds — would a teenager actually keep reading?',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'Youth Magazine Feature Article',
        examConditionLabel: '25 Marks · Journalistic Feature + R3',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Smartphone-Free Weekend Pledges',
        stimulusText:
          'Offline clubs praise better sleep and hobbies; media psychologists warn of crash-diet Monday rebound scrolling and practical transport/study needs.',
        taskInstruction:
          'Write a magazine article with a headline evaluating Smartphone-Free Weekend pledges.',
        requiredContentAnchors: ['sleep', 'rebound', 'however'],
        modelResponseTitle: 'Band 5 Magazine Feature Reference',
        modelResponseText:
          'Forty-Eight Hours Offline: Reset or Crash Diet?\n\nWhile offline weekends boost sleep and hobbies, rigid blackouts spark Monday rebound scrolling and ignore real transit needs. Quiet daily bedroom boundaries beat dramatic weekend stunts every time.',
        spokenDefenseQuestion:
          'Explain aloud how your headline signals your editorial stance.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l5-r1',
            questionText:
              'Which opening kills magazine-article register immediately?',
            options: [
              'A calm evaluative contrast of both sides.',
              '"In the modern era of science and technology, phones are a double-edged sword."',
              'A crisp headline followed by a relatable question addressing the reader ("you").',
              'A short concrete vignette highlighting the debate.',
            ],
            correctAnswer:
              '"In the modern era of science and technology, phones are a double-edged sword."',
            explanation:
              'Avoid memorized textbook clichés (EG-OB-06).',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob4-l5-r2',
            questionText:
              'Why should a magazine feature avoid raw bulleted lists?',
            options: [
              'Using bullet points inside magazine features causes invigilators to miscount total words and apply automatic length penalties.',
              'Examiners dislike short paragraphs.',
              'Articles are judged on engaging continuous prose flow, narrative transitions, and journalistic voice.',
              'Bullets are only allowed in poems.',
            ],
            correctAnswer:
              'Articles are judged on engaging continuous prose flow, narrative transitions, and journalistic voice.',
            explanation:
              'Fluid paragraphs with strong topic sentences earn Band 5 W2/W4.',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L6: IGCSE 0500 Extended Response: Persona Transformation (Journal)
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[5]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'IGCSE 0500 Paper 1 Question 3 (25 marks: 15 Reading + 10 Writing) asks you to step inside a character’s shoes—writing a field journal, interview, or speech—while weaving explicit facts AND subtle implicit feelings from the stimulus passage across all three prompt bullet points in 100% own words.',
        pakistaniMarkLossTrap:
          'Retelling the passage chronologically in third person instead of adopting first-person voice, skipping the subtle 3rd bullet (hopes/fears for the future), or lifting 5-word descriptive lines verbatim.',
        aStarShiftRule:
          'Lock into authentic first-person character voice ("I / my field notebook"), cover all 3 content bullets evenly with implicit emotional texture, and paraphrase every source fact naturally.',
        urduSummary:
          'IGCSE 0500 کے Persona Transformation سوال میں کردار کی اپنی آواز (first-person voice) اختیار کریں، تینوں نکات کو برابر جگہ دیں اور متن کے الفاظ نقل کیے بغیر اندرونی جذبات بیان کریں۔',
        timeAllocationRows: [
          {
            section: 'Colour-Code Stimulus for Bullets 1, 2 & 3',
            marks: '15 R1–R3',
            timeBudget: '10 min',
            targetPace: '5 details per bullet',
          },
          {
            section: 'Draft In-Character Journal (250–350w)',
            marks: '10 W1–W5',
            timeBudget: '30 min',
            targetPace: 'Authentic reflective voice',
          },
          {
            section: 'Zero-Lift & 3-Bullet Balance Audit',
            marks: 'Check',
            timeBudget: '5 min',
            targetPace: 'Verify Bullet 3 inference depth',
          },
        ],
        microCheck: {
          questionText:
            'In an IGCSE 0500 Persona Journal, where do most candidates lose 4–5 Reading marks?',
          options: [
            'By writing in the first person "I".',
            'By paraphrasing source passage details cleanly into fresh natural phrasing instead of repeating the original narrator’s exact nouns and verbs verbatim.',
            'By spending 80% of their words on Bullet 1 (physical events) and rushing Bullet 3 (implicit reflections, regrets, or future hopes) in two lines.',
          ],
          correctAnswer:
            'By spending 80% of their words on Bullet 1 (physical events) and rushing Bullet 3 (implicit reflections, regrets, or future hopes) in two lines.',
          examinerExplanation:
            'Equal 1/3 depth across all three bullets—especially implicit reflection—unlocks 13–15/15 Reading.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast mechanical third-person retelling against vivid, zero-lift Band 5 persona writing.',
        pairs: [
          {
            id: 'ob4-l6-c1',
            label: 'Authentic Character Voice vs. Mechanical Summary',
            weakBandLabel: 'Band 2 — Detached Summary',
            weakScript:
              'Dr. Rehan climbed the Deosai ridge in rain and found rare blue poppies under wet shale while his sponsor wanted commercial photos.',
            targetBandLabel: 'Band 5 — Reflective Field-Journal Persona',
            targetScript:
              'Field Journal — Evening Camp, Deosai Rim\n\nMy fingers are still stiff from the afternoon sleet, yet sketching those cobalt petals tucked beneath damp slate made every bruised ankle worthwhile.',
            examinerAnnotation:
              'Inhabits character voice seamlessly while paraphrasing stimulus details.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob4-l6-c2',
            label: 'Developing Implicit Tension (Bullet 2/3)',
            weakBandLabel: 'Band 2 — Surface Fact Only',
            weakScript:
              'The sponsor asked for GPS coordinates and Rehan felt annoyed.',
            targetBandLabel: 'Band 5 — Layered Character Evaluation',
            targetScript:
              'Yet Tariq’s insistence on publishing exact GPS pins tonight leaves me deeply uneasy; exposing a fragile twenty-stem colony to trophy collectors would betray the very conservation grant that funded our mules.',
            examinerAnnotation:
              'Extrapolates implicit ethical dilemma strictly grounded in Text C clues.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l6-c3',
            label: 'Fresh Own-Words Paraphrase',
            weakBandLabel: 'Band 1 — Lifted Phrase',
            weakScript:
              'Thick freezing mist swallowed our canvas ridge tents within ten minutes.',
            targetBandLabel: 'Band 5 — Clean Own-Words Rebuilding',
            targetScript:
              'Within moments, icy valley cloud blotted out our entire camp.',
            examinerAnnotation:
              'Preserves atmospheric accuracy with zero verbatim copying.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four IGCSE 0500 Extended Response rules.',
        items: [
          {
            id: 'ob4-l6-t1',
            stimulusLine:
              'Persona task: "Write the botanist’s evening journal entry covering: (1) terrain hazards, (2) disagreements with the sponsor, (3) hopes for protecting the site."',
            questionText: 'How should you allocate your 300 words across the 3 bullets?',
            options: [
              'Roughly one full, rich paragraph per bullet (~90–110 words each) in authentic first-person voice.',
              '250 words on Bullet 1 and 20 words each on Bullets 2 and 3.',
              'Invent an alien attack not hinted at in the passage.',
            ],
            correctAnswer:
              'Roughly one full, rich paragraph per bullet (~90–110 words each) in authentic first-person voice.',
            explanation:
              'Balanced coverage + grounded inference earns Band 5 Reading.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l6-t2',
            stimulusLine:
              'Grounded inference vs. wild invention.',
            questionText: 'Can you invent dramatic new subplots (like a bear attack) not implied in the stimulus?',
            options: [
              'Only in the final sentence.',
              'No — every detail and reflection must stay rooted in explicit or implied clues from the stimulus text.',
              'Yes — inventing dramatic side characters and surprise plot twists beyond the passage earns extra W1 creativity marks on 0500.',
            ],
            correctAnswer:
              'No — every detail and reflection must stay rooted in explicit or implied clues from the stimulus text.',
            explanation:
              '0500 Extended Response tests reading fidelity through creative persona.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob4-l6-t3',
            stimulusLine:
              'Register of a private scientist’s field journal.',
            questionText: 'Which stylistic touch makes the journal feel genuine?',
            options: [
              'Signing off "Yours faithfully, Board Secretary".',
              'Opening journal paragraphs explicitly with "According to Text C paragraph 3..." so the examiner verifies every factual link clearly.',
              'Thoughtful first-person reflection ("Tonight’s entry", "I still wonder whether...") blending scientific precision with quiet personal conscience.',
            ],
            correctAnswer:
              'Thoughtful first-person reflection ("Tonight’s entry", "I still wonder whether...") blending scientific precision with quiet personal conscience.',
            explanation:
              'Consistent persona voice earns Band 5 Writing (W4).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l6-t4',
            stimulusLine:
              'Verbatim lifting rule in 0500 Paper 1 Q3.',
            questionText: 'What happens if you copy lush descriptive lines from the source passage into your journal?',
            options: [
              'Examiners ignore lifted spans when awarding Band 4–5 Reading and Writing marks.',
              'Examiners reward exact copying.',
              'Copying full descriptive phrases straight from Text C earns extra R1 reading marks as embedded textual quotation evidence.',
            ],
            correctAnswer:
              'Examiners ignore lifted spans when awarding Band 4–5 Reading and Writing marks.',
            explanation:
              'Always transform source clues into your character’s own fresh expression (EG-OB-01).',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'IGCSE 0500 Extended Response · Persona Field Journal (25/40 Marks)',
        examConditionLabel: '25 Marks (15 R1–R3 + 10 W1–W5) · 250–350 Words',
        directedSpec: {
          genre: 'persona_journal',
          audienceLabel: 'Personal Field Journal of Botanist Dr. Rehan',
          registerLabel: 'Reflective First-Person Scientific Journal',
          maxReadingMarks: 15,
          maxWritingMarks: 10,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Authentic first-person field-journal voice ("I / my", evening camp perspective)',
            'Cover ALL 3 strands evenly: (1) ridge terrain/discovery, (2) ethical clash with sponsor, (3) future protection plan',
            'Zero 5-word verbatim lifts from source notes',
            'Weigh the sponsor’s funding argument critically before committing to your conservation stance',
          ],
          taskInstruction:
            'You are botanist Dr. Rehan. Write your evening field-journal entry (250–350 words) reflecting on today’s discovery of the rare alpine blue poppy, your disagreement with expedition sponsor Tariq over publishing GPS coordinates, and your plan to protect the valley responsibly.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Expedition Narrative Notes (Terrain & Discovery)',
              authorVoice: 'Field Log Summary',
              text: 'After six exhausting hours climbing loose scree ridges above the Deosai plateau in biting sleet, Dr. Rehan spotted twenty fragile cobalt-blue alpine poppies sheltering beneath a damp overhang of dark slate. Local shepherd Karim, who had guided the mules across two swollen meltwater streams, cautioned softly that poachers had already stripped a neighbouring valley bare the previous summer after photographs circulated online. Rehan pressed a single fallen petal inside blotting paper and sketched the micro-habitat carefully without disturbing a single root.',
              hiddenFlawHint:
                'Highlights both scientific wonder and severe poaching vulnerability if exact location leaks.',
            },
            {
              id: 't2',
              label: 'Text 2 · Sponsor Satellite Dispatch (Funding & Publicity)',
              authorVoice: 'Expedition Sponsor Tariq',
              text: 'Back at base camp, sponsor Tariq celebrated the find immediately and drafted a press release featuring high-resolution drone shots and exact valley GPS coordinates to impress urban donors before next quarter’s budget review. He insisted that without viral publicity and dramatic geotagged footage, private grants for highland research would dry up altogether. Rehan hesitated beside the lantern, torn between needing Tariq’s funding for next year’s seed bank and fearing that public coordinates would summon commercial collectors before provincial rangers could establish a protected buffer zone.',
              hiddenFlawHint:
                'Falsely equates donor fundraising with revealing exact endangered coordinates—general regional reporting could satisfy donors safely.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-climb-poppies',
              label: 'Gruelling sleet climb, swollen streams & fragile blue poppies beneath dark slate (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['sleet'], ['popp'], ['petal'], ['slate'], ['stream'], ['climb']],
            },
            {
              id: 'a-karim-poaching',
              label: 'Shepherd Karim’s warning about poachers stripping a nearby valley after online photos (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['karim'], ['poach'], ['collector'], ['strip'], ['shepherd'], ['online']],
            },
            {
              id: 'a-tariq-funding',
              label: 'Sponsor Tariq’s pressure for drone publicity & GPS pins to secure grants (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['tariq'], ['sponsor'], ['gps'], ['coordinate'], ['donor'], ['grant'], ['drone']],
            },
            {
              id: 'a-ethical-counter',
              label: 'Challenging Tariq’s false choice: fundraising does not require exposing exact coordinates',
              sourceTextId: 't2',
              keywordGroups: [['however'], ['overlook'], ['false'], ['compromise'], ['betray'], ['risk']],
            },
            {
              id: 'a-protection-plan',
              label: 'Withholding exact pins until rangers secure buffer zone + sharing broad regional story for donors',
              sourceTextId: 't2',
              keywordGroups: [['ranger'], ['buffer'], ['seed'], ['withhold'], ['protect'], ['regional']],
            },
          ],
          modelBand5Script:
            'Field Journal — Evening Camp, Deosai Plateau\n\nMy boots are still soaked from wading through icy snowmelt, and my calves ache from hours scrambling up unstable shale in stinging sleet; yet tonight feels extraordinary. Tucked under a wet ledge of dark rock, I finally found a living colony of twenty cobalt-blue poppies. Mindful of how delicate alpine soil can be, I avoided touching a single root, sketching the micro-climate patiently while collecting only one wind-dropped petal between dry blotting sheets.\n\nYet the elation faded the instant I returned to the tent lanterns. Our guide Karim had quietly reminded me on the trail how rare-plant poachers emptied a neighbouring valley last summer within weeks of online photographs going viral. Despite that sobering precedent, my sponsor Tariq wants to broadcast drone footage stamped with exact GPS coordinates to dazzle urban donors before next quarter’s funding review. I understand his anxiety: securing next season’s seed-bank budget is genuinely difficult without public excitement. However, his assumption that donor support depends on publishing exact map pins is deeply flawed—what good is funding a conservation study if our own press release invites commercial collectors straight to the ledge?\n\nTomorrow morning I intend to propose a firm compromise before the satellite uplink opens. Tariq can share compelling regional photography and my botanical sketches to satisfy grant committees, whereas exact valley coordinates must remain confidential with provincial wildlife rangers until an official protected buffer zone and local warden roster led by Karim’s village are established. Discovery carries no honour if we fail to guard what we find.',
        },
        redlineChallenge: {
          id: 'redline-ob4-l6',
          title: 'Repair a Third-Person Lifted Band 3 Script Into Band 5 Persona',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Switch from detached third-person summary into Dr. Rehan’s first-person field journal, remove the verbatim lift and comma splice, and take a clear ethical conservation stance.',
          flawedBand3Script:
            'Dr. Rehan climbed the mountain and spotted twenty fragile cobalt-blue alpine poppies sheltering beneath a damp overhang of dark slate. Tariq wanted viral publicity, he needed money from urban donors. Karim warned about poachers in another valley. Both Tariq and Karim have valid opinions about what should happen next.',
          defects: [
            {
              id: 'd-third-person',
              genomeId: 'EG-OB-08',
              label: 'Detached third-person summary ("Dr. Rehan climbed") instead of first-person persona',
              flawedSnippetPattern: 'dr\\.?\\s+rehan\\s+climbed',
              fixHint: 'Rewrite in Dr. Rehan’s authentic first-person journal voice ("Field Journal — Tonight my boots still ache...").',
            },
            {
              id: 'd-lift',
              genomeId: 'EG-OB-01',
              label: 'Verbatim 9-word lift ("spotted twenty fragile cobalt-blue alpine poppies sheltering beneath a damp overhang")',
              flawedSnippetPattern: 'cobalt-blue\\s+alpine\\s+poppies\\s+sheltering\\s+beneath',
              fixHint: 'Paraphrase the discovery freshly in Dr. Rehan’s own words.',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("viral publicity, he needed")',
              flawedSnippetPattern: 'publicity,\\s+he\\s+needed',
              fixHint: 'Connect cleanly using a semicolon or subordinating conjunction ("because").',
            },
            {
              id: 'd-fence',
              genomeId: 'EG-OB-05',
              label: 'Passive fence-sitting ("Both Tariq and Karim have valid opinions")',
              flawedSnippetPattern: 'both\\s+tariq\\s+and\\s+karim\\s+have\\s+valid',
              fixHint: 'Commit to withholding exact GPS pins until rangers establish a protected zone.',
            },
          ],
          upgradedBand5Reference:
            'Field Journal — High Camp\n\nTonight my hands still tremble from cold sleet, yet uncovering a tiny cluster of blue highland flowers sheltered beneath dark rock felt unforgettable. However, Karim’s quiet warning about poachers emptying an adjacent valley last summer has left me deeply troubled by Tariq’s press draft.\n\nAlthough Tariq understandably seeks dramatic publicity because urban donors expect visible proof before renewing our seed-bank grant, exposing exact coordinates would invite collectors before rangers can guard the ridge. Tomorrow I will offer him regional photographs for donors while locking precise map data strictly inside provincial conservation records.',
        },
        recommendedCalibrationIds: ['cal-dw-astar', 'cal-dw-b', 'cal-dw-d'],
        spokenPitchQuestion:
          'Speak aloud for 25 seconds AS Dr. Rehan explaining why you will protect the coordinates without alienating your sponsor.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: '0500 Persona Field Journal',
        examConditionLabel: '25 Marks · First-Person Persona + Own Words',
        targetMinWords: 120,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Deosai Poppy Expedition Notes',
        stimulusText:
          'Botanist Rehan discovers 20 rare poppies; guide Karim warns of poaching; sponsor Tariq wants public GPS pins for donors.',
        taskInstruction:
          'Write Dr. Rehan’s first-person field journal weighing publicity vs. conservation.',
        requiredContentAnchors: ['journal', 'poach', 'however'],
        modelResponseTitle: 'Band 5 Journal Reference',
        modelResponseText:
          'Field Journal — Tonight I found twenty rare blue poppies beneath wet slate. Although Tariq needs donor funding, Karim’s poaching warning proves publishing GPS pins is reckless; I will share regional sketches while guarding exact coordinates for wildlife rangers.',
        spokenDefenseQuestion:
          'Explain aloud how you kept Dr. Rehan’s voice consistent across all three bullets.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l6-r1',
            questionText:
              'What happens if you write an IGCSE 0500 Persona Journal in third-person ("Dr. Rehan walked...") instead of first-person ("I")?',
            options: [
              'You break the required persona voice, severely capping Writing and Audience marks.',
              'Shifting into detached third-person narration still earns full Writing marks whenever every explicit factual bullet from Text C stays accurate.',
              'Third person is preferred for journals.',
              'Only Paper 2 checks persona.',
            ],
            correctAnswer:
              'You break the required persona voice, severely capping Writing and Audience marks.',
            explanation:
              'Consistent first-person voice is mandatory on persona tasks (W4).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l6-r2',
            questionText:
              'How should you balance the three content bullets in an IGCSE 0500 Extended Response?',
            options: [
              'Write 60 words total.',
              'Give all three bullets roughly equal paragraph depth, especially Bullet 3’s implicit thoughts and future plans.',
              'Focus solely on Bullet 1 and skip Bullet 3.',
              'Copy five complete descriptive sentences directly from Text C under each of the three bullets to guarantee balanced coverage.',
            ],
            correctAnswer:
              'Give all three bullets roughly equal paragraph depth, especially Bullet 3’s implicit thoughts and future plans.',
            explanation:
              'Even coverage + implicit development unlocks Band 5 Reading.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L7: IGCSE 0510 Informative Emails, Reviews & Balanced Articles (120-160w)
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[6]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'IGCSE 0510 Paper 1 Writing (Exercises 5 & 6: 15 marks each, strict 120–160 words) punishes bloated 260-word essays and rewards ultra-crisp precision. Every single bullet point in the task must be developed cleanly with zero wasted filler, exact register control (warm semi-formal for friend emails vs. poised formal for reviews/reports), and spotless accuracy.',
        pakistaniMarkLossTrap:
          'Writing a 40-word redundant greeting ("How are you? I hope you are in the pink of health and your family is fine too...") leaving only 90 words for all three required task bullets, or overshooting 220 words with sloppy errors.',
        aStarShiftRule:
          'Cut empty greetings to 1 crisp line (<=12 words), allocate ~40 focused words to EACH of the 3 content bullets inside 135–158 words, and finish with a natural register-matched sign-off.',
        urduSummary:
          'IGCSE 0510 کے 120 تا 160 الفاظ والے ای میل یا ریویو میں لمبی غیر ضروری تمہید سے بچیں اور تینوں مطلوبہ نکات کو صاف، مختصر اور درست انگریزی میں مکمل کریں۔',
        timeAllocationRows: [
          {
            section: 'Warm/Polite 1-Line Opening',
            marks: 'Register',
            timeBudget: '2 min',
            targetPace: '10–14 words max',
          },
          {
            section: '3 Focused Content Bullets',
            marks: '6 Content',
            timeBudget: '14 min',
            targetPace: '~40 words per bullet',
          },
          {
            section: '120–160w Word-Count & Accuracy Sweep',
            marks: '9 Language',
            timeBudget: '4 min',
            targetPace: 'Verify 0 calques & 0 splices',
          },
        ],
        microCheck: {
          questionText:
            'In a 120–160 word IGCSE 0510 email to a friend about a weekend robotics camp, why does opening with "I hope this email finds you in the pink of health and high spirits..." hurt your score?',
          options: [
            'It wastes 25+ words of your tight 160-word budget on a memorized cliché that adds zero content marks.',
            'Informal email prompts to close classmates are never assessed on Cambridge IGCSE 0510 Paper 1 Writing tasks.',
            'Health words are banned.',
          ],
          correctAnswer:
            'It wastes 25+ words of your tight 160-word budget on a memorized cliché that adds zero content marks.',
          examinerExplanation:
            'Jump straight into warm, natural relevance inside 10 words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how tight 120–160w architecture earns 14–15/15 on IGCSE 0510.',
        pairs: [
          {
            id: 'ob4-l7-c1',
            label: 'Crisp Natural Email Opener vs. Cliché Padding',
            weakBandLabel: 'Band 2 — Bloated Cliché Opening',
            weakScript:
              'Dear Friend, I hope you are fine and in the pink of health by the grace of Almighty. I am writing this email to tell you about a workshop I attended.',
            targetBandLabel: 'Band 5 — Immediate Natural Opener',
            targetScript:
              'Hi Omar,\n\nI just returned from our city’s weekend robotics exchange, and I had to tell you what happened.',
            examinerAnnotation:
              'Warm, natural, 18 words — leaves 135 words purely for rich bullet development.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l7-c2',
            label: 'Balanced Evaluation Inside 150 Words',
            weakBandLabel: 'Band 2 — Shallow Listing',
            weakScript:
              'We built a robot and it was nice and fun. The room was a bit hot though.',
            targetBandLabel: 'Band 5 — Specific Concrete Development',
            targetScript:
              'Although afternoon soldering stations ran short of spare sensors, collaborating with visiting students from Multan taught us how to debug solar-tracking code under real time pressure.',
            examinerAnnotation:
              'Specific, balanced, and syntactically varied in 27 words.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l7-c3',
            label: 'Register Match on Closing',
            weakBandLabel: 'Band 1 — Wrong Formal Sign-Off to a Friend',
            weakScript:
              'Thanking you in anticipation, Yours obediently, Saad.',
            targetBandLabel: 'Band 5 — Natural Friendly Closing',
            targetScript:
              'Let me know before Thursday if you want to join next month’s team!\n\nBest wishes,\nSaad',
            examinerAnnotation:
              'Spot-on semi-formal friendliness.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Check four IGCSE 0510 120–160w precision rules.',
        items: [
          {
            id: 'ob4-l7-t1',
            stimulusLine:
              'Word guidance on IGCSE 0510 Extended Paper 1 Writing.',
            questionText: 'What happens if you write only 85 words or ramble to 290 words?',
            options: [
              'Word count is completely ignored.',
              'Under-length scripts miss full bullet development while overly long scripts lose concision and rack up SPaG slips.',
              'Expanding an IGCSE 0510 email cleanly toward 290 words demonstrates superior fluency and routinely unlocks extra language credit.',
            ],
            correctAnswer:
              'Under-length scripts miss full bullet development while overly long scripts lose concision and rack up SPaG slips.',
            explanation:
              'Stay cleanly inside 120–160 words for peak 0510 efficiency.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob4-l7-t2',
            stimulusLine:
              'Email to a classmate inviting them to next month’s robotics exchange.',
            questionText: 'Which sign-off matches semi-formal audience register?',
            options: [
              '"Yours faithfully, Sir".',
              '"I beg to remain your obedient servant."',
              '"Best wishes, Saad" or "See you soon, Saad".',
            ],
            correctAnswer: '"Best wishes, Saad" or "See you soon, Saad".',
            explanation:
              'Audience-matched register unlocks Band 5 Language marks.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l7-t3',
            stimulusLine:
              'Task includes 3 required bullets: (1) what you built, (2) one honest weakness of the event, (3) why your friend should apply.',
            questionText: 'What happens if you skip Bullet 2 to stay positive?',
            options: [
              'Content marks drop automatically because every required bullet must be addressed.',
              'Examiners still award 6/6 on Content whenever your email maintains an enthusiastic tone across the remaining two prompts.',
              'Bullet 2 is optional.',
            ],
            correctAnswer:
              'Content marks drop automatically because every required bullet must be addressed.',
            explanation:
              'Cover all 3 bullets explicitly.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l7-t4',
            stimulusLine:
              'Candidate writes: "We discussed about sensors, we could not cope up with the timer."',
            questionText: 'Which fix turns this into spotless 0510 English?',
            options: [
              'Remove all punctuation.',
              '"We discussed sensor calibration; although the countdown felt tight, we managed the deadline cleanly."',
              'Keep both "discussed about" and "cope up with" unchanged because both idioms are standard in formal South Asian emails.',
            ],
            correctAnswer:
              '"We discussed sensor calibration; although the countdown felt tight, we managed the deadline cleanly."',
            explanation:
              'Eliminates L1 calques and comma splices simultaneously.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      paper2Studio: {
        mode: 'directed_writing',
        defaultTab: 'timed_studio',
        paperLabel: 'IGCSE 0510 Paper 1 · Concise Informative Email (120–160w)',
        examConditionLabel: '15 Marks (6 Content + 9 Language) · 120–160 Words',
        directedSpec: {
          genre: 'igcse_0510_email',
          audienceLabel: 'Close Friend & Science Partner (Semi-Formal Email)',
          registerLabel: 'Warm, Crisp Semi-Formal Email (120–160w)',
          maxReadingMarks: 6,
          maxWritingMarks: 9,
          minWords: 120,
          maxWords: 160,
          formatChecklist: [
            'Natural email opening ("Hi / Dear ...") and warm closing ("Best wishes / Kind regards")',
            'Stay tightly inside 120–160 words (zero wasted "pink of health" filler)',
            'Cover all 3 bullets: (1) prototype built, (2) candid organizational flaw, (3) tailored reason your friend should join',
            'Zero comma splices or L1 calques ("cope up with", "discussed about")',
          ],
          taskInstruction:
            'Write an informative email (120–160 words) to your friend Omar reviewing the weekend inter-school robotics exchange. Explain what your team built, weigh one genuine flaw honestly, and explain why he should join next month’s cohort.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Robotics Exchange Event Brochure',
              authorVoice: 'Youth STEM Hub',
              text: 'Over two lively days, mixed teams from six schools assembled solar-powered moisture monitors designed for rooftop vegetable gardens. University engineering mentors guided participants through wiring microcontrollers, testing live humidity readings, and pitching prototypes cleanly without jargon. Next month’s spring cohort opens registration this Thursday with twenty free student bursary seats.',
              hiddenFlawHint:
                'Brochure glosses over afternoon hardware shortages and cramped soldering benches.',
            },
            {
              id: 't2',
              label: 'Text 2 · Participant Post-Event Feedback',
              authorVoice: 'Student Attendee Survey',
              text: 'Ninety percent of students praised the hands-on coding mentors and cross-city teamwork, noting they learned more practical troubleshooting in one weekend than in a month of textbook diagrams. However, Saturday afternoon grew chaotic when spare sensor cables ran short and three teams had to share a single multimeter, delaying final calibration by an hour. Organisers have already promised extra test kits before the spring intake.',
              hiddenFlawHint:
                'Even with Saturday’s cable bottleneck, practical debugging skills outweighed minor logistical glitches.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-solar-monitor',
              label: 'Built solar-powered garden moisture monitor with university mentors (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['solar'], ['moisture'], ['garden'], ['sensor'], ['mentor'], ['microcontroller']],
            },
            {
              id: 'a-cable-flaw',
              label: 'Honest flaw: Saturday shortage of spare cables / shared multimeter delays (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['shortage'], ['cable'], ['multimeter'], ['delay'], ['share'], ['chaotic']],
            },
            {
              id: 'a-recommend-bursary',
              label: 'Why join: hands-on troubleshooting, extra kits promised & Thursday bursary deadline (Text 1 & 2)',
              sourceTextId: 't1',
              keywordGroups: [['thursday'], ['bursary'], ['troubleshoot'], ['apply'], ['register'], ['spring']],
            },
          ],
          modelBand5Script:
            'Hi Omar,\n\nI just got back from the inter-school robotics exchange, and you would genuinely love next month’s cohort.\n\nTeaming up with students from neighbouring campuses, we wired a solar-powered moisture monitor for rooftop vegetable beds. Working alongside university mentors taught me more practical debugging in two days than a whole term of textbook diagrams.\n\nTo be completely honest, Saturday afternoon hit one frustrating snag: extra wiring leads ran low, forcing three squads to rotate a lone testing meter and pushing back our final check. However, the organizers have already ordered extra toolkits for spring, and the hands-on collaboration easily outweighed that brief bottleneck.\n\nRegistration closes this Thursday with twenty free bursary spots—given your coding talent, you should apply tonight so we can partner up!\n\nBest wishes,\nSaad',
        },
        redlineChallenge: {
          id: 'redline-ob4-l7',
          title: 'Tighten a Cliché-Ridden 0510 Email to Crisp Band 5 (120–160w)',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 110,
          maxWords: 170,
          stimulusContext:
            'Cut colonial/cliché padding, fix the L1 calque & comma splice, and hit all 3 bullets smoothly inside 120–160 words.',
          flawedBand3Script:
            'Respected Friend Omar, I beg to state that I attended a robotics camp. We discussed about solar garden sensors, we could not cope up with sharing one multimeter on Saturday afternoon. Still it was fun and next month has free seats on Thursday. Thanking you in anticipation, your obedient friend Saad.',
          defects: [
            {
              id: 'd-colonial',
              genomeId: 'EG-OB-08',
              label: 'Wrong archaic greeting & closing ("Respected Friend", "I beg to state", "Thanking you in anticipation")',
              flawedSnippetPattern: 'respected\\s+friend|i\\s+beg\\s+to\\s+state|thanking\\s+you\\s+in\\s+anticipation|your\\s+obedient',
              fixHint: 'Use warm natural email register ("Hi Omar," ... "Best wishes, Saad").',
            },
            {
              id: 'd-calques',
              genomeId: 'EG-OB-08',
              label: 'L1 calques ("discussed about" + "cope up with")',
              flawedSnippetPattern: 'discussed\\s+about|cope\\s+up\\s+with',
              fixHint: 'Replace with natural verb idioms ("built / debugged", "manage").',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("garden sensors, we could not")',
              flawedSnippetPattern: 'sensors,\\s+we\\s+could\\s+not',
              fixHint: 'Separate with a semicolon or contrasting sentence ("However, ...").',
            },
          ],
          upgradedBand5Reference:
            'Hi Omar,\n\nI just returned from our weekend inter-school robotics exchange, and I wanted to recommend next month’s intake to you.\n\nWith guidance from university engineering mentors, my team built and coded a solar-powered moisture monitor for rooftop vegetable gardens; the real-world troubleshooting felt far more rewarding than textbook diagrams.\n\nAdmittedly, Saturday afternoon hit a minor snag when spare sensor cables ran short and three teams had to share one multimeter, slowing our calibration. However, the organizers have already ordered extra test kits for spring, so that delay will not recur.\n\nRegistration closes this Thursday with twenty free bursary seats—apply soon so we can build the next prototype together!\n\nBest wishes,\nSaad',
        },
        recommendedCalibrationIds: ['cal-dw-b', 'cal-dw-astar', 'cal-dw-d'],
        spokenPitchQuestion:
          'In 20 seconds, pitch aloud the 3 concise beats of your 140-word email to Omar.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'IGCSE 0510 120–160w Email',
        examConditionLabel: '15 Marks · Strict 120–160w Efficiency',
        targetMinWords: 120,
        targetMaxWords: 160,
        hardWordCeiling: 165,
        stimulusTitle: 'Weekend Robotics Exchange',
        stimulusText:
          'Teams built solar moisture monitors with mentors; Saturday suffered cable/multimeter shortages; 20 free bursaries close Thursday.',
        taskInstruction:
          'Write a warm 120–160 word email to Omar covering all three points.',
        requiredContentAnchors: ['solar', 'multimeter', 'thursday'],
        modelResponseTitle: 'Band 5 0510 Email Reference',
        modelResponseText:
          'Hi Omar, I just returned from the robotics exchange where we built a solar moisture monitor with university mentors. Although a cable shortage forced teams to share one multimeter on Saturday, extra kits are ordered for spring. Bursary spots close Thursday—apply soon! Best wishes, Saad.',
        spokenDefenseQuestion:
          'Explain aloud how you avoided wasting words in your email opening.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l7-r1',
            questionText:
              'What is the official recommended length for IGCSE 0510 Extended Paper 1 Writing tasks?',
            options: [
              '450–550 words of extended narrative detail matching full Cambridge O-Level 1123 Section B compositions.',
              '60 words in bullet form.',
              'Over 300 words with a long greeting.',
              '120–160 tightly crafted words covering every required bullet cleanly.',
            ],
            correctAnswer:
              '120–160 tightly crafted words covering every required bullet cleanly.',
            explanation:
              'Concision and 100% bullet coverage win IGCSE 0510 Writing.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob4-l7-r2',
            questionText:
              'Why should you never end an informal friend email with "Yours faithfully"?',
            options: [
              '"Yours faithfully" is strictly formal for unnamed officials and clashes with friend-email register.',
              'Closing with "Yours faithfully" is avoided solely because it sounds too terse and needs an extra apology line afterward.',
              'It is too short.',
              'Emails never have closings.',
            ],
            correctAnswer:
              '"Yours faithfully" is strictly formal for unnamed officials and clashes with friend-email register.',
            explanation:
              'Register alignment is explicitly rewarded in W4.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB4-L8: Directed Writing Redline Surgery & Blind Examiner Calibration Capstone
   * ======================================================================== */
  {
    slot: OB4_LESSON_SLOTS[7]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Students who can spot exactly why an anonymized script scored 11/25 vs. 16/25 vs. 23/25 stop repeating those errors in their own exam papers forever. In this OB4 Capstone, you will perform full Band 3 -> Band 5 Redline Surgery AND calibrate your examiner eye within +-2 marks on real benchmark scripts.',
        pakistaniMarkLossTrap:
          'Over-grading wordy, colonial-sounding scripts ("Respected Sir, I beg to state...") as 22/25 simply because they look long and polite, while missing neutral fence-sitting and verbatim lifts.',
        aStarShiftRule:
          'Grade strictly like a Cambridge Principal Examiner: verify Genre Fit -> Counter-Evaluation (R3) -> Own-Words Independence -> Modern Register -> Punctuation Control.',
        urduSummary:
          'ممتحن (Examiner) کی نظر پیدا کریں: صرف لمبائی یا رسمی الفاظ پر زیادہ نمبر نہ دیں بلکہ R3 تنقیدی تجزیہ، Own-Words اور درست رموزِ اوقاف پرکھ کر Band 3 تحریر کو Band 5 میں بدلیں۔',
        timeAllocationRows: [
          {
            section: 'Tab 2 · Band 3 -> Band 5 Redline Surgery',
            marks: '25 Marks',
            timeBudget: '15 min',
            targetPace: 'Excise all 5 embedded defects',
          },
          {
            section: 'Tab 3 · Blind Examiner Calibration (3 Scripts)',
            marks: '+-2 Tolerance',
            timeBudget: '12 min',
            targetPace: 'Match official mark & rationale',
          },
          {
            section: 'Tab 1 · Optional Full Capstone Speech',
            marks: '25 Marks',
            timeBudget: '15 min',
            targetPace: 'Apply calibrated habits live',
          },
        ],
        microCheck: {
          questionText:
            'An anonymized Directed Writing script summarizes Text 1 and Text 2 accurately in own words, yet uses "Respected Sir", "cope up with", two comma splices, and no counter-evaluation. Where does it land out of 25?',
          options: [
            '3/25 Fail because it had two comma splices.',
            'Around 15–16/25 (Grade B / Band 3) — competent comprehension held back by register calques, SPaG slips, and shallow R3 evaluation.',
            '24/25 (Grade A* / Band 5) automatically because the candidate successfully referenced ideas from both opposing stimulus passages.',
          ],
          correctAnswer:
            'Around 15–16/25 (Grade B / Band 3) — competent comprehension held back by register calques, SPaG slips, and shallow R3 evaluation.',
          examinerExplanation:
            'Accurate band calibration separates genuine 23/25 Band 5 control from solid 16/25 Band 3 scripts.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Study all three examiner calibration tiers side by side before opening the Capstone Studio.',
        pairs: [
          {
            id: 'ob4-l8-c1',
            label: 'Grade D (11/25) Diagnostic Signature',
            weakBandLabel: '11/25 — Wrong Format + Lifting + Fence-Sitting',
            weakScript:
              'Dear Sir, I beg to state Text 1 and Text 2 both have nice points about school uniforms. Thanking you in anticipation.',
            targetBandLabel: 'Principal Examiner Diagnosis',
            targetScript:
              'Wrong genre convention, colonial clichés, verbatim copying, and zero evaluative stance cap Reading at 4/10 and Writing at 7/15.',
            examinerAnnotation:
              'Recognize 11/25 blockers instantly.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l8-c2',
            label: 'Grade B (16/25) Diagnostic Signature',
            weakBandLabel: '16/25 — Competent Paraphrase, Weak R3 & Calques',
            weakScript:
              'Respected Principal, students cannot cope up with expensive blazers, however uniforms do help equality.',
            targetBandLabel: 'Principal Examiner Diagnosis',
            targetScript:
              'Shows sound understanding of both texts, yet L1 calques, comma splices, and lack of sharp assumption-testing cap it at 6/10 + 10/15.',
            examinerAnnotation:
              'Mid-band ceiling is broken by pruning calques and sharpening R3.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l8-c3',
            label: 'Grade A* (23/25) Diagnostic Signature',
            weakBandLabel: 'Band 5 Target Benchmark',
            weakScript:
              'Avoids every trap and evaluates hidden cost/equality assumptions cleanly.',
            targetBandLabel: '23/25 — Diplomatic Authority + R3 Depth + Semicolon Craft',
            targetScript:
              'While formal blazers project tidy equality on assembly mornings, mandating single-supplier wool jackets strains modest households; replacing branded blazers with durable cotton waistcoats preserves unity at half the annual cost.',
            examinerAnnotation:
              '9/10 Reading + 14/15 Writing = effortless A*.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Calibrate your examiner eye across four quick grading calls.',
        items: [
          {
            id: 'ob4-l8-t1',
            stimulusLine:
              'Script A (260w): Crisp formal report headings, exposes flawed vendor revenue claim using survey data, 0 lifts, 0 calques, varied punctuation.',
            questionText: 'Which official mark band matches Script A?',
            options: [
              '11/25 (Grade D — Severe Calques)',
              '15/25 (Grade B)',
              '22–24/25 (Grade A* / Band 5)',
            ],
            correctAnswer: '22–24/25 (Grade A* / Band 5)',
            explanation:
              'Hits every top-band descriptor across R1–R3 and W1–W5.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob4-l8-t2',
            stimulusLine:
              'Script B (240w): Speech prompt answered with "Dear Sir" + "Yours obediently" + "both ideas are nice".',
            questionText: 'Which official mark band matches Script B?',
            options: [
              '10–12/25 (Grade D / Band 2)',
              '22/25 (Grade A* — Band 5)',
              '19/25 (Grade A)',
            ],
            correctAnswer: '10–12/25 (Grade D / Band 2)',
            explanation:
              'Genre failure + fence-sitting + colonial register cap marks sharply.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l8-t3',
            stimulusLine:
              'During Redline Surgery, you fix 4 of 5 embedded defects but leave one comma splice untouched.',
            questionText: 'What should you do before final submission?',
            options: [
              'Delete the whole paragraph.',
              'Scan every transition word ("however", "therefore", "then") and replace bare commas joining full clauses with semicolons or full stops.',
              'Submit the draft without editing because resolving four out of five flaws already guarantees Band 5 accuracy across W5.',
            ],
            correctAnswer:
              'Scan every transition word ("however", "therefore", "then") and replace bare commas joining full clauses with semicolons or full stops.',
            explanation:
              'Excising all 5 defects unlocks Band 5 (22+/25).',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob4-l8-t4',
            stimulusLine:
              'Blind Calibration pass tolerance.',
            questionText: 'Within how many marks of the Principal Examiner’s official mark must your score land to pass calibration?',
            options: [
              'Landing anywhere within +-10 marks of the official total regardless of which rationale you choose.',
              'Only the grade letter matters.',
              'Within +-2 marks AND selecting the exact primary examiner rationale.',
            ],
            correctAnswer:
              'Within +-2 marks AND selecting the exact primary examiner rationale.',
            explanation:
              '+-2 marks trains genuine examiner-grade self-editing.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
      paper2Studio: {
        mode: 'redline_and_calibration',
        defaultTab: 'redline_surgery',
        paperLabel: 'Paper 2 Section A · OB4 Redline Surgery & Blind Examiner Capstone',
        examConditionLabel: 'Band 3 (13/25) -> Band 5 (23/25) + +-2 Mark Calibration',
        directedSpec: {
          genre: 'speech',
          audienceLabel: 'Parent-Teacher Council & Senior Students',
          registerLabel: 'Measured Persuasive Civic Speech',
          maxReadingMarks: 10,
          maxWritingMarks: 15,
          minWords: 250,
          maxWords: 350,
          formatChecklist: [
            'Spoken audience address (no letter salutation or sign-off)',
            'Challenge single-supplier uniform cost assumptions (R3)',
            'Zero colonial calques, zero 5-word stimulus lifts, zero comma splices',
            'Propose a practical seasonal uniform compromise',
          ],
          taskInstruction:
            'Deliver a council speech (250–350 words) evaluating whether schools should replace expensive single-supplier wool blazers with affordable climate-adapted uniforms.',
          stimulusTexts: [
            {
              id: 't1',
              label: 'Text 1 · Heritage Uniform Committee Note',
              authorVoice: 'Alumni Discipline Board',
              text: 'Traditional school blazers and monogrammed ties foster immediate visual equality across diverse income brackets, removing competitive designer-fashion pressure from classrooms. Standardized formal dress also cultivates tidy workplace habits and makes students instantly identifiable during field excursions.',
              hiddenFlawHint:
                'Claims equality while ignoring that expensive single-vendor wool blazers themselves become a severe financial burden.',
            },
            {
              id: 't2',
              label: 'Text 2 · Family Budget & Heat-Safety Survey',
              authorVoice: 'Parents’ Cooperative',
              text: 'Mandatory heavy wool blazers sold exclusively through one licensed retailer cost nearly twelve thousand rupees per set—forcing families with three children to absorb steep annual debt. Worse still, requiring thick synthetics and neckties during forty-degree October mornings causes heat exhaustion without contributing a single point to academic discipline. Switching to breathable open-market cotton shirts and optional winter jumpers retains full visual unity at half the price.',
              hiddenFlawHint:
                'Simple colour standards prevent designer competition while slashing costs.',
            },
          ],
          synthesisAnchors: [
            {
              id: 'a-equality-id',
              label: 'Visual equality, curbing fashion competition & trip safety (Text 1)',
              sourceTextId: 't1',
              keywordGroups: [['equality'], ['fashion'], ['identifi'], ['excursion'], ['unity']],
            },
            {
              id: 'a-cost-monopoly',
              label: 'Single-supplier wool blazer monopoly burdening multi-child households (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['monopoly'], ['supplier'], ['twelve thousand'], ['cost'], ['debt'], ['afford']],
            },
            {
              id: 'a-heat-comfort',
              label: 'Heavy wool/ties causing heat exhaustion in 40°C autumn weather (Text 2)',
              sourceTextId: 't2',
              keywordGroups: [['heat'], ['forty'], ['exhaust'], ['sweat'], ['breathable'], ['cotton']],
            },
            {
              id: 'a-cotton-compromise',
              label: 'Open-market breathable cotton uniform + optional winter knitwear compromise',
              sourceTextId: 't2',
              keywordGroups: [['cotton'], ['open-market'], ['jumper'], ['optional'], ['half']],
            },
          ],
          modelBand5Script:
            'Good afternoon, parents, governors, and fellow students. Every parent here values classroom equality—yet ask yourselves whether an overpriced wool blazer sold by a single licensed shop truly creates equality, or quietly deepens household debt.\n\nAdvocates of our heritage uniform make one genuinely persuasive point: shared dress codes shield pupils from competitive designer labels and keep groups easily identifiable on museum excursions. However, defending equality while mandating twelve-thousand-rupee single-supplier jackets exposes a glaring contradiction. For families educating three children at once, monopoly pricing turns unity into financial stress.\n\nEqually troubling is our regional climate reality. Forcing students into heavy synthetic jackets and knotted ties under scorching autumn temperatures drains physical energy without adding an ounce of scholarly discipline. Comfortable, alert learners focus far better than overheated ones.\n\nWe do not need to abolish uniforms to fix these flaws. Keeping a clean, recognizable school colour code—sourced openly from any local tailor in breathable cotton shirts, paired with optional winter jumpers—preserves every benefit of visual equality and trip safety while slashing family expenses in half. Let us choose practical dignity over costly habit. Thank you for listening.',
        },
        redlineChallenge: {
          id: 'redline-ob4-l8',
          title: 'Capstone Redline: Upgrade a 13/25 Band 3 Script to 23/25 A*',
          category: 'directed_writing',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 260,
          stimulusContext:
            'Excise all 5 embedded defects: colonial letter salutation in a speech, verbatim stimulus lift, "cope up with" L1 calque, comma splice, and neutral fence-sitting + wrong sign-off.',
          flawedBand3Script:
            'Respected Sir, I beg to state my speech on school uniforms. Traditional school blazers and monogrammed ties foster immediate visual equality across diverse income brackets, however parents cannot cope up with twelve-thousand-rupee monopoly prices in forty-degree October heat. In my opinion both sides have good points and bad points so everybody should think nicely. Thanking you in anticipation, your obedient student.',
          defects: [
            {
              id: 'd-salutation',
              genomeId: 'EG-OB-08',
              label: 'Colonial letter opener inside a speech ("Respected Sir, I beg to state")',
              flawedSnippetPattern: 'respected\\s+sir|i\\s+beg\\s+to\\s+state',
              fixHint: 'Replace with direct spoken audience address ("Good afternoon, parents, governors, and fellow students.").',
            },
            {
              id: 'd-lift',
              genomeId: 'EG-OB-01',
              label: 'Verbatim 10-word lift from Text 1 ("blazers and monogrammed ties foster immediate visual equality")',
              flawedSnippetPattern: 'monogrammed\\s+ties\\s+foster\\s+immediate\\s+visual',
              fixHint: 'Paraphrase the equality benefit in fresh spoken syntax.',
            },
            {
              id: 'd-splice-calque',
              genomeId: 'EG-OB-07',
              label: 'Comma splice before "however" + "cope up with" calque',
              flawedSnippetPattern: ',\\s*however\\b|cope\\s+up\\s+with',
              fixHint: 'Use a semicolon before "however," and replace "cope up with" with "afford" or "manage".',
            },
            {
              id: 'd-fence',
              genomeId: 'EG-OB-05',
              label: 'Neutral fence-sitting ("both sides have good points and bad points")',
              flawedSnippetPattern: 'good\\s+points\\s+and\\s+bad\\s+points',
              fixHint: 'End with a decisive recommendation for open-market breathable cotton uniforms.',
            },
            {
              id: 'd-closing',
              genomeId: 'EG-OB-08',
              label: 'Archaic letter sign-off ("Thanking you in anticipation, your obedient student")',
              flawedSnippetPattern: 'thanking\\s+you\\s+in\\s+anticipation|your\\s+obedient',
              fixHint: 'Close with crisp spoken rhetoric ("Thank you for listening.").',
            },
          ],
          upgradedBand5Reference:
            'Good afternoon, governors, parents, and fellow students. Shared school dress certainly discourages flashy label competition and keeps pupils visible on excursions; however, forcing multi-child families to pay steep single-supplier prices for heavy wool jackets contradicts the very equality uniforms promise.\n\nWorse still, thick blazers and neckties trigger needless discomfort during scorching forty-degree autumn mornings without improving classroom focus. Rather than abandoning uniforms altogether, I urge the council to approve an open-market colour standard in breathable cotton shirts paired with optional winter jumpers—preserving school unity while halving household costs. Thank you for listening.',
        },
        recommendedCalibrationIds: ['cal-dw-d', 'cal-dw-b', 'cal-dw-astar'],
        spokenPitchQuestion:
          'In 25 seconds, explain aloud which two defects separated the 16/25 Grade B script from the 23/25 Grade A* report in Tab 3.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'OB4 Directed Writing Capstone',
        examConditionLabel: '25 Marks · Redline & Calibration Capstone',
        targetMinWords: 125,
        targetMaxWords: 350,
        hardWordCeiling: null,
        stimulusTitle: 'Climate-Adapted Uniform Proposal',
        stimulusText:
          'Heritage blazers create visual unity; parents cite steep monopoly costs and 40°C autumn heat exhaustion.',
        taskInstruction:
          'Deliver a crisp persuasive speech proposing open-market breathable cotton uniforms.',
        requiredContentAnchors: ['unity', 'cotton', 'however'],
        modelResponseTitle: 'Band 5 Capstone Reference',
        modelResponseText:
          'Good afternoon, parents and governors. Although uniforms foster tidy visual unity, single-vendor wool blazers strain budgets and worsen autumn heat exhaustion; shifting to open-market breathable cotton shirts preserves equality at half the cost. Thank you for listening.',
        spokenDefenseQuestion:
          'Explain aloud how calibrating on blind scripts sharpens your own editing.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob4-l8-r1',
            questionText:
              'Why did the 16/25 Grade B formal letter in Blind Calibration miss Band 5 (22+/25)?',
            options: [
              'Adopting an authoritative formal register automatically prevented the candidate from engaging personally with student readers.',
              'It mentioned shopkeepers.',
              'Colonial/L1 calques ("Respected Sir", "cope up with"), a comma splice, and shallow R3 counter-evaluation.',
              'It used paragraph breaks.',
            ],
            correctAnswer:
              'Colonial/L1 calques ("Respected Sir", "cope up with"), a comma splice, and shallow R3 counter-evaluation.',
            explanation:
              'Every Band 5 pillar must hold simultaneously for 22+/25.',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob4-l8-r2',
            questionText:
              'What is the fastest 3-minute proofreading sweep after finishing Paper 2 Section A?',
            options: [
              'Count every adjective and double them.',
              'Close with "Thanking you in anticipation" and double your total count of long descriptive adjectives before submitting.',
              'Rewrite Paragraph 1 from scratch.',
              'Check Genre Opening/Closing -> Check R3 Counter-Evaluation -> Hunt Comma Splices & Calques.',
            ],
            correctAnswer:
              'Check Genre Opening/Closing -> Check R3 Counter-Evaluation -> Hunt Comma Splices & Calques.',
            explanation:
              'Targeted editing recovers 3–5 marks in the final 3 minutes.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
    },
  },
];
