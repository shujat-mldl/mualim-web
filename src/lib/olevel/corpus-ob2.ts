import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB2 Receptive Comprehension & Implicit Attitude Corpus —
 * 7 deep, exam-authentic 5-Stage lessons (`ob2-l1`..`ob2-l7`) with
 * original 520–680 word numbered [¶1]–[¶6] passages, Own-Words Paraphrase Locks,
 * 1-mark-per-point sub-questions, and 5-mark Q3(b) Implicit Attitude rubrics.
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

export const OB2_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob2-l1',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 1,
    title: 'Text A 900-Word Narrative Scanning & Literal Precision (R1)',
    summary:
      'Locate exact 1- and 2-mark textual details under 90-second pacing without adding outside assumptions.',
    deliveryWave: 2,
    estimatedTotalMin: 30,
    targetAos: ['R1_explicit'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-09'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l2',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 2,
    title: 'Own-Words Paraphrase Surgery Under Mark-Scheme Locks',
    summary:
      'Rebuild multi-word abstract phrases cleanly with zero 4-word stimulus copying.',
    deliveryWave: 2,
    estimatedTotalMin: 32,
    targetAos: ['R1_explicit', 'R2_implicit_attitude'],
    errorGenomeFocus: ['EG-OB-01'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l3',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 3,
    title: 'Reading Between the Lines: Character Tension & Unspoken Motive (R2)',
    summary:
      'Decode subtle narrative gestures, silences, and ironic understatement for 3-mark inference items.',
    deliveryWave: 2,
    estimatedTotalMin: 32,
    targetAos: ['R2_implicit_attitude'],
    errorGenomeFocus: ['EG-OB-09'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l4',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 4,
    title: 'Q3(b) Text B Implicit Attitude & Writer Stance (5 Marks)',
    summary:
      'Structure evidence-backed 5-mark attitude responses showing whether the writer is sceptical, admiring, or ambivalent.',
    deliveryWave: 2,
    estimatedTotalMin: 30,
    targetAos: ['R2_implicit_attitude', 'R3_analyze_evaluate'],
    errorGenomeFocus: ['EG-OB-05', 'EG-OB-09'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l5',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 5,
    title: 'IGCSE 0510 Note-Making, Multiple Matching & Distractor Traps',
    summary:
      'Avoid partial-match distractors in 0510 Paper 1 reading exercises under rapid exam timing.',
    deliveryWave: 2,
    estimatedTotalMin: 28,
    targetAos: ['R1_explicit', 'R5_summary_selection'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-09'],
    trackRelevance: ['igcse_0510', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l6',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 6,
    title: 'Contextual Vocabulary Deductions Without a Dictionary',
    summary:
      'Infer unfamiliar word meanings from contrast markers, morphology, and narrative tone.',
    deliveryWave: 2,
    estimatedTotalMin: 26,
    targetAos: ['R1_explicit', 'R4_writers_effects'],
    errorGenomeFocus: ['EG-OB-01'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'authored',
  },
  {
    id: 'ob2-l7',
    moduleId: 'ob2',
    moduleCode: 'OB2',
    orderIndex: 7,
    title: 'Full Section A 16-Mark Timed Comprehension Sprint',
    summary:
      'Complete an exam-length Text A comprehension drill with point-by-point self-audit.',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetAos: ['R1_explicit', 'R2_implicit_attitude'],
    errorGenomeFocus: ['EG-OB-01', 'EG-OB-09'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM, BRIDGE_PARAPHRASE],
    contentStatus: 'authored',
  },
];

export const OB2_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB2-L1: Text A Narrative Scanning & Literal Detail Precision (R1)
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 and IGCSE 0500 Paper 1 always begin with explicit R1 retrieval items worth 1 to 3 marks. Examiners expect surgical precision anchored strictly to the named paragraph — adding unstated guesses or pulling facts from the wrong paragraph wastes marks and time.',
        pakistaniMarkLossTrap:
          'Writing half a page of narrative retelling for a 2-mark explicit question, or repeating the same obstacle twice in slightly altered phrasing (scoring 1/2 instead of 2/2).',
        aStarShiftRule:
          'Lock onto the specified paragraph number first, match each mark to one distinct concrete fact, and verify zero spillover from adjacent paragraphs.',
        urduSummary:
          'Text A کے ابتدائی سوالات میں صرف بتائے گئے پیراگراف سے عین مطابق اور الگ الگ نکات لکھیں؛ ایک ہی بات کو دو بار گھما کر لکھنے سے صرف ایک نمبر ملتا ہے۔',
        timeAllocationRows: [
          {
            section: 'Paragraph-Targeted 1m / 2m R1 Items',
            marks: '6–8 / 16',
            timeBudget: '10 min',
            targetPace: '~75–90s per sub-question',
          },
          {
            section: 'Own-Words R1/R2 Paraphrase Items',
            marks: '4–5 / 16',
            timeBudget: '10 min',
            targetPace: 'Translate key root ideas cleanly',
          },
          {
            section: 'Implicit Inference & Tension Items',
            marks: '3–4 / 16',
            timeBudget: '8 min',
            targetPace: 'Separate distinct textual clues',
          },
        ],
        microCheck: {
          questionText:
            'A 2-mark explicit question says: "From Paragraph 2, give two reasons the convoy paused before the suspension bridge." What guarantees 2/2?',
          options: [
            'Writing two separate, clearly distinct details located inside Paragraph 2 alone.',
            'Writing one dramatic sentence rephrasing the same mechanical problem twice.',
            'Listing one detail from Paragraph 2 and a helpful background detail from Paragraph 1.',
          ],
          correctAnswer:
            'Writing two separate, clearly distinct details located inside Paragraph 2 alone.',
          examinerExplanation:
            'Mark schemes restrict paragraph-scoped items strictly to that paragraph and credit one mark per distinct point.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare verbose Grade C/D retelling against razor-sharp Band 5 R1 retrieval.',
        pairs: [
          {
            id: 'ob2-l1-c1',
            label: 'Paragraph Boundary Discipline (2 Marks)',
            weakBandLabel: 'Band 2 (1/2) — Wrong Paragraph Spillover',
            weakScript:
              'They halted because winter storms had started in November and because the wooden planks were missing bolts.',
            targetBandLabel: 'Band 5 (2/2) — Strict Paragraph 2 Scope',
            targetScript:
              'First, meltwater had frozen into an uneven sheet across the timber deck; second, a snapped steel stay cable hung loose near the eastern pylon.',
            examinerAnnotation:
              'Both facts come strictly from Paragraph 2 and represent two separate physical hazards.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l1-c2',
            label: 'Eliminating Synonym Point Bundling (2 Marks)',
            weakBandLabel: 'Band 2 (1/2) — Same Idea Repeated',
            weakScript:
              'The driver felt tired and exhausted because he had been awake for too long without sleeping.',
            targetBandLabel: 'Band 5 (2/2) — Two Distinct Causes',
            targetScript:
              'First, the thin mountain air left him light-headed; second, glare from fresh snow strained his eyes.',
            examinerAnnotation:
              'Separating altitude fatigue from snow glare unlocks both marks cleanly.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l1-c3',
            label: 'Own-Words Guard on Explicit Detail (2 Marks)',
            weakBandLabel: 'Band 1 (0/2) — Verbatim Copy',
            weakScript:
              'The radio battery drained rapidly in the sub-zero gust sweeping down the ravine.',
            targetBandLabel: 'Band 5 (2/2) — Clean Own-Words Rebuilding',
            targetScript:
              'Freezing mountain wind caused their communication handset to lose charge almost immediately.',
            examinerAnnotation:
              'Zero 4-word lift while preserving exact factual accuracy.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Audit four candidate answers against Paper 1 R1 mark-scheme rules.',
        items: [
          {
            id: 'ob2-l1-t1',
            stimulusLine:
              'Q1(a) [2 marks]: "From Paragraph 1, state two items the convoy carried besides flour."',
            questionText:
              'Which answer earns full 2/2 marks without wasting exam time?',
            options: [
              'They carried flour, which was needed urgently by families in the upper valley.',
              'They were carrying kerosene drums for clinic heaters and sealed crates of paediatric antibiotics.',
              'The convoy was very brave and carried lots of essential winter help up the valley.',
            ],
            correctAnswer:
              'They were carrying kerosene drums for clinic heaters and sealed crates of paediatric antibiotics.',
            explanation:
              'Two concrete items other than flour are named cleanly.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l1-t2',
            stimulusLine:
              'Q1(b) [1 mark]: "Using your own words, explain why Tariq refused to let the youngest porter cross first."',
            questionText: 'Which response avoids the Own-Words Lock penalty?',
            options: [
              'Tariq did not let the youngest porter cross first on the bridge.',
              'He refused because the youngest porter lacked sufficient alpine experience on black ice.',
              'He thought the lad was too inexperienced to handle treacherous frozen planks safely.',
            ],
            correctAnswer:
              'He thought the lad was too inexperienced to handle treacherous frozen planks safely.',
            explanation:
              'Replaces "lacked sufficient alpine experience" and "black ice" cleanly.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l1-t3',
            stimulusLine:
              'Paragraph 4 mentions two warnings from the outpost mechanic: low brake fluid and cracked rear tyres.',
            questionText:
              'A student writes: "The brakes were weak and might not stop the lorry properly." What does the examiner award?',
            options: [
              '1/2 because both clauses repeat the single brake point while omitting the damaged tyres.',
              '0/2 because tyres were not mentioned first.',
              '2/2 because both clauses highlight urgent brake failure and prove clear comprehension of mountain transport hazards.',
            ],
            correctAnswer:
              '1/2 because both clauses repeat the single brake point while omitting the damaged tyres.',
            explanation:
              'Elaborating one point twice never generates a second mark.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l1-t4',
            stimulusLine:
              'Question asks strictly for "one detail from Paragraph 5".',
            questionText:
              'A student lists one fact from Paragraph 3 and one fact from Paragraph 5. What risk does this create?',
            options: [
              'Paragraph numbers in Paper 1 questions are optional hints.',
              'If the examiner reads the Paragraph 3 answer first as the sole requested detail, the 1 mark is lost.',
              'Examiners routinely award bonus comprehension credit when candidates pull extra supporting details from earlier narrative paragraphs.',
            ],
            correctAnswer:
              'If the examiner reads the Paragraph 3 answer first as the sole requested detail, the 1 mark is lost.',
            explanation:
              'Examiners apply the "list principle" and penalize wrong-paragraph padding.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section A · Text A Narrative (1123 / 0500 / Board)',
        examConditionLabel: '12 Marks · Paragraph-Scoped R1 Precision + Own-Words Lock',
        passageTitle: 'The Last Crossing Before Shandur Closes',
        passageIntro:
          'In this extract, Tariq leads a three-truck relief convoy across a high Karakoram pass before early December blizzards cut off an upper clinic.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Before dawn broke over the upper Chitral valley, Tariq walked twice around the lead Bedford truck, tapping each wheel rim with an iron bar to hear whether frost had welded the drums shut. Inside the tarpaulin bed sat forty sacks of wheat flour, six blue drums of heating kerosene for the valley clinic, and two insulated metal boxes of winter vaccines packed in dry straw. The radio operator at Mastuj had warned at midnight that barometric pressure was tumbling fast, yet turning back meant leaving three hundred households without clinic fuel until April.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'By ten o’clock the dirt track narrowed to a single shelf carved into slate cliffs where no snowplough could reverse. Two miles short of the gorge, Tariq raised his gloved palm to halt the column. Overnight meltwater from a cracked irrigation channel had frozen into a ribbed glacier across the timber suspension deck, leaving the planks tilted sideways toward the drop. Worse still, a frayed steel stay cable dangled slack beside the eastern masonry pylon, humming softly whenever a gust tore down the ravine.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Young Bilal, newly hired from the lowland depot in Nowshera, vaulted from the second cab clutching a coil of nylon rope and offered to sprint across and test the far anchorage. Tariq caught him gently by the coat sleeve and shook his head. Bilal had never marched on glazed mountain timber in thin air, and a careless slip near the missing handrail would send him straight into the grey torrent forty metres below. Instead, Tariq ordered both junior drivers to stay behind the boulders while he and veteran mechanic Rasheed inspected the bolts.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'For twenty silent minutes the two older men chipped narrow wheel grooves across the ice ridge with pickaxes and scattered coarse river gravel drawn from burlap sacks under the chassis. Rasheed checked the lead axle twice, noticing with quiet alarm that the hydraulic brake line was weeping fluid beside the left hub and that jagged shale had split the outer sidewall of the rear tyre. Neither defect was fatal on level ground, yet together they turned any hurried descent into a reckless gamble.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'When Tariq finally climbed back into the driver’s seat, the cold had drained his handheld radio completely dead, leaving him reliant solely on hand signals from Rasheed standing at the far abutment. The engine coughed blue smoke before settling into a steady low-gear growl. Inch by inch the front tyres bit into the gravelled ruts, the bridge timbers groaning like an old hull as the chassis eased across the midpoint without sliding an inch toward the broken rail.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'On the far shelf, clinic orderly Farida waited beside a steaming brass kettle and a lantern hung from a poplar branch. She did not clap or cheer when the wheels touched solid shale; she simply handed Tariq a tin mug of salted tea and pointed uphill, where the first thick flakes of the December whiteout were already erasing the ridge behind them. Two hours later the pass disappeared entirely beneath waist-deep drift, but inside the stone dispensary the kerosene stoves burned steadily through the night.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l1-q1',
            code: 'Q1(a)',
            targetParagraphs: [1],
            maxMarks: 2,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '2 marks · Explicit R1 (¶1)',
            questionText:
              'From Paragraph 1, state two supplies the convoy carried besides wheat flour.',
            pointAnchors: [
              {
                id: 'p-kerosene',
                label: 'Heating kerosene / fuel drums for the clinic',
                keywordGroups: [['kerosene'], ['heating', 'fuel'], ['clinic', 'fuel']],
              },
              {
                id: 'p-vaccines',
                label: 'Winter vaccines packed in insulated boxes',
                keywordGroups: [['vaccine'], ['medicine'], ['insulated', 'box']],
              },
            ],
            modelAnswer:
              'The convoy carried drums of heating kerosene for the valley clinic and insulated boxes containing winter vaccines.',
            examinerNote:
              '1 mark for kerosene/clinic fuel + 1 mark for winter vaccines (wheat flour is excluded by the question).',
          },
          {
            id: 'ob2-l1-q2',
            code: 'Q1(b)',
            targetParagraphs: [2],
            maxMarks: 2,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '2 marks · Explicit R1 (¶2)',
            questionText:
              'From Paragraph 2, give two physical hazards on the suspension bridge that forced Tariq to halt the column.',
            pointAnchors: [
              {
                id: 'p-ice',
                label: 'Frozen meltwater / ice sheet tilting the wooden planks',
                keywordGroups: [['frozen'], ['ice'], ['glacier'], ['tilted', 'plank']],
              },
              {
                id: 'p-cable',
                label: 'Frayed / loose steel stay cable near the eastern pylon',
                keywordGroups: [['cable'], ['wire', 'loose'], ['pylon', 'slack']],
              },
            ],
            modelAnswer:
              'First, frozen water had coated and tilted the bridge planks into an icy ridge; second, a damaged steel support cable hung slack beside the eastern pylon.',
            examinerNote:
              'Award 1 mark per distinct hazard strictly from ¶2.',
          },
          {
            id: 'ob2-l1-q3',
            code: 'Q1(c)',
            targetParagraphs: [3],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Required (¶3)',
            questionText:
              'Using your own words, give two reasons Tariq stopped Bilal from testing the far end of the bridge.',
            pointAnchors: [
              {
                id: 'p-inexperienced',
                label: 'Bilal was unfamiliar with icy high-altitude crossings / lowland newcomer',
                keywordGroups: [
                  ['inexperienc'],
                  ['unfamiliar'],
                  ['new'],
                  ['never', 'walk'],
                  ['lowland'],
                  ['lack', 'skill'],
                  ['used', 'mountain'],
                ],
              },
              {
                id: 'p-fall-risk',
                label: 'A slip beside the absent railing risked falling into the deep river below',
                keywordGroups: [
                  ['fall', 'river'],
                  ['drop', 'water'],
                  ['plunge'],
                  ['rail', 'danger'],
                  ['slip', 'gorge'],
                  ['fall', 'below'],
                  ['tumble'],
                ],
              },
            ],
            modelAnswer:
              'First, Bilal was an inexperienced newcomer unaccustomed to slippery high-altitude walkways; second, losing his footing near the gap in the barrier could make him plunge into the fast river far below.',
            examinerNote:
              'Must paraphrase "never marched on glazed mountain timber" and "missing handrail / grey torrent" without 4+ consecutive content-word lifts.',
          },
          {
            id: 'ob2-l1-q4',
            code: 'Q1(d)',
            targetParagraphs: [4],
            maxMarks: 2,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '2 marks · 1 Mark Per Defect (¶4)',
            questionText:
              'From Paragraph 4, identify the two mechanical defects Rasheed discovered on the lead truck.',
            pointAnchors: [
              {
                id: 'p-brake',
                label: 'Leaking hydraulic brake fluid line',
                keywordGroups: [['brake'], ['hydraulic', 'fluid'], ['weeping', 'fluid']],
              },
              {
                id: 'p-tyre',
                label: 'Split / damaged sidewall on the rear tyre',
                keywordGroups: [['tyre'], ['tire'], ['sidewall']],
              },
            ],
            modelAnswer:
              'Rasheed found a leaking hydraulic brake line by the left wheel hub and a split sidewall on the rear tyre.',
            examinerNote:
              'Writing two sentences only about brakes scores 1/2 (EG-OB-09). Both defects are needed.',
          },
          {
            id: 'ob2-l1-q5',
            code: 'Q1(e)',
            targetParagraphs: [5, 6],
            maxMarks: 4,
            questionType: 'implicit_r2',
            requiresOwnWords: true,
            commandBadge: '4 marks · Own Words & Implicit Detail (¶5–¶6)',
            questionText:
              'Using your own words, explain (i) how Tariq managed to steer across without radio contact (¶5) and (ii) what Farida’s quiet gesture in Paragraph 6 reveals about the urgency of the storm.',
            pointAnchors: [
              {
                id: 'p-hand-signals',
                label: 'Followed visual gestures from Rasheed on the opposite side',
                keywordGroups: [
                  ['gesture'],
                  ['signal'],
                  ['motion'],
                  ['rasheed', 'guide'],
                  ['waving'],
                ],
              },
              {
                id: 'p-low-gear-gravel',
                label: 'Drove very slowly / cautiously over the gravelled ice grooves',
                keywordGroups: [
                  ['slow'],
                  ['cautious'],
                  ['careful'],
                  ['gravel'],
                  ['low gear'],
                  ['gradual'],
                ],
              },
              {
                id: 'p-no-celebration',
                label: 'Skipped celebration because danger was not yet over / practical relief',
                keywordGroups: [
                  ['celebrat'],
                  ['practical'],
                  ['calm'],
                  ['calmly'],
                  ['serious'],
                  ['quiet', 'relief'],
                  ['no time'],
                ],
              },
              {
                id: 'p-blizzard-closing',
                label: 'Blizzard / heavy snow was already sealing off the pass behind them',
                keywordGroups: [
                  ['snow', 'clos'],
                  ['storm', 'seal'],
                  ['blizzard'],
                  ['snow', 'block'],
                  ['pass', 'shut'],
                  ['snow', 'cover'],
                  ['snow', 'eras'],
                  ['barely', 'time'],
                ],
              },
            ],
            modelAnswer:
              'With his handset dead, Tariq relied on hand gestures from Rasheed across the gorge while driving very slowly in low gear over the gravelled grooves. Farida skipped noisy celebration and calmly pointed toward the advancing snowstorm, showing how narrowly the convoy beat the blizzard that soon sealed the pass.',
            examinerNote:
              'Credits 2 marks for ¶5 steering method + 2 marks for ¶6 implied urgency.',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why Q1(d) requires naming both the brake leak and the split tyre instead of explaining the brake hazard twice.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Paragraph-Scoped Retrieval & Own-Words Precision',
        examConditionLabel: '12 Marks · Paper 1 Section A',
        targetMinWords: 55,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from The Last Crossing Before Shandur Closes',
        stimulusText:
          'Bilal had never marched on glazed mountain timber in thin air, and a careless slip near the missing handrail would send him straight into the grey torrent forty metres below.',
        taskInstruction:
          'Using your own words, give two distinct reasons Tariq kept Bilal off the bridge.',
        requiredContentAnchors: ['inexperienced', 'river', 'slip', 'rail'],
        modelResponseTitle: 'A* Own-Words Reference',
        modelResponseText:
          'First, Bilal was an inexperienced lowland recruit unused to walking on icy high-altitude planks; second, losing his balance beside the gap in the side barrier risked plunging him into the rushing river far below.',
        spokenDefenseQuestion:
          'Explain aloud how you verified that neither point lifted 4 consecutive words from the passage.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l1-r1',
            questionText:
              'A 2-mark question specifies "From Paragraph 4, identify two mechanical defects." What earns 2/2?',
            options: [
              'Quoting the entire Paragraph 4 verbatim.',
              'Naming two separate defects stated in Paragraph 4 (leaking brake line and split rear tyre).',
              'Explaining the leaking brake line across two long sentences.',
              'Combining one mechanical defect from Paragraph 4 alongside the frozen bridge obstacle introduced earlier in Paragraph 2.',
            ],
            correctAnswer:
              'Naming two separate defects stated in Paragraph 4 (leaking brake line and split rear tyre).',
            explanation:
              'One mark per distinct detail strictly inside the named paragraph.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l1-r2',
            questionText:
              'On an "Using your own words" 2-mark question, what triggers an automatic mark deduction?',
            options: [
              'Writing fewer than 35 words.',
              'Using clear everyday synonyms instead of ornate academic vocabulary inside tight one-mark explicit responses.',
              'Lifting 4 or more consecutive content words directly from the target paragraph.',
              'Splitting your two points cleanly with "First... Second...".',
            ],
            correctAnswer:
              'Lifting 4 or more consecutive content words directly from the target paragraph.',
            explanation:
              'Verbatim content-word lifting breaches the Cambridge/IGCSE Own-Words Lock (EG-OB-01).',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L2: Own-Words Paraphrase Surgery Under Mark-Scheme Locks
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Whenever Cambridge 1123 or IGCSE 0500 prints "Using your own words", examiners underline 2 or 3 target words inside the passage and refuse credit unless EVERY underlined idea is rebuilt in fresh vocabulary and sentence structure.',
        pakistaniMarkLossTrap:
          'Swapping only one adjective ("fast" -> "quick") while leaving the rest of the phrase copied verbatim, or translating an idiom literally instead of unpacking its real contextual meaning.',
        aStarShiftRule:
          'Apply the 2-Step Paraphrase Lock: (1) unpack abstract nouns and idioms into plain concrete actions, then (2) change clause order so no 4-word passage chain survives.',
        urduSummary:
          'Own-words سوالات میں صرف ایک لفظ بدلنے سے نمبر نہیں ملتے؛ اصل محاورے یا مشکل لفظ کے مفہوم کو سادہ اور نئے جملے کی ساخت میں بیان کریں۔',
        timeAllocationRows: [
          {
            section: 'Locate & Underline 2 Key Target Words',
            marks: 'Prep',
            timeBudget: '20 sec',
            targetPace: 'Spot idiom or abstract noun',
          },
          {
            section: 'Draft Fresh Syntax Replacement',
            marks: '2–3 Marks',
            timeBudget: '90 sec',
            targetPace: 'Verify zero 4-word overlap',
          },
          {
            section: 'Quick Lift Audit',
            marks: 'Check',
            timeBudget: '15 sec',
            targetPace: 'Ensure meaning stays exact',
          },
        ],
        microCheck: {
          questionText:
            'Passage: "Commercial developers eyed the courtyard with thinly disguised impatience." Which own-words paraphrase earns full credit?',
          options: [
            'Commercial developers looked at the courtyard with thinly hidden impatience.',
            'Property builders were openly eager to take over the site as quickly as possible.',
            'Developers did not like old buildings in the city.',
          ],
          correctAnswer:
            'Property builders were openly eager to take over the site as quickly as possible.',
          examinerExplanation:
            'Replaces both "thinly disguised" (openly/barely hidden) and "impatience" (eagerness to act quickly) without copying passage words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Notice how partial word-swapping fails the Own-Words Lock while clean syntactic rebuilding scores 100%.',
        pairs: [
          {
            id: 'ob2-l2-c1',
            label: 'Unpacking Idiomatic Expressions',
            weakBandLabel: 'Band 1 (0/2) — Literal Parroting',
            weakScript:
              'He felt his family craft was hanging by a thread in the modern bazaar.',
            targetBandLabel: 'Band 5 (2/2) — Meaning Rebuilt Cleanly',
            targetScript:
              'He feared his ancestral trade was on the brink of vanishing altogether.',
            examinerAnnotation:
              'Translates the metaphor "hanging by a thread" into plain exact meaning ("on the brink of vanishing").',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-c2',
            label: 'Replacing Abstract Nouns With Concrete Verbs',
            weakBandLabel: 'Band 2 (1/2) — Lifted Core Phrase',
            weakScript:
              'Customers showed quiet reverence for his painstaking patience.',
            targetBandLabel: 'Band 5 (2/2) — Fresh Structure & Meaning',
            targetScript:
              'Visitors respected how carefully and unhurriedly he shaped every panel.',
            examinerAnnotation:
              'Converts "reverence" -> "respected" and "painstaking patience" -> "carefully and unhurriedly".',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-c3',
            label: 'Preserving Precision Without Over-Simplifying',
            weakBandLabel: 'Band 2 (1/2) — Too Vague',
            weakScript:
              'The workshop looked very bad and old.',
            targetBandLabel: 'Band 5 (2/2) — Specific Paraphrase',
            targetScript:
              'Damp stains peeled across the plaster walls while broken roof tiles let rainwater seep onto the timber.',
            examinerAnnotation:
              'Stays faithful to exact textual facts while changing every key content word.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Diagnose which candidate paraphrases survive a strict Cambridge Own-Words audit.',
        items: [
          {
            id: 'ob2-l2-t1',
            stimulusLine:
              'Passage: "His hands moved with unhurried certainty born of forty winters at the lathe."',
            questionText: 'Which option passes the Own-Words Lock?',
            options: [
              'His hands moved with calm certainty born of forty winters at the lathe.',
              'He was an old carpenter who sat at a wooden machine.',
              'His hands worked calmly and confidently thanks to four decades of daily practice.',
            ],
            correctAnswer:
              'His hands worked calmly and confidently thanks to four decades of daily practice.',
            explanation:
              'Translates "unhurried certainty" (calmly and confidently) and "forty winters" (four decades) cleanly.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-t2',
            stimulusLine:
              'Passage: "Factory knockoffs flooded the lane at a fraction of the honest cost."',
            questionText: 'Which paraphrase captures both key ideas accurately?',
            options: [
              'Cheap machine-made imitations poured into the market far below fair artisan prices.',
              'Mass-produced factory imitations flooded neighbourhood bazaars rapidly at prices far lower than handmade craft.',
              'Shopkeepers preferred selling plastic goods instead of wood.',
            ],
            correctAnswer:
              'Cheap machine-made imitations poured into the market far below fair artisan prices.',
            explanation:
              'Replaces "factory knockoffs", "flooded", and "fraction of the honest cost" cleanly.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-t3',
            stimulusLine:
              'Passage: "She absorbed the scolding without flinching."',
            questionText: 'What is wrong with writing "She absorbed the scolding calmly"?',
            options: [
              'It changes the gender of the speaker.',
              'It repeats "absorbed the scolding" directly instead of rewording both key words.',
              'It trims away too many surrounding words from Text A to form a complete grammatical Paper 1 sentence.',
            ],
            correctAnswer:
              'It repeats "absorbed the scolding" directly instead of rewording both key words.',
            explanation:
              'Better: "She accepted the reprimand steadily without showing fear."',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-t4',
            stimulusLine:
              'Passage: "A stubborn pride kept him from asking his nephew for a loan."',
            questionText: 'Which rewrite preserves exact meaning in fresh wording?',
            options: [
              'He hated his nephew and never talked to him.',
              'Deep personal stubbornness prevented him from turning to his wealthy younger nephew for any emergency financial loan.',
              'He refused to borrow money from his relative because his self-respect would not allow it.',
            ],
            correctAnswer:
              'He refused to borrow money from his relative because his self-respect would not allow it.',
            explanation:
              'Captures both "stubborn pride" (self-respect refusing) and "loan" (borrow money) with zero lifting.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section A · Own-Words Paraphrase Surgery (1123 / 0500 / 0510)',
        examConditionLabel: '12 Marks · Strict Zero-Lift Paraphrase Lock',
        passageTitle: 'The Last Cedar Carver of Bhati Gate',
        passageIntro:
          'Inside Lahore’s Walled City, master woodcarver Ustad Kareem struggles to protect his grandfather’s workshop as cheap imports reshape the market.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Tucked down a crooked brick alley behind Bhati Gate, Ustad Kareem’s workshop smelled permanently of cedar shavings, linseed oil, and cooling charcoal. Overhead, damp winter seepage had blistered the limewashed ceiling, and a loose corrugated sheet rattled whenever pigeons landed on the eaves. Even the wooden lintel above the alley doorway had bowed inward from decades of monsoon humidity, forcing taller visitors to duck as they stepped inside. Yet beneath the bare bulb, thirty hand-forged chisels lay arranged in gleaming crescent rows, sharpened every Sunday evening with the same quiet discipline Kareem had inherited from his father.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'For half a century, families commissioning carved walnut doors had queued along the wooden bench outside his doorway, content to wait four months for a single lintel while sharing cups of green tea and debating rosette borders. Over the past decade, however, glossy machine-pressed panels imported in shipping containers had flooded the neighbouring timber bazaar at a fraction of the honest craft price. Customers who once asked about seasoning, grain tightness, and winter kiln drying now glanced impatiently at their watches and demanded instant delivery by the following weekend.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Every fortnight, a smooth-talking property broker stopped by with a leather briefcase, eyeing the deep courtyard with thinly disguised impatience as he paced off its frontage in polished loafers. He promised Kareem enough cash to retire comfortably to a gated suburb with marble tiles and a silent generator, provided the old doorway was bulldozed to make room for a four-storey wholesale shoe plaza. Kareem listened politely while pouring cardamom tea into mismatched porcelain cups, yet stubborn pride kept him from letting strangers erase three generations of family memory.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Only his nineteen-year-old granddaughter, Maham, still climbed the worn stone steps after her architecture lectures at the university, shaking chalk dust from her dupatta before setting down her drafting tube. While older apprentices had drifted toward salaried factory shifts and ride-hailing routes, Maham arrived carrying measuring calipers and a battered sketchbook, determined to document every traditional floral lattice before the techniques vanished. At first Kareem feared her university theories were detached from real wood, yet watching her patient hands trace ten-sided geometric stars soon softened his doubts.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'One rainy afternoon she photographed his half-finished balcony screen under natural courtyard light and posted a detailed study of its interlocking joints—assembled without a single iron nail—to an international conservation forum. Within ten days, thoughtful inquiries arrived from heritage architects restoring colonial libraries in Karachi, coastal courtyard homes in Gwadar, and museum galleries in Muscat. None of them asked for overnight bargains; instead, they inquired respectfully about timber curing times, sustainable sourcing, and fair apprentice wages.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'That evening, when the property broker paused outside the threshold once more tapping his wristwatch, Kareem did not even reach for the brass teapot. He pointed silently to two fresh crates of seasoned deodar timber stacked neatly along the courtyard wall and to Maham drafting a new archway blueprint beneath the bright workbench lamp. The alley outside was still narrow and the roof still needed patching before July rains, yet for the first time in years the old workshop felt anchored to the future rather than stranded in the past.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l2-q1',
            code: 'Q1(a)',
            targetParagraphs: [1],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Required (¶1)',
            questionText:
              'Using your own words, explain the contrast between the condition of the building and the state of Kareem’s tools in Paragraph 1.',
            pointAnchors: [
              {
                id: 'p-building-worn',
                label: 'Building is decaying / damp-damaged / noisy loose roof',
                keywordGroups: [
                  ['decay'],
                  ['damage'],
                  ['damp'],
                  ['worn'],
                  ['neglect'],
                  ['peel'],
                  ['leaky'],
                  ['rattl'],
                  ['run down'],
                  ['shabby'],
                ],
              },
              {
                id: 'p-tools-maintained',
                label: 'Tools are spotless, neatly ordered, and regularly sharpened with care',
                keywordGroups: [
                  ['spotless'],
                  ['order'],
                  ['neat'],
                  ['sharp'],
                  ['careful'],
                  ['maintain'],
                  ['pristine'],
                  ['clean'],
                  ['well kept'],
                ],
              },
            ],
            modelAnswer:
              'Although the workshop structure is shabby with water damage and a noisy roof, Kareem’s carving instruments remain spotless, neatly organized, and honed every week with disciplined care.',
            examinerNote:
              '1 mark for worn building condition + 1 mark for meticulously cared-for tools, in own words.',
          },
          {
            id: 'ob2-l2-q2',
            code: 'Q1(b)',
            targetParagraphs: [2],
            maxMarks: 3,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '3 marks · Own Words Required (¶2)',
            questionText:
              'Using your own words, give three reasons traditional woodcarving orders declined over the past decade (Paragraph 2).',
            pointAnchors: [
              {
                id: 'p-mass-imports',
                label: 'Mass-produced foreign / factory panels saturated the local market',
                keywordGroups: [
                  ['mass'],
                  ['factory'],
                  ['foreign'],
                  ['overseas'],
                  ['abroad'],
                  ['industrial'],
                  ['imitation'],
                ],
              },
              {
                id: 'p-cheaper',
                label: 'They were sold far more cheaply than genuine hand-carved work',
                keywordGroups: [
                  ['cheap'],
                  ['lower price'],
                  ['inexpensive'],
                  ['undercut'],
                  ['less money'],
                  ['bargain'],
                ],
              },
              {
                id: 'p-impatient-buyers',
                label: 'Modern buyers wanted immediate turnaround rather than waiting for quality',
                keywordGroups: [
                  ['impatient'],
                  ['hurr'],
                  ['immediate'],
                  ['quick'],
                  ['fast'],
                  ['unwilling', 'wait'],
                  ['rush'],
                ],
              },
            ],
            modelAnswer:
              'First, mass-manufactured overseas panels saturated nearby shops; second, those factory goods severely undercut authentic artisan pricing; third, modern buyers grew hurried and wanted immediate completion instead of waiting months for careful workmanship.',
            examinerNote:
              'Must rebuild "machine-pressed panels", "fraction of the honest craft price", and "glanced at their watches / instant delivery".',
          },
          {
            id: 'ob2-l2-q3',
            code: 'Q1(c)',
            targetParagraphs: [3],
            maxMarks: 3,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '3 marks · Own Words Required (¶3)',
            questionText:
              'Using your own words, explain (i) what the phrase "with thinly disguised impatience" reveals about the broker and (ii) why Kareem declined his generous financial offer.',
            pointAnchors: [
              {
                id: 'p-barely-hidden',
                label: 'Broker could barely hide his eagerness / pushy rush to acquire the plot',
                keywordGroups: [
                  ['barely', 'hid'],
                  ['openly', 'eager'],
                  ['obvious', 'eager'],
                  ['anxious', 'buy'],
                  ['pushy'],
                  ['hardly', 'conceal'],
                  ['eager', 'seize'],
                ],
              },
              {
                id: 'p-self-respect',
                label: 'Kareem’s strong dignity / refusal to sell out',
                keywordGroups: [
                  ['dignity'],
                  ['self-respect'],
                  ['self respect'],
                  ['refus'],
                  ['firm'],
                  ['principle'],
                ],
              },
              {
                id: 'p-heritage',
                label: 'Refused to let outsiders destroy his family’s multi-generational legacy',
                keywordGroups: [
                  ['legacy'],
                  ['heritage'],
                  ['ancestr'],
                  ['history'],
                  ['tradition'],
                  ['family', 'past'],
                  ['wipe out'],
                ],
              },
            ],
            modelAnswer:
              'The broker could barely conceal his pushy eagerness to buy and demolish the courtyard. Kareem rejected the buyout because his deep self-respect prevented him from letting outsiders wipe out his family’s multi-generational heritage.',
            examinerNote:
              'Paraphrasing both "thinly disguised impatience" and "stubborn pride / erase three generations" unlocks 3/3.',
          },
          {
            id: 'ob2-l2-q4',
            code: 'Q1(d)',
            targetParagraphs: [4, 5],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Required (¶4–¶5)',
            questionText:
              'Using your own words, explain how Maham changed the workshop’s fortunes in Paragraphs 4 and 5.',
            pointAnchors: [
              {
                id: 'p-documented-shared',
                label: 'Recorded the nail-free joinery and shared it with specialist preservation networks online',
                keywordGroups: [
                  ['share'],
                  ['publish'],
                  ['upload'],
                  ['online'],
                  ['network'],
                  ['record'],
                  ['document'],
                  ['showcase'],
                ],
              },
              {
                id: 'p-serious-clients',
                label: 'Attracted serious regional heritage clients willing to pay fairly and wait for proper craft',
                keywordGroups: [
                  ['client'],
                  ['architect'],
                  ['commission'],
                  ['fair', 'pay'],
                  ['respect'],
                  ['heritage', 'order'],
                  ['buyer'],
                ],
              },
            ],
            modelAnswer:
              'She carefully recorded his nail-free carving methods and showcased them on a global restoration network, attracting serious regional architects willing to pay fairly and respect authentic preparation times.',
            examinerNote:
              '1 mark for digital documentation/sharing + 1 mark for attracting respectful high-value clients.',
          },
          {
            id: 'ob2-l2-q5',
            code: 'Q1(e)',
            targetParagraphs: [6],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Required (¶6)',
            questionText:
              'Using your own words, explain what Kareem meant by feeling "anchored to the future rather than stranded in the past".',
            pointAnchors: [
              {
                id: 'p-secure-future',
                label: 'Confidence that the craft will endure and grow with the next generation',
                keywordGroups: [
                  ['endure'],
                  ['continue'],
                  ['secure'],
                  ['thrive'],
                  ['next generation'],
                  ['forward'],
                  ['hopeful'],
                  ['purpose'],
                ],
              },
              {
                id: 'p-not-obsolete',
                label: 'No longer trapped in dying / outdated nostalgia',
                keywordGroups: [
                  ['obsolete'],
                  ['outdated'],
                  ['trapped'],
                  ['stuck'],
                  ['left behind'],
                  ['dying'],
                  ['forgotten'],
                ],
              },
            ],
            modelAnswer:
              'He felt confident that his trade now had a secure, living purpose with the next generation rather than remaining trapped as an outdated relic left behind by time.',
            examinerNote:
              'Rewards translating both metaphors ("anchored" and "stranded").',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud how you unpacked the idiom "thinly disguised impatience" without reusing the writer’s words.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Own-Words Paraphrase Lock Drill',
        examConditionLabel: '12 Marks · Paper 1 Section A',
        targetMinWords: 55,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from The Last Cedar Carver of Bhati Gate',
        stimulusText:
          'Every fortnight, a smooth-talking property broker stopped by with a leather briefcase, eyeing the deep courtyard with thinly disguised impatience.',
        taskInstruction:
          'Using your own words, explain the broker’s behaviour and why Kareem refused to sell.',
        requiredContentAnchors: ['eager', 'heritage', 'dignity'],
        modelResponseTitle: 'A* Own-Words Reference',
        modelResponseText:
          'The persuasive real-estate agent could barely hide his eagerness to acquire the plot, yet Kareem’s firm self-respect stopped him from surrendering his family’s multi-generational heritage.',
        spokenDefenseQuestion:
          'Explain aloud which words you replaced first to unlock the Own-Words marks.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l2-r1',
            questionText:
              'Why does changing only "impatience" to "restlessness" inside a copied 7-word phrase still fail the Own-Words Lock?',
            options: [
              'Examiners check whether both the key vocabulary and surrounding syntax have been genuinely rebuilt.',
              'Restlessness is a spelling mistake in British English.',
              'Cambridge Reading mark schemes require candidates to organize every own-words comprehension answer strictly as numbered bullet points.',
              'Own-words questions only apply to Paper 2.',
            ],
            correctAnswer:
              'Examiners check whether both the key vocabulary and surrounding syntax have been genuinely rebuilt.',
            explanation:
              'Minimal word-swapping leaves verbatim lifted chains that fail EG-OB-01.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l2-r2',
            questionText:
              'What is the cleanest strategy when an own-words question targets a figurative idiom like "stranded in the past"?',
            options: [
              'Keep the metaphor intact inside quotation marks.',
              'Unpack the figurative meaning directly into plain literal English (e.g., "left behind as an outdated relic").',
              'Explain briefly that the writer employed an imaginative metaphor here to create a vivid picture in the reader’s mind.',
              'Skip the phrase and summarize Paragraph 1 instead.',
            ],
            correctAnswer:
              'Unpack the figurative meaning directly into plain literal English (e.g., "left behind as an outdated relic").',
            explanation:
              'Own-words items test literal comprehension of figurative phrases, not technique labelling.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L3: Reading Between the Lines: Character Tension & Unspoken Motive (R2)
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Three-mark R2 inference questions never state the answer explicitly in a single sentence. Instead, the writer plants physical gestures, abrupt topic changes, and understated silences that imply embarrassment, guilt, rivalry, or quiet devotion.',
        pakistaniMarkLossTrap:
          'Summarizing literally what the character physically did ("she folded the napkin and looked at the door") without decoding the hidden emotional motive behind the gesture.',
        aStarShiftRule:
          'Pair each physical clue with an exact psychological verb ("masking hurt", "avoiding confrontation", "testing his loyalty") so every mark adds a new inferred insight.',
        urduSummary:
          'R2 inference کے سوالات میں صرف کردار کا ظاہری عمل نہ دہرائیں بلکہ اس کے پیچھے چھپی خاموشی، جھجک یا اندرونی کشمکش کو واضح الفاظ میں بیان کریں۔',
        timeAllocationRows: [
          {
            section: 'Spot Physical / Dialogue Clues',
            marks: 'Prep',
            timeBudget: '30 sec',
            targetPace: 'Underline pause, gaze, tone shift',
          },
          {
            section: 'Decode 3 Distinct Inferences',
            marks: '3 Marks',
            timeBudget: '3 min',
            targetPace: '1 emotional insight per mark',
          },
        ],
        microCheck: {
          questionText:
            'Passage: "When Uncle Rafiq praised the younger brother’s promotion, Salman busied himself pouring water that nobody had requested." What does this imply?',
          options: [
            'Nobody at the table was thirsty.',
            'Salman had previously trained as a formal hospitality waiter and automatically took charge whenever guests required refreshments.',
            'Salman felt overshadowed and used a busy task to hide his discomfort and hurt pride.',
          ],
          correctAnswer:
            'Salman felt overshadowed and used a busy task to hide his discomfort and hurt pride.',
          examinerExplanation:
            'Unnecessary busywork during praise is a classic narrative cue for awkwardness and wounded pride.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how Band 5 inference translates visible gestures into unspoken psychological truths.',
        pairs: [
          {
            id: 'ob2-l3-c1',
            label: 'Decoding Physical Avoidance',
            weakBandLabel: 'Band 2 (1/3) — Literal Retelling',
            weakScript:
              'Nadia kept checking the wall clock and rearranging the auction catalogue on her lap.',
            targetBandLabel: 'Band 5 (3/3) — Inferred Emotional State',
            targetScript:
              'Her fidgeting reveals anxious dread about losing the family heirloom, a desire to distract herself from rising bids, and quiet reluctance to meet her brother’s eye.',
            examinerAnnotation:
              'Converts visible motion into three separate, well-supported psychological insights.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-c2',
            label: 'Reading Ironic Understatement',
            weakBandLabel: 'Band 1 (0/2) — Taken Literally',
            weakScript:
              'He happily agreed that selling the house was very sensible.',
            targetBandLabel: 'Band 5 (2/2) — Unspoken Resentment Decoded',
            targetScript:
              'His flat, clipped agreement conceals bitter disappointment and signals that he feels overruled by the rest of the family.',
            examinerAnnotation:
              'Reads tone against context rather than accepting surface politeness.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-c3',
            label: 'Separating Competing Motives',
            weakBandLabel: 'Band 2 (1/2) — One-Dimensional Label',
            weakScript:
              'The brother was selfish and greedy for money.',
            targetBandLabel: 'Band 5 (2/2) — Nuanced Dual Motive',
            targetScript:
              'Although his impatience looks mercenary, his repeated glance at the hospital billing folder hints that urgent medical debt is pressuring him to sell.',
            examinerAnnotation:
              'Nuanced, evidence-grounded R2 inference distinguishes Band 5 from simplistic stereotyping.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Pick the sharpest evidence-backed R2 inference for each narrative cue.',
        items: [
          {
            id: 'ob2-l3-t1',
            stimulusLine:
              'Cue: "Before handing over the brass astrolabe, her father wiped an invisible speck of dust from its rim three times."',
            questionText: 'What does this repeated wiping most clearly imply?',
            options: [
              'He felt profound reluctance to part with a treasured object and was delaying the final moment.',
              'He hoped rubbing the tarnished rim thoroughly would raise the final auction bid among antique collectors standing nearby.',
              'The auction room was extremely dusty.',
            ],
            correctAnswer:
              'He felt profound reluctance to part with a treasured object and was delaying the final moment.',
            explanation:
              'Wiping an "invisible" speck signals emotional attachment and stalling.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-t2',
            stimulusLine:
              'Cue: "Her brother answered the auctioneer briskly, never once turning his chair toward Nadia."',
            questionText: 'What unspoken tension does his posture reveal?',
            options: [
              'He did not know Nadia was attending.',
              'He is avoiding confrontation because he feels guilty about overriding Nadia’s attachment.',
              'He suffered from a stiff shoulder after sitting upright on a hard wooden auction bench throughout the entire morning.',
            ],
            correctAnswer:
              'He is avoiding confrontation because he feels guilty about overriding Nadia’s attachment.',
            explanation:
              'Deliberate refusal to make eye contact signals discomfort and unresolved disagreement.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-t3',
            stimulusLine:
              'Cue: "A 3-mark inference question asks what we learn about the siblings’ relationship."',
            questionText: 'Which response structure prevents 1-mark bundling?',
            options: [
              'One extended compound sentence emphasizing repeatedly that the siblings still disagree strongly and struggle to communicate peacefully.',
              'Copying two lines of dialogue with no explanation.',
              'Three separate inferred dynamics (e.g., unspoken resentment, differing priorities, lingering mutual concern).',
            ],
            correctAnswer:
              'Three separate inferred dynamics (e.g., unspoken resentment, differing priorities, lingering mutual concern).',
            explanation:
              'Three distinct inferred facets guarantee full 3/3 credit.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-t4',
            stimulusLine:
              'Cue: "At the winning bid, the stranger passed the receipt straight back to Nadia and murmured, ‘Your grandfather taught me geometry.’"',
            questionText: 'What does the stranger’s quiet gesture imply?',
            options: [
              'He bid purely to rescue the heirloom out of gratitude and return it to the family.',
              'He changed his mind because the brass was scratched.',
              'He planned to resell the brass samovar back to Nadia later at double the winning auction price once tempers cooled.',
            ],
            correctAnswer:
              'He bid purely to rescue the heirloom out of gratitude and return it to the family.',
            explanation:
              'Contextual motive connects gratitude to his decisive silent intervention.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section A · R2 Character Tension & Subtext (1123 / 0500)',
        examConditionLabel: '12 Marks · Reading Between the Lines (R2)',
        passageTitle: 'Lot Forty-Two at the Clifton Estate Sale',
        passageIntro:
          'Sister and brother Nadia and Kamran attend a quiet estate auction in Karachi where their late grandfather’s brass astrolabe is listed for sale.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Nadia sat two rows behind the wooden lectern, folding and refolding the corner of her catalogue until the glossy page split cleanly along the seam. Rain tapped lightly against the high shuttered windows of the Clifton hall, magnifying the hollow clack of every bidding paddle raised in the front section. Across the aisle, Kamran kept his shoulders squared toward the auctioneer’s podium, ticking off sold furniture in neat blue ink as though they were auditing warehouse stock rather than dismantling their grandfather’s study. Whenever Nadia shifted in her chair, Kamran adjusted his cuffs and studied the ceiling fan with exaggerated concentration.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'At the breakfast table a week earlier, Kamran had spread three clinic invoices beside the toast rack without raising his voice, aligning each stamped receipt parallel to the edge of the tablecloth. “Someone has to be practical,” he had remarked while pouring tea that missed the rim of his saucer slightly, leaving a pale ring on the wood. Nadia had nodded once and cleared the plates into the kitchen sink, leaving her half-eaten paratha untouched. Neither sibling had mentioned the brass astrolabe sitting wrapped in flannel on the sideboard, yet both had known its modest reserve price would cover half the specialist bills.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'When the assistant carried Lot Forty-Two onto the velvet stand beneath a brass spotlight, Nadia instinctively lowered her gaze to her lap so nobody in the front row would notice her blinking rapidly. Before sealing the wooden case the night before, she had wiped an invisible speck of dust from its engraved latitude rings three times and tucked a folded pencil sketch of the night sky inside the velvet lining—something she had drawn at age ten while her grandfather guided her wrist across the verandah table during monsoon power cuts.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Bidding opened briskly between a hotel decorator in the front row and an antique dealer checking resale prices on his phone. At eighty thousand rupees, Kamran’s pen stopped moving altogether across the ledger sheet. His jaw tightened as the hotel decorator remarked loudly to a companion that the tarnished brass instrument would “look charming beside the lobby espresso bar.” For the first time all afternoon, Kamran glanced sideways across the aisle, searching Nadia’s expression with sudden unease.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Before the wooden gavel could drop, a silver-haired man seated quietly near the doorway raised an unhurried hand and doubled the increment twice in succession, his voice calm and unmistakable above the low hum of the room. The decorator shrugged and lowered his paddle; the dealer pocketed his phone with a brief frown. As the hammer fell, Kamran exhaled slowly, though his shoulders remained hunched as he stood to settle the consignment paperwork with the auction clerk.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Minutes later, the silver-haired buyer intercepted them beside the teak stairs, carrying the flannel-wrapped box as carefully as a newborn. Instead of walking toward his parked car outside the gate, he placed the case gently into Nadia’s hands and pressed the stamped sales slip into Kamran’s palm. “Keep both,” he said softly before either sibling could protest. “In 1984 your grandfather stayed behind after college hours for six months so a scholarship boy could master trigonometry. A lobby shelf is no place for his instruments.”',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l3-q1',
            code: 'Q1(a)',
            targetParagraphs: [1],
            maxMarks: 3,
            questionType: 'implicit_r2',
            requiresOwnWords: true,
            commandBadge: '3 marks · Implicit R2 (¶1)',
            questionText:
              'What do Nadia’s and Kamran’s actions in Paragraph 1 reveal about the unspoken tension between them? Give three distinct points in your own words.',
            pointAnchors: [
              {
                id: 'p-nadia-anxiety',
                label: 'Nadia is deeply anxious / distressed about losing the family items',
                keywordGroups: [
                  ['anxious'],
                  ['nervous'],
                  ['distress'],
                  ['upset'],
                  ['uneasy'],
                  ['dread'],
                  ['stress'],
                ],
              },
              {
                id: 'p-kamran-detachment',
                label: 'Kamran adopts a businesslike / detached manner to cope with emotional discomfort',
                keywordGroups: [
                  ['businesslike'],
                  ['detached'],
                  ['clinical'],
                  ['emotional', 'distance'],
                  ['pretend', 'calm'],
                  ['practical', 'front'],
                  ['suppress'],
                ],
              },
              {
                id: 'p-avoiding-gaze',
                label: 'Kamran deliberately avoids eye contact / confrontation out of guilt or awkwardness',
                keywordGroups: [
                  ['avoid', 'eye'],
                  ['avoid', 'contact'],
                  ['avoid', 'look'],
                  ['guilt'],
                  ['awkward'],
                  ['confrontation'],
                  ['refus', 'face'],
                ],
              },
            ],
            modelAnswer:
              'Nadia’s nervous fidgeting reveals deep distress over selling family possessions. Meanwhile, Kamran maintains a detached, businesslike manner to shield himself emotionally, yet deliberately avoids eye contact with his sister out of quiet guilt and fear of confrontation.',
            examinerNote:
              '1 mark each for Nadia’s distress, Kamran’s forced detachment, and deliberate eye-contact avoidance.',
          },
          {
            id: 'ob2-l3-q2',
            code: 'Q1(b)',
            targetParagraphs: [2],
            maxMarks: 3,
            questionType: 'implicit_r2',
            requiresOwnWords: false,
            commandBadge: '3 marks · Subtle Subtext R2 (¶2)',
            questionText:
              'What three things does the breakfast scene in Paragraph 2 imply about Kamran’s motives and Nadia’s reaction?',
            pointAnchors: [
              {
                id: 'p-financial-pressure',
                label: 'Kamran is driven by urgent medical / hospital bills rather than greed',
                keywordGroups: [
                  ['medical', 'bill'],
                  ['clinic', 'invoice'],
                  ['hospital'],
                  ['debt'],
                  ['financial', 'pressure'],
                  ['specialist', 'bill'],
                ],
              },
              {
                id: 'p-kamran-shaken',
                label: 'Spilling tea hints Kamran is secretly nervous / shaken despite sounding calm',
                keywordGroups: [
                  ['nervous'],
                  ['shaken'],
                  ['unsteady'],
                  ['anxious'],
                  ['trembl'],
                  ['stressed'],
                  ['spill'],
                ],
              },
              {
                id: 'p-nadia-hurt-resigned',
                label: 'Leaving her food untouched shows Nadia felt hurt / lost her appetite yet resigned herself',
                keywordGroups: [
                  ['hurt'],
                  ['appetite'],
                  ['resign'],
                  ['upset'],
                  ['powerless'],
                  ['silent', 'grief'],
                  ['heavy-hearted'],
                ],
              },
            ],
            modelAnswer:
              'First, the clinic invoices reveal Kamran is forced to sell by urgent medical expenses rather than greed. Second, spilling tea slightly betrays that he is secretly anxious despite his calm tone. Third, Nadia’s untouched breakfast reveals quiet grief and reluctant resignation.',
            examinerNote:
              'Rewards decoding all three subtle cues rather than merely quoting breakfast objects.',
          },
          {
            id: 'ob2-l3-q3',
            code: 'Q1(c)',
            targetParagraphs: [3],
            maxMarks: 2,
            questionType: 'implicit_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Inference (¶3)',
            questionText:
              'Using your own words, explain what Nadia’s actions the night before the auction reveal about her feelings for her grandfather.',
            pointAnchors: [
              {
                id: 'p-reluctant-part',
                label: 'She found it painful to let go and lingered over the treasured object',
                keywordGroups: [
                  ['reluctan'],
                  ['painful', 'part'],
                  ['delay'],
                  ['cherish'],
                  ['treasur'],
                  ['hard', 'let go'],
                  ['devotion'],
                ],
              },
              {
                id: 'p-childhood-bond',
                label: 'She wanted a piece of their shared childhood learning / memory to stay with it',
                keywordGroups: [
                  ['memory'],
                  ['childhood'],
                  ['bond'],
                  ['affection'],
                  ['love'],
                  ['connection'],
                  ['keepsake'],
                ],
              },
            ],
            modelAnswer:
              'Lingering over the case shows how deeply she cherished the instrument and struggled to let it go, while leaving her childhood drawing inside reveals her wish to keep their loving bond alive.',
            examinerNote:
              'Paraphrases wiping invisible dust and placing the childhood sketch cleanly.',
          },
          {
            id: 'ob2-l3-q4',
            code: 'Q1(d)',
            targetParagraphs: [4],
            maxMarks: 2,
            questionType: 'implicit_r2',
            requiresOwnWords: false,
            commandBadge: '2 marks · Turning Point Inference (¶4)',
            questionText:
              'Why did Kamran’s pen stop moving and his jaw tighten during the bidding in Paragraph 4?',
            pointAnchors: [
              {
                id: 'p-trivialized',
                label: 'He was offended / horrified that the decorator treated the heirloom as a trivial coffee-bar prop',
                keywordGroups: [
                  ['trivial'],
                  ['decor'],
                  ['prop'],
                  ['espresso'],
                  ['coffee'],
                  ['disrespect'],
                  ['insult'],
                  ['cheapen'],
                ],
              },
              {
                id: 'p-regret-empathy',
                label: 'He suddenly felt regret / realized the emotional pain he was causing Nadia',
                keywordGroups: [
                  ['regret'],
                  ['remorse'],
                  ['guilt'],
                  ['realis'],
                  ['realiz'],
                  ['empathy'],
                  ['pain'],
                  ['unease'],
                ],
              },
            ],
            modelAnswer:
              'He was offended to hear the decorator reduce his grandfather’s cherished instrument to a coffee-bar prop, triggering sudden regret and empathy as he checked how badly Nadia was hurting.',
            examinerNote:
              '1 mark for disgust at trivialization + 1 mark for remorse/concern for Nadia.',
          },
          {
            id: 'ob2-l3-q5',
            code: 'Q1(e)',
            targetParagraphs: [6],
            maxMarks: 2,
            questionType: 'implicit_r2',
            requiresOwnWords: false,
            commandBadge: '2 marks · Motive Inference (¶6)',
            questionText:
              'Why did the silver-haired man hand both the astrolabe and the sales slip back to the siblings?',
            pointAnchors: [
              {
                id: 'p-gratitude',
                label: 'Out of lifelong gratitude for their grandfather’s selfless tutoring in 1984',
                keywordGroups: [
                  ['gratitude'],
                  ['grateful'],
                  ['thank'],
                  ['tutor'],
                  ['taught'],
                  ['repay'],
                  ['kindness'],
                ],
              },
              {
                id: 'p-solve-both',
                label: 'So the family could keep the heirloom AND still receive the auction funds to pay bills',
                keywordGroups: [
                  ['keep', 'money'],
                  ['both'],
                  ['pay', 'bill'],
                  ['preserve', 'heirloom'],
                  ['save', 'lobby'],
                  ['honour'],
                  ['respect'],
                ],
              },
            ],
            modelAnswer:
              'Out of deep gratitude for their grandfather’s unpaid tutoring decades earlier, he ensured the siblings could both preserve the treasured heirloom and keep the auction payment to cover their bills.',
            examinerNote:
              '1 mark for gratitude + 1 mark for resolving both financial and sentimental needs.',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud how Kamran’s reaction in Paragraph 4 proves he is more complex than a simple "greedy brother".',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Character Subtext & Unspoken Tension',
        examConditionLabel: '12 Marks · Paper 1 R2 Inference',
        targetMinWords: 55,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Lot Forty-Two',
        stimulusText:
          'At the breakfast table a week earlier, Kamran had spread three clinic invoices beside the toast rack without raising his voice. “Someone has to be practical,” he had remarked while pouring tea that missed the rim of his saucer slightly.',
        taskInstruction:
          'Explain what this scene implies about Kamran’s hidden emotions and financial motive.',
        requiredContentAnchors: ['medical', 'anxious', 'practical'],
        modelResponseTitle: 'A* Inference Reference',
        modelResponseText:
          'Kamran is motivated by urgent medical bills rather than selfishness; although he speaks calmly about being practical, spilling tea betrays his underlying anxiety and distress.',
        spokenDefenseQuestion:
          'Explain aloud which tiny physical detail betrayed Kamran’s real mood.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l3-r1',
            questionText:
              'Why does copying "he adjusted his cuffs and studied the ceiling fan" earn 0 marks on an inference question?',
            options: [
              'Referencing minor domestic details such as overhead ceiling fans never earns marks inside serious Cambridge Paper 1 answers.',
              'It is written in the past tense.',
              'Inference questions must always quote three metaphors.',
              'It only describes the visible physical action without decoding the implied emotion (avoiding guilt/confrontation).',
            ],
            correctAnswer:
              'It only describes the visible physical action without decoding the implied emotion (avoiding guilt/confrontation).',
            explanation:
              'R2 marks are awarded for the decoded subtext, not surface plot repetition.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l3-r2',
            questionText:
              'How should you structure a 3-mark character-relationship inference answer?',
            options: [
              'Three distinct psychological facets supported by clues (e.g., distress, forced detachment, guilt-driven avoidance).',
              'One broad adjective ("sad") repeated across three lines.',
              'A reflective moral commentary advising both estranged siblings to communicate more openly before family heirlooms vanish forever.',
              'A single 60-word sentence quoting dialogue.',
            ],
            correctAnswer:
              'Three distinct psychological facets supported by clues (e.g., distress, forced detachment, guilt-driven avoidance).',
            explanation:
              'Separating three distinct inferred dynamics defeats EG-OB-09 bundling.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L4: Q3(b) Text B Implicit Attitude & Writer Stance (5 Marks)
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Paper 1 Question 3(b) (5 marks) tests whether you can diagnose a writer’s nuanced attitude toward a topic in Text B — not just "positive" or "negative", but exact stances such as sceptical, quietly admiring, cautionary, or ambivalent.',
        pakistaniMarkLossTrap:
          'Calling every writer simply "happy" or "angry", or offering your own personal opinion ("I agree tourism is good for Pakistan") instead of analysing the writer’s textual stance.',
        aStarShiftRule:
          'Use the 3-Pillar Q3(b) Formula: (1) Precise Attitude Adjective -> (2) Short Textual Cue / Contrast -> (3) Implicit "Why" explaining the writer’s underlying concern or reservation.',
        urduSummary:
          'Q3(b) کے 5 نمبر حاصل کرنے کے لیے مصنف کا درست رویہ (مثلاً sceptical, cautionary, ambivalent) نام لے کر بتائیں، متن کا حوالہ دیں اور وجہ واضح کریں۔',
        timeAllocationRows: [
          {
            section: 'Identify Stance Adjective (Nuanced)',
            marks: '1 / 5',
            timeBudget: '2 min',
            targetPace: 'Avoid flat "good/bad" labels',
          },
          {
            section: 'Anchor in 2 Textual Cues',
            marks: '1–2 / 5',
            timeBudget: '4 min',
            targetPace: 'Short 2–4 word phrase cues',
          },
          {
            section: 'Explain Implicit "Why" + Balance',
            marks: '2–3 / 5',
            timeBudget: '6 min',
            targetPace: 'Show both concession & critique',
          },
        ],
        microCheck: {
          questionText:
            'A writer praises mountain porters’ resilience while calling luxury helicopter trekking "a noisy shortcut that hollows out alpine trails." What best describes the writer’s overall attitude?',
          options: [
            'Ambivalent and cautionary — admiring local workers yet sharply sceptical of luxury commercial shortcuts.',
            'Totally indifferent to the mountains.',
            'Warmly enthusiastic about rapid luxury hotel expansion and confident that resort investors always protect fragile mountain valleys.',
          ],
          correctAnswer:
            'Ambivalent and cautionary — admiring local workers yet sharply sceptical of luxury commercial shortcuts.',
          examinerExplanation:
            'Recognizing dual/nuanced attitudes (admiration + scepticism) is the hallmark of a 5/5 Q3(b) answer.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare weak personal-opinion essays against tight, examiner-ready 5/5 Q3(b) stance analyses.',
        pairs: [
          {
            id: 'ob2-l4-c1',
            label: 'Naming Nuanced Stance Instead of "Against"',
            weakBandLabel: 'Band 2 (2/5) — Flat Label + Personal Opinion',
            weakScript:
              'The writer is negative about mountain tourism. I think tourists should be more careful with plastic bottles.',
            targetBandLabel: 'Band 5 (5/5) — Nuanced Stance + Textual Cue + Why',
            targetScript:
              'The writer adopts a cautionary, conflicted stance: while appreciating seasonal income for Balti porters, calling base-camp queues "a neon highway" reveals deep scepticism toward unregulated volume because fragile glacial streams and local dignity are being sacrificed for trophy photos.',
            examinerAnnotation:
              'Hits Attitude Adjective + Textual Cue + Dual Implicit Why with zero personal commentary.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob2-l4-c2',
            label: 'Spotting Irony in Non-Fiction Text B',
            weakBandLabel: 'Band 1 (1/5) — Missed Sarcasm',
            weakScript:
              'The writer is impressed that climbers can buy espresso at 4,800 metres.',
            targetBandLabel: 'Band 5 (5/5) — Ironic Scepticism Decoded',
            targetScript:
              'The writer is quietly ironic when mentioning "espresso tents beside melting moraines", implying that luxury convenience turns wilderness humility into staged consumer theatre.',
            examinerAnnotation:
              'Detects subtle contrast between luxury comfort and fragile landscape.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l4-c3',
            label: 'Evidence-Anchored Concession',
            weakBandLabel: 'Band 2 (2/5) — Missing Concession',
            weakScript:
              'The writer wants all mountain expeditions banned forever.',
            targetBandLabel: 'Band 5 (5/5) — Balanced Reading of Text B',
            targetScript:
              'Far from demanding a total ban, the writer remains pragmatically hopeful that strict permit caps and local waste bonds can preserve livelihoods without destroying the valley.',
            examinerAnnotation:
              'Tracks the writer’s shift toward constructive solutions in the final paragraph.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Select the exact attitude analysis that satisfies Q3(b) 5-mark criteria.',
        items: [
          {
            id: 'ob2-l4-t1',
            stimulusLine:
              'Text B line: "Brochures promise untouched solitude, yet July mornings resemble a departure lounge."',
            questionText: 'Which attitude adjective best captures this sentence?',
            options: [
              'Confused about how brochures are printed.',
              'Sceptical and ironic toward commercial marketing claims.',
              'Overjoyed by the popularity of mountain airports.',
            ],
            correctAnswer:
              'Sceptical and ironic toward commercial marketing claims.',
            explanation:
              'Contrasting "untouched solitude" with "departure lounge" exposes commercial hype.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob2-l4-t2',
            stimulusLine:
              'Q3(b) asks: "How does the writer view the surge in guided high-altitude expeditions?"',
            questionText: 'What must NEVER appear inside a Q3(b) response?',
            options: [
              'Precise stance adjectives like "ambivalent" or "cautionary".',
              'Short textual references explaining why the writer holds that view.',
              'Your own personal opinion ("In my view, our government should...").',
            ],
            correctAnswer:
              'Your own personal opinion ("In my view, our government should...").',
            explanation:
              'Q3(b) evaluates the writer’s perspective, never the candidate’s personal policy preferences.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob2-l4-t3',
            stimulusLine:
              'Text B ends: "When village elders set the daily quota, both earnings and meltwater survived."',
            questionText: 'What does this closing sentence reveal about the writer’s stance?',
            options: [
              'Quiet admiration for community-led regulation as a workable middle ground.',
              'Hostility toward village elders.',
              'Uncompromising conviction that seasonal glacier meltwater outweighs every source of village tourism income.',
            ],
            correctAnswer:
              'Quiet admiration for community-led regulation as a workable middle ground.',
            explanation:
              'Pairs "admiration" with the specific evidence of balanced community quotas.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob2-l4-t4',
            stimulusLine:
              'A student writes only: "The writer is sceptical and critical of adventure agencies."',
            questionText: 'Why does this cap at 1/5 marks?',
            options: [
              'Question 3(b) requires drafting an extended 300-word persuasive argument defending whether you personally agree with the writer.',
              'It names an attitude label but omits textual cues and the implicit reasons why the writer feels sceptical.',
              'Sceptical is spelled incorrectly.',
            ],
            correctAnswer:
              'It names an attitude label but omits textual cues and the implicit reasons why the writer feels sceptical.',
            explanation:
              'Attitude label + textual cue + implicit "why" are all required for 5/5.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section B · Text B Q3(b) 5-Mark Implicit Attitude (1123 / 0500)',
        examConditionLabel: '13 Marks · Text B Stance & Implicit Attitude Mastery',
        passageTitle: 'Summits for Sale: The Real Cost of Fast-Track Trekking',
        passageIntro:
          'In this non-fiction feature, travel journalist Zoya Mansoor examines the rapid rise of commercial high-altitude trekking across northern alpine valleys.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Glossy adventure brochures still promise untouched glacial silence, yet during peak July mornings the trailhead above Askole resembles an overcrowded airport departure lounge. Helicopters thrum overhead carrying urgent parcels of roasted coffee beans and satellite routers, while hundreds of visitors queue in matching gore-tex jackets for identical sunrise photographs along the dusty jeep track. Nobody doubts that seasonal guiding fees have built concrete roofs, solar heaters, and schoolbooks across remote mountain households; nevertheless, walking the route today leaves a lingering sense that something irreplaceable is quietly eroding beneath the boots.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'A generation ago, reaching the upper glacier demanded weeks of patient acclimatisation, modest canvas tents, and a light footprint sustained by local barley and apricot rations. Modern "express packages" compress the journey into nine rushed days, relying on bottled oxygen, imported diesel generators, and armies of porters hauling folding dining tables and foam mattresses over loose moraine. Agencies market this speed as democratising the mountains for busy executives, yet compressing endurance into a luxury itinerary strips away the quiet humility that once kept climbers respectful of altitude and weather.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'The ecological ledger is harder to photograph than a summit flag waving against blue sky. Below the high camps, discarded fuel canisters, torn tent sleeves, and shredded foil wrappers freeze into seasonal ice shelves, only to wash straight into downstream drinking channels during August thaws. Village elders point out—with understated weariness rather than anger—that outside operators collect ninety percent of the package fee abroad while leaving local valley councils to clear three tonnes of high-altitude rubbish every autumn without extra funding.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Even more troubling is the quiet shift in physical risk borne by mountain staff who rarely appear in promotional reels. When wealthy clients insist on sticking to fixed flight dates despite worsening forecasts, veteran high-altitude guides feel financial pressure to fix ropes across unstable icefalls they would once have waited out calmly. One senior guide from Shimshal told me quietly over salted tea that a storm never negotiates with a return ticket, yet agencies rarely refund clients who lose a summit window.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Still, dismissing alpine tourism altogether would be naive and deeply unfair to mountain families who depend on summer wages to fund winter flour and university tuition. In two neighbouring valleys, community committees now cap daily visitor permits, charge refundable waste deposits weighed accurately at trail exit gates, and mandate that half of every guiding contract stay inside local cooperatives. Within three seasons the queues have vanished, meltwater streams run visibly clearer, and porters earn higher daily rates for lighter, safer loads.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Standing beside the stone checkpoint ledger at dusk, I watched a small Swiss group sign out their weighed rubbish bags and shake hands with their Shimshal guide like genuine partners rather than hurried hotel guests. The mountains do not need fewer admirers or locked borders; they simply need visitors willing to walk at the mountain’s patient pace instead of treating a fragile watershed as a nine-day backdrop.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l4-q1',
            code: 'Q3(b)-1',
            targetParagraphs: [1, 2],
            maxMarks: 5,
            questionType: 'attitude_q3b_5m',
            requiresOwnWords: false,
            commandBadge:
              '5 marks · Q3(b) Implicit Attitude / In-Role Perspective (¶1–¶2)',
            questionText:
              'What is the writer’s attitude toward modern "express" commercial trekking packages in Paragraphs 1 and 2? (Cambridge 1123 Q3(b) style: answer either analytically or in role as the journalist replying to a reader question, supporting your stance with textual cues and explaining why.)',
            attitudeLexicon: [
              'sceptical',
              'skeptical',
              'critical',
              'cautionary',
              'ambivalent',
              'ironic',
              'disapproving',
              'uneasy',
              'conflicted',
            ],
            pointAnchors: [
              {
                id: 'p-economic-acknowledgement',
                label: 'Acknowledges genuine income / roofs & schoolbooks for mountain families',
                keywordGroups: [
                  ['income'],
                  ['school'],
                  ['roof'],
                  ['livelihood'],
                  ['household'],
                  ['benefit'],
                ],
              },
              {
                id: 'p-hype-commercial',
                label: 'Critiques false "solitude" hype / overcrowded airport-like staging & luxury excess',
                keywordGroups: [
                  ['airport'],
                  ['departure lounge'],
                  ['brochure'],
                  ['overcrowd'],
                  ['luxury'],
                  ['coffee'],
                  ['staged'],
                  ['hype'],
                ],
              },
              {
                id: 'p-erodes-humility',
                label: 'Fears rushed packages destroy humility, patience, and respect for altitude',
                keywordGroups: [
                  ['humility'],
                  ['respect'],
                  ['rushed'],
                  ['erod'],
                  ['patience'],
                  ['acclimatis'],
                  ['footprint'],
                ],
              },
            ],
            modelAnswer:
              'The writer holds a conflicted yet deeply sceptical attitude toward express trekking packages. Although she fairly acknowledges that guiding fees fund local roofs and schoolbooks, her ironic comparison of the trailhead to an "airport departure lounge" and mention of helicoptered coffee reveal sharp disapproval: she believes rushed luxury itineraries expose brochure hype and erode the patience and humility climbers need to respect fragile alpine terrain.',
            examinerNote:
              '5/5 requires explicit stance adjective + textual cue + balanced acknowledgement + implicit reasons why (both analytical third-person and authentic first-person in-role persona responses earn full credit).',
          },
          {
            id: 'ob2-l4-q2',
            code: 'Q3(b)-2',
            targetParagraphs: [3, 4],
            maxMarks: 3,
            questionType: 'implicit_r2',
            requiresOwnWords: true,
            commandBadge: '3 marks · Own Words Implicit Critique (¶3–¶4)',
            questionText:
              'Using your own words, explain three injustices the writer highlights regarding foreign agencies and local mountain communities (Paragraphs 3 and 4).',
            pointAnchors: [
              {
                id: 'p-profit-gap',
                label: 'Overseas companies keep almost all revenue while villages shoulder cleanup',
                keywordGroups: [
                  ['profit'],
                  ['revenue'],
                  ['money', 'abroad'],
                  ['fee', 'overseas'],
                  ['cleanup'],
                  ['rubbish'],
                  ['waste', 'burden'],
                ],
              },
              {
                id: 'p-water-pollution',
                label: 'Melting debris contaminates village drinking supplies downstream',
                keywordGroups: [
                  ['water'],
                  ['drinking'],
                  ['contaminat'],
                  ['pollut'],
                  ['stream'],
                ],
              },
              {
                id: 'p-guide-danger',
                label: 'Rigid client schedules pressure guides into unsafe storm / ice hazards',
                keywordGroups: [
                  ['guide', 'risk'],
                  ['danger'],
                  ['unsafe'],
                  ['storm'],
                  ['weather'],
                  ['schedule'],
                  ['pressure'],
                ],
              },
            ],
            modelAnswer:
              'First, overseas operators keep the vast bulk of tourist revenue while abandoning local towns to clear tonnes of garbage. Second, thawing refuse pollutes villagers’ drinking streams. Third, inflexible client travel schedules pressure mountain guides into risking dangerous weather and unstable terrain.',
            examinerNote:
              'Three distinct injustices rebuilt cleanly without copying 4-word spans.',
          },
          {
            id: 'ob2-l4-q3',
            code: 'Q3(b)-3',
            targetParagraphs: [5, 6],
            maxMarks: 5,
            questionType: 'attitude_q3b_5m',
            requiresOwnWords: false,
            commandBadge:
              '5 marks · Q3(b) Shift in Attitude / In-Role Reply (¶5–¶6)',
            questionText:
              'How does the writer’s attitude shift in Paragraphs 5 and 6 toward community-managed trekking? (Answer analytically or in role as the journalist addressing a mountain council panel, supporting your view with textual evidence.)',
            attitudeLexicon: [
              'admiring',
              'hopeful',
              'appreciative',
              'optimistic',
              'encouraged',
              'pragmatic',
              'respectful',
              'supportive',
            ],
            pointAnchors: [
              {
                id: 'p-quotas-deposits',
                label: 'Praises local permit caps, weighed waste deposits, and cooperative revenue sharing',
                keywordGroups: [
                  ['quota'],
                  ['cap'],
                  ['deposit'],
                  ['cooperative'],
                  ['permit'],
                  ['committee'],
                ],
              },
              {
                id: 'p-tangible-results',
                label: 'Notes cleaner streams, lighter loads, and better pay proving sustainability works',
                keywordGroups: [
                  ['cleaner'],
                  ['higher', 'rate'],
                  ['safer'],
                  ['lighter'],
                  ['clearer'],
                  ['vanished'],
                ],
              },
              {
                id: 'p-partnership-ethos',
                label: 'Admires respectful partnership ("genuine partners") walking at nature’s pace',
                keywordGroups: [
                  ['partner'],
                  ['pace'],
                  ['respect'],
                  ['watershed'],
                  ['dignity'],
                  ['hotel guest'],
                ],
              },
            ],
            modelAnswer:
              'In Paragraphs 5 and 6, the writer’s tone shifts from scepticism to pragmatic optimism and quiet admiration. By pointing to community permit caps, weighed waste deposits, and the Swiss trekkers shaking hands "like genuine partners", she reveals her belief that locally led rules protect both ecological health and fair, safer livelihoods when visitors respect the mountain’s natural pace.',
            examinerNote:
              'Full 5/5 tracks the stance shift cleanly with quote reference and implicit reasoning.',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why calling the writer simply "negative about tourism" would cap your Q3(b) score at 2/5.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Q3(b) 5-Mark Writer Attitude Proof',
        examConditionLabel: '5 Marks · Text B Implicit Attitude',
        targetMinWords: 55,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Summits for Sale',
        stimulusText:
          'Glossy adventure brochures still promise untouched glacial silence, yet during peak July mornings the trailhead above Askole resembles an overcrowded airport departure lounge.',
        taskInstruction:
          'Explain the writer’s attitude toward commercial mountain packages using a stance adjective, textual cue, and implicit reason.',
        requiredContentAnchors: ['sceptical', 'departure lounge', 'humility'],
        modelResponseTitle: 'A* Q3(b) Reference',
        modelResponseText:
          'The writer is sceptical and ironic toward commercial packages: comparing the trailhead to an "airport departure lounge" exposes brochure hype and reveals her fear that luxury convenience erodes respect for fragile alpine landscapes.',
        spokenDefenseQuestion:
          'State aloud the exact stance adjective you picked and why it beats saying "bad".',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l4-r1',
            questionText:
              'Which 3 ingredients earn 5/5 on Cambridge 1123 Q3(b) Implicit Attitude?',
            options: [
              'An itemized list of literary devices (simile, metaphor, alliteration) followed by "makes the reader curious to read on".',
              'Five lifted sentences copied directly from Text B.',
              'A nuanced attitude adjective + short textual cue + implicit explanation of why the writer holds that stance.',
              'Your personal opinion + a summary of Paragraph 1 + three adjectives.',
            ],
            correctAnswer:
              'A nuanced attitude adjective + short textual cue + implicit explanation of why the writer holds that stance.',
            explanation:
              'Stance label + textual proof + implicit rationale secures Band 5 Q3(b).',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob2-l4-r2',
            questionText:
              'When a Text B writer acknowledges benefits in Paragraph 1 but critiques flaws in Paragraphs 2–3, which stance label fits best?',
            options: [
              'Completely celebratory',
              'Detached, unengaged, and mildly bored',
              'Purely humorous',
              'Ambivalent / balanced yet cautionary',
            ],
            correctAnswer: 'Ambivalent / balanced yet cautionary',
            explanation:
              'Capturing nuanced tension earns top R2/R3 marks.',
            errorGenomeId: 'EG-OB-05',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L5: IGCSE 0510 Note-Making, Multiple Matching & Distractor Traps
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'IGCSE 0510 Paper 1 Reading Exercises 1–3 reward rapid scanning against strict qualifier words ("only", "previously", "initially", "except"). Examiners deliberately plant partial-match distractors that share a keyword with the question while contradicting the exact condition.',
        pakistaniMarkLossTrap:
          'Word-spotting a single noun ("desalination" or "solar") and copying the surrounding clause without checking whether the text says it succeeded, failed, or was rejected.',
        aStarShiftRule:
          'Verify BOTH the topic noun AND its polarity/timeframe qualifier ("past obstacle" vs. "current benefit") before recording any note-making bullet.',
        urduSummary:
          'IGCSE 0510 کے reading سوالات میں صرف ملتے جلتے لفظ پر جواب نہ چنیں بلکہ جملے کی شرط (مثلاً ماضی بمقابلہ حال، کامیابی بمقابلہ ناکامی) لازمی پرکھیں۔',
        timeAllocationRows: [
          {
            section: '0510 Ex 1 Short Comprehension',
            marks: '8 Marks',
            timeBudget: '12 min',
            targetPace: 'Exact brief factual answers',
          },
          {
            section: '0510 Ex 2 Multiple Matching',
            marks: '9 Marks',
            timeBudget: '15 min',
            targetPace: 'Filter partial-match distractors',
          },
          {
            section: '0510 Ex 3 Note-Making',
            marks: '7 Marks',
            timeBudget: '12 min',
            targetPace: 'Match heading polarity strictly',
          },
        ],
        microCheck: {
          questionText:
            'Heading asks: "Current financial barriers to rooftop hydroponics." Paragraph mentions: "Early trials in 2018 struggled with LED costs, though bulk panels have since cut lighting bills by 60%." Should you list LED costs as a current barrier?',
          options: [
            'Yes — because the phrase "LED costs" sits directly beside the word "struggled", which matches the keyword in the question heading.',
            'No — "Early trials in 2018... have since cut" marks LED costs as a resolved past trap, not a current barrier.',
            'Yes, if you put it in quotation marks.',
          ],
          correctAnswer:
            'No — "Early trials in 2018... have since cut" marks LED costs as a resolved past trap, not a current barrier.',
          examinerExplanation:
            'Time-shift traps ("previously... now") are the #1 distractor mechanism in IGCSE 0510 Reading.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how Band 5 candidates filter out time-shift and heading-mismatch distractors.',
        pairs: [
          {
            id: 'ob2-l5-c1',
            label: 'Filtering Past vs. Present Qualifiers',
            weakBandLabel: 'Band 2 (0/1) — Partial-Match Trap',
            weakScript:
              'Current barrier: LED lamps are too expensive.',
            targetBandLabel: 'Band 5 (1/1) — True Current Constraint',
            targetScript:
              'Current barrier: municipal rooftop load-bearing permits take up to eight months to clear.',
            examinerAnnotation:
              'Ignores the solved 2018 LED issue and captures the active bottleneck.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-c2',
            label: 'Separating Proposed Ideas From Proven Outcomes',
            weakBandLabel: 'Band 2 (0/1) — Speculation Listed as Fact',
            weakScript:
              'Proven result: desalinated brine creates profitable magnesium bricks.',
            targetBandLabel: 'Band 5 (1/1) — Verified Outcome',
            targetScript:
              'Proven result: closed-loop misting cuts leafy-green water consumption by eighty-five percent compared with open fields.',
            examinerAnnotation:
              'Separates an experimental proposal from an already measured outcome.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-c3',
            label: 'Matching Speaker Attribution Accurately',
            weakBandLabel: 'Band 2 (0/1) — Wrong Attribution',
            weakScript:
              'Agronomist Dr. Saima claims vertical farms can replace wheat harvests.',
            targetBandLabel: 'Band 5 (1/1) — Exact Qualifier Tracked',
            targetScript:
              'Dr. Saima stresses vertical racks suit fast herbs and greens, NOT calorie-heavy staple grains like wheat.',
            examinerAnnotation:
              'Catches the negative qualifier ("never replace staple grains").',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Spot the partial-match distractor inside each IGCSE 0510 style item.',
        items: [
          {
            id: 'ob2-l5-t1',
            stimulusLine:
              'Note-making heading: "Proven environmental advantages of modular urban farms."',
            questionText: 'Which detail belongs under this heading?',
            options: [
              'Critics warn indoor farms may face grid outages in July.',
              'A startup hopes to test tidal turbines next decade.',
              'Shortening cold-chain lorry trips lowers spoilage and transport emissions.',
            ],
            correctAnswer:
              'Shortening cold-chain lorry trips lowers spoilage and transport emissions.',
            explanation:
              'Only the first option is a proven environmental advantage.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-t2',
            stimulusLine:
              'Text: "While early prototypes wasted salt concentrate, the Gwadar pilot now pipes brine into commercial evaporation ponds."',
            questionText:
              'Does the Gwadar pilot still dump waste brine untreated?',
            options: [
              'No — "While early prototypes..." signals a contrast; the pilot now redirects brine to evaporation ponds.',
              'Yes — because the phrase "wasted salt concentrate" appears explicitly inside the opening clause of that desalination paragraph.',
              'The passage does not mention brine.',
            ],
            correctAnswer:
              'No — "While early prototypes..." signals a contrast; the pilot now redirects brine to evaporation ponds.',
            explanation:
              'Concessive clauses ("While X..., Y now...") flip polarity cleanly.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-t3',
            stimulusLine:
              'Question asks for TWO disadvantages still unresolved today.',
            questionText:
              'Why does listing "high seed prices" (not mentioned) alongside "slow permit delays" lose half the marks?',
            options: [
              '0510 forbids mentioning prices.',
              'Outside real-world knowledge never earns R1 credit if absent from the text.',
              'Municipal permit delays are too brief in duration to qualify as a major operational obstacle on IGCSE 0510 forms.',
            ],
            correctAnswer:
              'Outside real-world knowledge never earns R1 credit if absent from the text.',
            explanation:
              'Every R1 mark must trace strictly to stated passage evidence.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-t4',
            stimulusLine:
              'Note-making rule on IGCSE 0510 Exercise 3.',
            questionText:
              'What happens if you cram two distinct note points onto a single bullet line and leave the next line blank?',
            options: [
              'Combining two related ideas inside a single bullet line automatically earns extra concision credit on the Writing scale.',
              'Blank lines earn half marks.',
              'Examiners credit only one point per numbered/bulleted slot unless clearly separated.',
            ],
            correctAnswer:
              'Examiners credit only one point per numbered/bulleted slot unless clearly separated.',
            explanation:
              'Give every distinct mark-scheme point its own crisp statement.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 · IGCSE 0510 Note-Making & Distractor Filtering',
        examConditionLabel: '12 Marks · Qualifier & Polarity Precision',
        passageTitle: 'Greening the Rooftops: Coastal Hydroponics & Solar Desalination',
        passageIntro:
          'An environmental engineering report evaluates vertical rooftop farms and solar-assisted desalination pilots across coastal South Asian cities.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Across rapidly warming coastal cities such as Karachi and Muscat, flat concrete roofs absorb relentless afternoon heat while dense neighbourhoods import fragile salad greens by refrigerated lorry from farms three hundred kilometres inland. Over the past five years, urban agronomists have begun converting unused textile-warehouse roofs into closed-loop hydroponic racks irrigated by compact solar-powered desalination units. Unlike conventional open-field soil plots that lose vast quantities to midday evaporation, these elevated trays recirculate misted nutrient water continuously, cutting fresh water demand by up to eighty-five percent while producing year-round harvests.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'Early rooftop prototypes built back in 2018 struggled heavily with prohibitive LED lamp bills, unreliable moisture sensors, and fragile plastic pumps that cracked rapidly in humid salt air. Those initial hardware headaches have largely vanished over recent seasons: bulk domestic LED assembly has slashed lighting costs by sixty percent, and marine-grade ceramic impellers now last four full summers without corrosion. Consequently, mid-sized regional investors who dismissed rooftop greens as expensive novelties five years ago are now reconsidering their spreadsheets.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Yet two stubborn present-day bottlenecks continue to slow wider commercial adoption across coastal districts. First, municipal structural-safety clearances for older reinforced-concrete roofs frequently stall for up to eight months due to fragmented city paperwork and overlapping inspection offices. Second, commercial summer electricity tariffs spike sharply during afternoon peak hours when ventilation and cooling fans must run flat out, squeezing thin operating margins whenever monsoon cloud cover trims rooftop solar generation.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Environmental engineers also point to measurable urban co-benefits that extend well beyond agricultural water savings. Harvesting delicate produce just two kilometres from neighbourhood grocers eliminates long-haul diesel refrigeration trips along congested highways and cuts post-harvest spoilage nearly in half. Furthermore, shaded hydroponic canopies reduce top-floor indoor temperatures inside host apartment and warehouse buildings by nearly four degrees Celsius during brutal May heatwaves, visibly easing domestic air-conditioning demand across neighbouring blocks.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Marine biologists initially warned that coastal desalination pilots would poison shallow harbour waters and juvenile fish nurseries with concentrated salt brine. While first-generation coastal plants indeed discharged untreated brine directly back into shallow bays, the newer Gwadar and Korangi demonstration sites now divert leftover brine into lined commercial evaporation pans that harvest clean industrial salt, turning a serious ecological liability into a modest secondary revenue stream for plant operators.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Lead researcher Dr. Saima Qureshi nonetheless cautions strongly against exaggerated media headlines claiming vertical rooftop racks will soon replace traditional rural agriculture. She emphasizes that modular urban rooftops excel specifically at fast-growing perishable herbs, vine tomatoes, and leafy greens, whereas calorie-dense staple crops such as wheat, rice, and lentils still require expansive open farmland and natural seasonal sunlight. Her team’s next objective—still confined strictly to controlled laboratory testing—is breeding heat-tolerant cherry varieties capable of thriving reliably without expensive chilled greenhouses.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l5-q1',
            code: 'Ex1(a)',
            targetParagraphs: [1, 4],
            maxMarks: 3,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '3 marks · Proven Benefits (¶1 & ¶4)',
            questionText:
              'State three proven environmental or efficiency advantages of rooftop hydroponic farms mentioned in Paragraphs 1 and 4.',
            pointAnchors: [
              {
                id: 'p-water',
                label: 'Cuts fresh water use by up to 85% via recirculated mist',
                keywordGroups: [['water', '85'], ['water', 'eighty-five'], ['cut', 'water'], ['recirculat', 'water']],
              },
              {
                id: 'p-transport-spoilage',
                label: 'Eliminates long refrigerated lorry transport / cuts spoilage nearly in half',
                keywordGroups: [['spoilage'], ['lorry'], ['transport'], ['refrigerat'], ['diesel']],
              },
              {
                id: 'p-cooling',
                label: 'Shaded canopies cool top-floor interiors by ~4°C / reduce air-conditioning demand',
                keywordGroups: [['cool'], ['four degrees'], ['temperature'], ['air-conditioning'], ['shade']],
              },
            ],
            modelAnswer:
              'First, closed-loop misting reduces fresh water use by up to 85 percent; second, local harvesting cuts refrigerated lorry emissions and halves spoilage; third, shaded canopies cool top floors by nearly four degrees, reducing air-conditioning use.',
            examinerNote:
              '1 mark per distinct proven advantage.',
          },
          {
            id: 'ob2-l5-q2',
            code: 'Ex2(b)',
            targetParagraphs: [2, 3],
            maxMarks: 2,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '2 marks · Distractor Filter (¶2–¶3)',
            questionText:
              'Identify the two CURRENT bottlenecks still slowing adoption today (do NOT include resolved 2018 hardware problems).',
            pointAnchors: [
              {
                id: 'p-permits',
                label: 'Slow municipal structural-safety clearances (up to 8 months)',
                keywordGroups: [['permit'], ['clearance'], ['eight months'], ['structural', 'safety'], ['paperwork']],
              },
              {
                id: 'p-tariffs',
                label: 'High peak summer electricity tariffs for cooling fans when clouds cut solar',
                keywordGroups: [['tariff'], ['electricity'], ['cooling fan'], ['summer', 'power'], ['peak']],
              },
            ],
            modelAnswer:
              'Current bottlenecks are eight-month delays in municipal structural-safety clearances and high afternoon summer electricity tariffs required to run cooling fans during cloudy spells.',
            examinerNote:
              'Excludes the resolved 2018 LED/pump traps from ¶2.',
          },
          {
            id: 'ob2-l5-q3',
            code: 'Ex2(c)',
            targetParagraphs: [5],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Contrast (¶5)',
            questionText:
              'Using your own words, explain how newer coastal sites solved the salt-brine pollution problem.',
            pointAnchors: [
              {
                id: 'p-stop-dumping',
                label: 'Stopped releasing salty wastewater into coastal bays / piped it into sealed basins',
                keywordGroups: [
                  ['sealed'],
                  ['basin'],
                  ['pond'],
                  ['pan'],
                  ['channel'],
                  ['redirect'],
                  ['collect'],
                  ['stop', 'dump'],
                ],
              },
              {
                id: 'p-sell-salt',
                label: 'Evaporated the liquid to produce sellable industrial salt for extra income',
                keywordGroups: [
                  ['salt', 'income'],
                  ['salt', 'sell'],
                  ['salt', 'profit'],
                  ['harvest', 'salt'],
                  ['industrial', 'salt'],
                  ['secondary', 'earn'],
                  ['evaporat'],
                ],
              },
            ],
            modelAnswer:
              'Instead of releasing salty waste into coastal waters, modern pilots channel the leftover fluid into lined drying basins to collect marketable industrial salt for extra income.',
            examinerNote:
              'Captures both redirection and profitable reuse without 4-word copying.',
          },
          {
            id: 'ob2-l5-q4',
            code: 'Ex3(d)',
            targetParagraphs: [6],
            maxMarks: 3,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '3 marks · Exact Qualifier Note-Making (¶6)',
            questionText:
              'According to Dr. Saima Qureshi in Paragraph 6, state (i) which crops suit rooftops, (ii) which crops still need open fields, and (iii) what remains strictly in laboratory testing.',
            pointAnchors: [
              {
                id: 'p-rooftop-crops',
                label: 'Perishable herbs, tomatoes, and leafy greens',
                keywordGroups: [['herb'], ['tomato'], ['leafy']],
              },
              {
                id: 'p-staple-crops',
                label: 'Staple calorie crops like wheat, rice, and lentils',
                keywordGroups: [['wheat'], ['rice'], ['lentil'], ['staple']],
              },
              {
                id: 'p-lab-cherry',
                label: 'Heat-tolerant cherry varieties that do not require chilled greenhouses',
                keywordGroups: [['cherry'], ['heat-tolerant'], ['chilled', 'greenhouse']],
              },
            ],
            modelAnswer:
              'Rooftops suit perishable herbs, tomatoes, and leafy greens; open farmland is still required for calorie-dense staples like wheat, rice, and lentils; and heat-tolerant cherry varieties remain strictly in laboratory testing.',
            examinerNote:
              '1 mark per accurately matched category.',
          },
          {
            id: 'ob2-l5-q5',
            code: 'Ex3(e)',
            targetParagraphs: [2, 6],
            maxMarks: 2,
            questionType: 'implicit_r2',
            requiresOwnWords: false,
            commandBadge: '2 marks · Polarity & Tone Check (¶2 & ¶6)',
            questionText:
              'Give two reasons why the report presents a realistic rather than over-hyped view of rooftop farming.',
            pointAnchors: [
              {
                id: 'p-admits-barriers',
                label: 'Openly acknowledges real current permit delays / summer power cost constraints',
                keywordGroups: [['barrier'], ['bottleneck'], ['permit'], ['tariff'], ['cost'], ['limit']],
              },
              {
                id: 'p-rejects-hype',
                label: 'Dr. Qureshi explicitly warns it cannot replace open-field staple crops / lab work is unfinished',
                keywordGroups: [['cannot replace'], ['not replace'], ['staple'], ['caution'], ['exaggerat'], ['laboratory']],
              },
            ],
            modelAnswer:
              'The report openly notes active permit delays and summer power costs, and Dr. Qureshi explicitly rejects exaggerated headlines by confirming rooftops cannot replace open-field staple crops.',
            examinerNote:
              'Rewards reading structural balance across the non-fiction report.',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why listing "LED lamp costs" on Ex2(b) is a classic 0510 time-shift trap.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: '0510 Note-Making & Qualifier Audit',
        examConditionLabel: '12 Marks · IGCSE 0510 Reading Precision',
        targetMinWords: 55,
        targetMaxWords: 120,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Greening the Rooftops',
        stimulusText:
          'Early rooftop prototypes built in 2018 struggled heavily with prohibitive LED lamp bills. Yet two stubborn present-day bottlenecks continue: municipal clearances and commercial summer electricity tariffs.',
        taskInstruction:
          'List the two active bottlenecks today and explain why LED lamp bills must be excluded.',
        requiredContentAnchors: ['clearance', 'tariff', 'resolved'],
        modelResponseTitle: 'A* 0510 Note-Making Reference',
        modelResponseText:
          'Today’s unresolved bottlenecks are eight-month municipal safety clearances and peak summer electricity tariffs; 2018 LED lamp bills must be excluded because domestic assembly has already solved that past cost.',
        spokenDefenseQuestion:
          'Explain aloud how you caught the time-shift contrast in Paragraph 2.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l5-r1',
            questionText:
              'What is the fastest way to defeat partial-match distractors in IGCSE 0510 Reading?',
            options: [
              'Ignore words like "however", "previously", and "except".',
              'Check BOTH the topic keyword and the timeframe/polarity qualifier (past vs. current, proven vs. proposed).',
              'Copy immediately from the very first paragraph containing the exact noun phrase printed in the IGCSE question heading.',
              'Copy the entire sentence without checking surrounding sentences.',
            ],
            correctAnswer:
              'Check BOTH the topic keyword and the timeframe/polarity qualifier (past vs. current, proven vs. proposed).',
            explanation:
              'Qualifiers govern whether a passage fact answers the exact heading.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l5-r2',
            questionText:
              'On a 2-mark note-making item asking for "current barriers", why does mentioning a resolved 2018 issue score 0?',
            options: [
              'Hardware issues never count as barriers.',
              'Notes must be written in passive voice only.',
              'It violates the present-time condition specified in the heading.',
              '2018 numbers are not allowed in IGCSE notes.',
            ],
            correctAnswer:
              'It violates the present-time condition specified in the heading.',
            explanation:
              'Matching heading polarity and timeframe is mandatory in 0510.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L6: Contextual Vocabulary Deduction Without a Dictionary (R1/R4)
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[5]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123, IGCSE 0500, and FBISE papers strictly ban dictionaries and include 1-mark and 2-mark vocabulary-in-context questions. Examiners award marks ONLY for the word’s exact contextual sense — a dictionary meaning from a different context earns 0.',
        pakistaniMarkLossTrap:
          'Giving a vague synonym that changes part of speech (replacing an adjective with a noun) or repeating the root word itself ("unrelenting means it did not relent").',
        aStarShiftRule:
          'Run the 3-Cue Deduction Check: (1) Part-of-Speech Swap Test (plug your synonym back into the sentence), (2) Contrast/Cause Clues ("yet", "despite", "because"), and (3) Root/Prefix Clues ("un-", "sub-", "inter-").',
        urduSummary:
          'ڈکشنری کے بغیر مشکل لفظ کا معنی نکالتے وقت جملے کا سیاق و سباق، متضاد اشارے اور گرامر کی قسم (verb, adjective) لازمی چیک کریں تاکہ آپ کا متبادل لفظ جملے میں بالکل فٹ بیٹھے۔',
        timeAllocationRows: [
          {
            section: 'Read 1 Sentence Before & After',
            marks: 'Prep',
            timeBudget: '20 sec',
            targetPace: 'Spot contrast or cause clue',
          },
          {
            section: 'Part-of-Speech Swap Test',
            marks: '1–2 Marks',
            timeBudget: '40 sec',
            targetPace: 'Verify same tense & grammar slot',
          },
        ],
        microCheck: {
          questionText:
            'Sentence: "Though the harbour siren fell silent, a fretful murmur persisted along the seawall." Which synonym passes the Part-of-Speech Swap Test for "fretful"?',
          options: [
            'Very loud cheering',
            'Anxiety (noun)',
            'Restless / uneasy / anxious (adjective)',
          ],
          correctAnswer: 'Restless / uneasy / anxious (adjective)',
          examinerExplanation:
            'Matches both the uneasy tone and the adjective slot directly before "murmur".',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how exact part-of-speech and contextual tone secure effortless vocabulary marks.',
        pairs: [
          {
            id: 'ob2-l6-c1',
            label: 'Avoiding Root-Word Circularity',
            weakBandLabel: 'Band 0 (0/1) — Circular Root Copy',
            weakScript:
              '"Unrelenting" means it was not relenting at all.',
            targetBandLabel: 'Band 5 (1/1) — Clean Contextual Synonym',
            targetScript:
              'Continuous / nonstop / refusing to ease or weaken.',
            examinerAnnotation:
              'Zero root-word repetition; exact match for storm wind context.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-c2',
            label: 'Contextual Sense Over Generic Meaning',
            weakBandLabel: 'Band 0 (0/1) — Wrong Contextual Sense',
            weakScript:
              '"Seasoned" means covered in salt and pepper spices.',
            targetBandLabel: 'Band 5 (1/1) — Exact Maritime Context',
            targetScript:
              'Experienced / hardened by many years at sea.',
            examinerAnnotation:
              'Applies to "seasoned boatmen", not food — context always rules.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-c3',
            label: 'Preserving Intensity Register',
            weakBandLabel: 'Band 1 (0/1) — Too Weak',
            weakScript:
              '"Submerged" means slightly wet.',
            targetBandLabel: 'Band 5 (1/1) — Exact Intensity',
            targetScript:
              'Completely covered / buried underwater.',
            examinerAnnotation:
              'Captures full immersion rather than light dampness.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Use surrounding syntax and contrast clues to choose the exact 1-mark meaning.',
        items: [
          {
            id: 'ob2-l6-t1',
            stimulusLine:
              'Sentence: "Where concrete embankments cracked under the surge, the gnarled mangrove roots stayed steadfast."',
            questionText:
              'What does "steadfast" mean in this contrast sentence?',
            options: [
              'Firm, immovable, and unyielding.',
              'Rapidly floating downstream.',
              'Brightly painted and decorative.',
            ],
            correctAnswer: 'Firm, immovable, and unyielding.',
            explanation:
              '"Where concrete cracked..." sets up an exact contrast with remaining firm.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-t2',
            stimulusLine:
              'Sentence: "He gave a cursory glance at the barometer before returning to his tea, missing the sudden plunge."',
            questionText: 'What does "cursory" mean here?',
            options: [
              'Painstakingly thorough.',
              'Hasty, brief, and superficial.',
              'Furious and shouting loudly.',
            ],
            correctAnswer: 'Hasty, brief, and superficial.',
            explanation:
              'Missing the sudden plunge reveals the glance was quick and careless.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-t3',
            stimulusLine:
              'Sentence: "A lull settled over the creek for ten eerie minutes before the second squall struck."',
            questionText: 'What does "lull" mean in context?',
            options: [
              'A deafening thunderclap.',
              'A wooden fishing vessel.',
              'A temporary pause or brief calm.',
            ],
            correctAnswer: 'A temporary pause or brief calm.',
            explanation:
              '"For ten minutes before the second squall" confirms a short break in the storm.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-t4',
            stimulusLine:
              'Question asks for "one word or short phrase explaining ‘resilient’ (adjective)".',
            questionText: 'Which reply fits the swap test cleanly?',
            options: [
              'Able to recover quickly / tough and flexible under strain.',
              'Resilience describes why hardy coastal mangrove roots remain helpful during severe monsoon surges.',
              'Very green and leafy.',
            ],
            correctAnswer:
              'Able to recover quickly / tough and flexible under strain.',
            explanation:
              'Adjectival phrase fits directly into the original sentence with exact sense.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section A · Contextual Vocabulary Deduction (R1 / R4)',
        examConditionLabel: '10 Marks · Zero-Dictionary Context Deduction',
        passageTitle: 'Cyclone Watch Along the Indus Delta Mangroves',
        passageIntro:
          'Marine biologist Daniyal joins seasoned boatmen near Keti Bandar as an Arabian Sea cyclone tests the delta’s restored mangrove barrier.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'By mid-afternoon the Arabian Sea had lost its familiar turquoise sheen, turning a bruised, pewter grey as outer cyclone bands brushed the lower Sindh coast and scattered coastal gulls inland. Inside the timber jetty shed, younger volunteers gave only a cursory glance at the wall barometer before stacking dry ropes and charging torches, missing how sharply the brass needle had dipped since noon. Only veteran fisherman Haji Suleman paused beside the glass dial, his weathered eyebrows drawing together as he calmly ordered every wooden launch double-moored before dusk.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'Beyond the village creek stretched four kilometres of restored grey mangroves planted patiently by coastal schoolchildren and forest rangers over the previous decade. Where bare tidal mudflats once offered no obstacle whatsoever to seasonal king tides, dense tangles of gnarled aerial roots now formed a natural living lattice along the entire waterline. Daniyal checked his tide gauge beside the outer mud channel, knowing the coming midnight surge would offer an unforgiving real-world examination of ten years of quiet community toil.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'At nine o’clock an unrelenting southeasterly gale slammed into the outer sandbars, hurling cold salt spray sideways across the lantern beams like stinging gravel. Along the neighbouring hamlet where commercial developers had cleared coastal trees for open shrimp ponds, rigid concrete retaining walls cracked under the relentless pounding and waist-high seawater submerged the courtyard paths within forty minutes. Back at Keti Bandar, however, the wide mangrove belt absorbed the first ferocious crests, breaking solid walls of surf into foaming, manageable rivulets before they reached the embankment.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Around midnight an uncanny lull descended over the creek for nearly fifteen tense minutes. The howling ceased so abruptly that Daniyal could hear torn palm fronds dripping against the corrugated roof and the fretful murmur of coastal families listening closely to battery weather radios indoors. Haji Suleman warned the younger volunteers not to step back onto the slippery timber jetty during the pause, explaining from forty years at sea that a cyclone’s false calm often precedes an even harsher wind reversal.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Sure enough, the second spiral band struck from the southwest with renewed fury, bending young mangrove saplings nearly horizontal until their leafy crowns grazed the churning mud. Yet unlike rigid brick and concrete barriers that snapped abruptly once stressed past their structural limit, the resilient living stems bowed smoothly with the gusts and sprang upright as each wave receded, their interwoven roots holding the coastal silt steadfast beneath the village embankment.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'When pale morning light broke across the quietening delta, tangled reed debris littered the lower branches, yet not a single timber boat shed or schoolroom along the forested shoreline had collapsed. Walking beside Haji Suleman over the damp mudflats, Daniyal watched tiny fiddler crabs already re-emerging from burrows beneath the intact roots—vivid proof that restored living ecosystems protect vulnerable coasts far more durably than hurried slabs of poured concrete.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l6-q1',
            code: 'Q1(a)',
            targetParagraphs: [1],
            maxMarks: 2,
            questionType: 'vocab_context',
            requiresOwnWords: true,
            commandBadge: '2 marks · Vocabulary in Context (¶1)',
            questionText:
              'Using your own words, explain the contextual meaning of (i) "cursory" and (ii) "weathered" in Paragraph 1.',
            pointAnchors: [
              {
                id: 'p-cursory',
                label: 'cursory = brief, hurried, or superficial',
                keywordGroups: [['brief'], ['hasty'], ['hurried'], ['quick'], ['superficial'], ['casual'], ['careless']],
              },
              {
                id: 'p-weathered',
                label: 'weathered = tanned / lined / hardened by long exposure to sun, sea, and wind',
                keywordGroups: [['sun'], ['aged'], ['lined'], ['wrinkl'], ['worn'], ['harden'], ['tanned'], ['exposure'], ['experienc']],
              },
            ],
            modelAnswer:
              '(i) "Cursory" means hasty and superficial; (ii) "weathered" means lined and hardened by years of outdoor exposure to sun and sea wind.',
            examinerNote:
              '1 mark per accurate contextual definition matching adjective part of speech.',
          },
          {
            id: 'ob2-l6-q2',
            code: 'Q1(b)',
            targetParagraphs: [3],
            maxMarks: 2,
            questionType: 'vocab_context',
            requiresOwnWords: true,
            commandBadge: '2 marks · Vocabulary in Context (¶3)',
            questionText:
              'Using your own words, explain the meaning of (i) "unrelenting" and (ii) "submerged" as used in Paragraph 3.',
            pointAnchors: [
              {
                id: 'p-unrelenting',
                label: 'unrelenting = nonstop, continuous, refusing to weaken',
                keywordGroups: [['nonstop'], ['continuous'], ['constant'], ['unceasing'], ['never stop'], ['without easing'], ['merciless'], ['fierce']],
              },
              {
                id: 'p-submerged',
                label: 'submerged = completely covered / buried / flooded underwater',
                keywordGroups: [['underwater'], ['flooded'], ['covered', 'water'], ['buried', 'water'], ['sunk'], ['drowned'], ['engulf']],
              },
            ],
            modelAnswer:
              '(i) "Unrelenting" means continuous and refusing to weaken; (ii) "submerged" means completely flooded and covered underwater.',
            examinerNote:
              'Avoid repeating root "relent" or understating "submerged" as "wet".',
          },
          {
            id: 'ob2-l6-q3',
            code: 'Q1(c)',
            targetParagraphs: [4],
            maxMarks: 2,
            questionType: 'vocab_context',
            requiresOwnWords: true,
            commandBadge: '2 marks · Vocabulary in Context (¶4)',
            questionText:
              'Using your own words, give the meaning of (i) "lull" and (ii) "fretful" in Paragraph 4.',
            pointAnchors: [
              {
                id: 'p-lull',
                label: 'lull = temporary pause / brief quiet break in the storm',
                keywordGroups: [['pause'], ['calm'], ['quiet', 'break'], ['temporary', 'stop'], ['interval'], ['stillness']],
              },
              {
                id: 'p-fretful',
                label: 'fretful = anxious, uneasy, restless, worried',
                keywordGroups: [['anxious'], ['uneasy'], ['worried'], ['restless'], ['nervous'], ['tense'], ['agitated']],
              },
            ],
            modelAnswer:
              '(i) "Lull" means a brief, temporary calm in the storm; (ii) "fretful" means anxious and uneasy.',
            examinerNote:
              '1 mark per accurate contextual definition.',
          },
          {
            id: 'ob2-l6-q4',
            code: 'Q1(d)',
            targetParagraphs: [5],
            maxMarks: 2,
            questionType: 'vocab_context',
            requiresOwnWords: true,
            commandBadge: '2 marks · Contrast Deduction (¶5)',
            questionText:
              'Using contrast clues in Paragraph 5, explain the meaning of (i) "resilient" and (ii) "steadfast".',
            pointAnchors: [
              {
                id: 'p-resilient',
                label: 'resilient = flexible / able to bend under pressure and spring back without breaking',
                keywordGroups: [['flexib'], ['recover'], ['bounce back'], ['spring back'], ['withstand'], ['tough'], ['adapt']],
              },
              {
                id: 'p-steadfast',
                label: 'steadfast = firm, immovable, holding securely in place',
                keywordGroups: [['firm'], ['immovable'], ['secure'], ['steady'], ['unwavering'], ['unyielding'], ['fixed']],
              },
            ],
            modelAnswer:
              '(i) "Resilient" means flexible enough to withstand strain and spring back undamaged; (ii) "steadfast" means held firmly and immovably in place.',
            examinerNote:
              'Directly uses contrast with "rigid brick barriers that snapped".',
          },
          {
            id: 'ob2-l6-q5',
            code: 'Q1(e)',
            targetParagraphs: [5, 6],
            maxMarks: 2,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '2 marks · Own Words Deduction (¶5–¶6)',
            questionText:
              'Using your own words, explain why mangroves outperformed concrete barriers during the storm.',
            pointAnchors: [
              {
                id: 'p-bend-not-snap',
                label: 'Mangroves flexed with strong gusts instead of shattering rigidly',
                keywordGroups: [['flex'], ['bend'], ['yield'], ['sway'], ['elastic'], ['did not snap'], ['absor']],
              },
              {
                id: 'p-hold-soil',
                label: 'Tangled roots anchored the coastal mud and softened incoming waves',
                keywordGroups: [['root'], ['anchor'], ['soil'], ['mud'], ['soften', 'wave'], ['slow', 'wave'], ['protect']],
              },
            ],
            modelAnswer:
              'Rather than snapping under rigid force like concrete walls, the young trees bent flexibly with the wind while their intertwined roots anchored the coastal mud and weakened incoming waves.',
            examinerNote:
              '1 mark for flexible bending + 1 mark for root anchorage/wave softening.',
          },
        ],
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud which surrounding clue in Paragraph 5 reveals the meaning of "resilient" without a dictionary.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Zero-Dictionary Context Deduction',
        examConditionLabel: '10 Marks · Vocabulary & Own Words',
        targetMinWords: 45,
        targetMaxWords: 100,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Cyclone Watch',
        stimulusText:
          'Unlike rigid brick barriers that snapped once stressed past their limit, the resilient stems bowed with the gusts and sprang upright as each wave receded.',
        taskInstruction:
          'Define "resilient" and "cursory" in context and explain the contrast between mangroves and brick walls.',
        requiredContentAnchors: ['flexible', 'hasty', 'bend'],
        modelResponseTitle: 'A* Context Deduction Reference',
        modelResponseText:
          '"Resilient" means flexible and able to recover without breaking, while "cursory" means hasty and superficial. Whereas rigid walls shattered under wave force, mangroves bent with the wind and protected the bank.',
        spokenDefenseQuestion:
          'Explain aloud how the swap test verifies your part of speech.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l6-r1',
            questionText:
              'Why does explaining "seasoned boatmen" as "flavoured with spices" earn 0 marks?',
            options: [
              'Paper 1 vocabulary items credit only the exact sense used inside the passage context ("experienced").',
              'Culinary spice definitions belong exclusively to informal domestic idioms rather than formal British exam registers.',
              'Boatmen cannot cook.',
              'Adjectives cannot be defined in Paper 1.',
            ],
            correctAnswer:
              'Paper 1 vocabulary items credit only the exact sense used inside the passage context ("experienced").',
            explanation:
              'Context always governs dictionary polysemy.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l6-r2',
            questionText:
              'How does the Part-of-Speech Swap Test protect your 1-mark vocabulary score?',
            options: [
              'It replaces reading the passage.',
              'Plugging your replacement back into the sentence ensures your synonym matches the original word’s grammar role and intensity.',
              'It guarantees your answer is over 40 words.',
              'Testing the replacement word inside the sentence lets you safely keep the original root stem with a different suffix.',
            ],
            correctAnswer:
              'Plugging your replacement back into the sentence ensures your synonym matches the original word’s grammar role and intensity.',
            explanation:
              'Matching grammar slot + tone prevents sloppy noun/adjective mismatches.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB2-L7: Full Section A 16-Mark Timed Comprehension Sprint
   * ======================================================================== */
  {
    slot: OB2_LESSON_SLOTS[6]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Paper 1 Question 1 totals exactly 16 marks across explicit retrieval (R1), own-words paraphrase locks, contextual vocabulary, and 3-mark implicit inference (R2). Completing all 16 marks accurately inside 30 minutes leaves full energy for Q2 Writer’s Effects and Q3(a) Summary.',
        pakistaniMarkLossTrap:
          'Spending 45+ minutes over-writing early 1-mark questions, then rushing the 3-mark and 4-mark own-words inference items at the end with lifted passage sentences.',
        aStarShiftRule:
          'Allocate strictly ~1.7 minutes per mark across Q1(a)–Q1(e): short concrete points for R1, full syntax swaps for Own-Words Locks, and distinct psychological motives for R2.',
        urduSummary:
          'سیکشن A کے پورے 16 نمبروں کی مشق میں ہر نمبر کے لیے تقریباً ڈیڑھ سے دو منٹ رکھیں، Own-Words سوالات میں نقل سے بچیں اور inference میں الگ الگ نکات لکھیں۔',
        timeAllocationRows: [
          {
            section: 'Initial Full Text A Read + Margin Codes',
            marks: 'Prep',
            timeBudget: '5 min',
            targetPace: 'Skim ¶1–¶6 arc once',
          },
          {
            section: 'Q1(a)–Q1(c) Explicit & Own-Words (9m)',
            marks: '9 / 16',
            timeBudget: '13 min',
            targetPace: 'Strict paragraph boundaries',
          },
          {
            section: 'Q1(d)–Q1(e) Vocab & Deep Inference (7m)',
            marks: '7 / 16',
            timeBudget: '12 min',
            targetPace: 'Distinct clues + zero lifting',
          },
        ],
        microCheck: {
          questionText:
            'In a 16-mark Section A sprint, you have spent 28 minutes and still have a 4-mark inference item left. What is the strongest tactical move?',
          options: [
            'Write four crisp, clearly separated inferred points anchored to the target paragraph within 4 minutes and move cleanly to Q2.',
            'Spend an extra twenty minutes perfecting every two-mark Q1 phrasing even if that cuts deeply into Q2 Writer’s Effects time.',
            'Copy four sentences straight from the passage.',
          ],
          correctAnswer:
            'Write four crisp, clearly separated inferred points anchored to the target paragraph within 4 minutes and move cleanly to Q2.',
          examinerExplanation:
            'Protecting your Q2 and Q3 time budgets while writing concise distinct points maximizes total Paper 1 marks.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Review full-sprint discipline across explicit, own-words, and inference sub-questions.',
        pairs: [
          {
            id: 'ob2-l7-c1',
            label: 'Fast 2-Mark Explicit Precision',
            weakBandLabel: 'Band 2 (1/2) — Over-Written Single Idea',
            weakScript:
              'The junction looked deserted because nobody came to catch trains there anymore and the timetable boards were empty.',
            targetBandLabel: 'Band 5 (2/2) — Two Crisp Visual Clues',
            targetScript:
              'Wild mustard weeds sprouted through the platform flagstones, and the signal lever house stood padlocked with rust.',
            examinerAnnotation:
              'Two concrete visual details in 18 words instead of bloated paraphrase.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l7-c2',
            label: 'Clean 3-Mark Own-Words Synthesis',
            weakBandLabel: 'Band 1 (0/3) — Verbatim Copy',
            weakScript:
              'The retired stationmaster refused to let silence claim the brass bell or allow vandals to pry loose the cedar benches.',
            targetBandLabel: 'Band 5 (3/3) — Full Paraphrase Lock Pass',
            targetScript:
              'The former railway official remained determined to preserve the station’s dignity by keeping its traditional bell maintained and protecting the wooden seating from trespassers.',
            examinerAnnotation:
              'Zero 4-word lift while capturing every distinct strand.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l7-c3',
            label: 'Layered 4-Mark Character Inference',
            weakBandLabel: 'Band 2 (1/4) — Surface Retelling',
            weakScript:
              'The boy returned with his notebook because he liked drawing old trains.',
            targetBandLabel: 'Band 5 (4/4) — Multi-Layered R2 Proof',
            targetScript:
              'Returning daily shows genuine curiosity overcoming teenage impatience; listening quietly reveals growing respect for the elder’s memory; recording measurements hints he plans to preserve the station’s architectural history rather than view it merely as ruins.',
            examinerAnnotation:
              'Four separate inferred facets clearly distinguished.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Rapidly verify four full-sprint tactical decisions before entering the 16-mark workbench.',
        items: [
          {
            id: 'ob2-l7-t1',
            stimulusLine:
              'You encounter a 3-mark "Using your own words" question halfway through Q1.',
            questionText: 'What check prevents losing all 3 marks?',
            options: [
              'Craft a single elevated sentence explaining one key textual idea with advanced multi-syllable vocabulary and formal connectives.',
              'Verify no 4 consecutive content words match the target paragraph and verify 3 distinct ideas are covered.',
              'Put quotation marks around copied passage sentences.',
            ],
            correctAnswer:
              'Verify no 4 consecutive content words match the target paragraph and verify 3 distinct ideas are covered.',
            explanation:
              'Both distinct-point count AND own-words independence are audited.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob2-l7-t2',
            stimulusLine:
              'Q1(d) is worth 4 marks across Paragraphs 5 and 6.',
            questionText: 'How many distinct mark-scheme points should you aim to state?',
            options: [
              'Two textual points expanded across long atmospheric paragraphs with rich figurative phrasing.',
              '1 broad theme statement.',
              'At least 4 clear, non-overlapping points drawn across both named paragraphs.',
            ],
            correctAnswer:
              'At least 4 clear, non-overlapping points drawn across both named paragraphs.',
            explanation:
              'Matching mark count to distinct ideas defeats EG-OB-09.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l7-t3',
            stimulusLine:
              'A 2-mark explicit question does NOT say "Using your own words".',
            questionText: 'What is the smartest time-saving tactic?',
            options: [
              'Give concise, accurate textual points directly without spending 5 minutes inventing ornate synonyms.',
              'Compose a thorough 150-word continuous narrative recap covering every background twist from Paragraphs 1 through 5.',
              'Skip it and move to Q3.',
            ],
            correctAnswer:
              'Give concise, accurate textual points directly without spending 5 minutes inventing ornate synonyms.',
            explanation:
              'Save paraphrase effort for explicit "Using your own words" items while keeping R1 answers tight.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l7-t4',
            stimulusLine:
              'Target finish time for the full 16-mark Q1 sprint.',
            questionText: 'Why must Q1 finish inside ~30 minutes on Cambridge 1123?',
            options: [
              'Because Q1 counts for only 10% of Paper 1.',
              'So you preserve ~20 min for Q2 (9m), ~45 min for Q3a Summary (20m), and ~15 min for Q3b (5m).',
              'Because exam invigilators strictly collect Section A answer booklets once thirty minutes have elapsed before handing out Section B.',
            ],
            correctAnswer:
              'So you preserve ~20 min for Q2 (9m), ~45 min for Q3a Summary (20m), and ~15 min for Q3b (5m).',
            explanation:
              'Balanced pacing protects the 25 high-value marks in Section B.',
            errorGenomeId: 'EG-OB-09',
          },
        ],
      },
      paper1Studio: {
        mode: 'comprehension_and_attitude',
        paperLabel: 'Paper 1 Section A · Full 16-Mark Timed Comprehension Sprint (1123 / 0500)',
        examConditionLabel: '16 Marks · Exam-Length Text A (R1 + Own-Words + Vocab + R2)',
        passageTitle: 'Twilight Signals at Kotri Branch Junction',
        passageIntro:
          'Teenage commuter Hamza misses the last express bus home and takes shelter at a decommissioned branch railway junction tended by retired stationmaster Bashir.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'When the evening coach to Hyderabad rattled past the crossroads without slowing, Hamza slung his backpack higher and turned down the gravel lane toward the old Kotri branch junction. Passenger trains had stopped calling here eleven years ago after the highway bypass opened, yet the brick booking hall remained stubbornly upright amid encroaching acacia scrub. Wild yellow mustard forced its way through cracks along the sandstone platform, and a rusted padlock hung across the wooden signal-lever box.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'Hamza had expected bats and shattered glass, so he froze beside the drinking trough when the warm hiss of a paraffin lamp drifted from the ticket alcove. Inside, a frail white-bearded man in a neatly pressed grey waistcoat was polishing a heavy brass platform bell with chalk powder and a flannel rag. Beside his chair stood a neat stack of cloth-bound dispatch ledgers dating back to 1968, each spine mended with linen tape.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: '“Express bus left early again?” the old man asked without looking up, gesturing toward a cedar bench swept clean of dust. He introduced himself as Bashir, forty-two years a stationmaster before his pension papers arrived. Though the railway board had closed the post, Bashir still walked two kilometres every dusk to wind the enamel wall clock, clear thorny branches from the gutter spouts, and deter scrap collectors from prying loose the cast-iron lamp brackets.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'At first Hamza checked his phone battery restlessly, mildly bewildered that anyone would squander retirement evenings sweeping a platform no locomotive would ever visit again. When he said as much—more bluntly than he intended—Bashir’s cloth paused against the brass rim for only a heartbeat. “A place does not become worthless merely because traffic chooses a faster road,” Bashir replied quietly, opening a 1974 flood ledger where cramped ink entries recorded three hundred villagers sheltered overnight inside the goods shed.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Ashamed of his haste, Hamza tucked his phone into his coat pocket and leaned closer over the yellowed pages. In crisp columns, Bashir’s younger handwriting listed emergency grain wagons, newborn babies delivered during monsoon washouts, and timetables kept steady through blackouts. Slowly, the empty sandstone yard outside stopped looking like forgotten masonry and began resembling a quiet theatre pausing between acts.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Before his father’s pickup headlights finally swept up the gravel lane an hour later, Hamza asked permission to return on Sunday with his sketching ruler and camera. Bashir did not smile broadly, yet he handed the boy a spare brass key tag stamped with the junction’s three-letter code and remarked that the east arch looked finest when morning light slanted across the bricks. Driving away into the dark, Hamza kept the warm metal disc closed inside his fist, already planning how to interview every elder who remembered the branch line’s bell.',
          },
        ],
        comprehensionQuestions: [
          {
            id: 'ob2-l7-q1',
            code: 'Q1(a)',
            targetParagraphs: [1],
            maxMarks: 3,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '3 marks · Explicit R1 (¶1)',
            questionText:
              'From Paragraph 1, state (i) why passenger trains stopped calling at the junction and (ii) two physical signs that the station is no longer active.',
            pointAnchors: [
              {
                id: 'p-highway-bypass',
                label: 'Opening of the highway bypass',
                keywordGroups: [['highway'], ['bypass']],
              },
              {
                id: 'p-mustard-weeds',
                label: 'Wild mustard / acacia weeds growing through platform cracks',
                keywordGroups: [['mustard'], ['weed'], ['acacia'], ['scrub']],
              },
              {
                id: 'p-rusted-padlock',
                label: 'Rusted padlock across the signal-lever box',
                keywordGroups: [['padlock'], ['rusted'], ['signal']],
              },
            ],
            modelAnswer:
              'Passenger trains stopped after the highway bypass opened. Signs of disuse include wild mustard growing through cracks in the sandstone platform and a rusted padlock on the signal-lever box.',
            examinerNote:
              '1 mark for bypass + 2 marks for two distinct signs of disuse from ¶1.',
          },
          {
            id: 'ob2-l7-q2',
            code: 'Q1(b)',
            targetParagraphs: [2, 3],
            maxMarks: 3,
            questionType: 'explicit_r1',
            requiresOwnWords: false,
            commandBadge: '3 marks · Explicit R1 (¶3)',
            questionText:
              'From Paragraph 3, give three specific maintenance tasks Bashir still performs at dusk despite being retired.',
            pointAnchors: [
              {
                id: 'p-wind-clock',
                label: 'Winds the enamel wall clock',
                keywordGroups: [['clock']],
              },
              {
                id: 'p-clear-gutters',
                label: 'Clears thorny branches from the gutter spouts',
                keywordGroups: [['gutter'], ['branch'], ['spout']],
              },
              {
                id: 'p-deter-scrap',
                label: 'Deters scrap collectors from stealing cast-iron lamp brackets',
                keywordGroups: [['scrap'], ['bracket'], ['steal'], ['deter']],
              },
            ],
            modelAnswer:
              'Every dusk Bashir winds the wall clock, clears thorny branches from the gutters, and stops scrap collectors from prying off the cast-iron lamp brackets.',
            examinerNote:
              '1 mark per concrete task from ¶3.',
          },
          {
            id: 'ob2-l7-q3',
            code: 'Q1(c)',
            targetParagraphs: [4],
            maxMarks: 3,
            questionType: 'own_words_r1_r2',
            requiresOwnWords: true,
            commandBadge: '3 marks · Own Words Required (¶4)',
            questionText:
              'Using your own words, explain (i) Hamza’s initial reaction to Bashir’s routine and (ii) what Bashir’s brief pause and reply reveal about his feelings.',
            pointAnchors: [
              {
                id: 'p-hamza-puzzled',
                label: 'Hamza felt impatient and puzzled that Bashir was wasting free time on an unused stop',
                keywordGroups: [
                  ['impatient'],
                  ['puzzl'],
                  ['confus'],
                  ['wast'],
                  ['pointless'],
                  ['futile'],
                ],
              },
              {
                id: 'p-bashir-stung',
                label: 'The brief pause shows Bashir felt momentarily hurt / stung yet stayed dignified',
                keywordGroups: [
                  ['hurt'],
                  ['stung'],
                  ['offend'],
                  ['digni'],
                  ['restrained'],
                  ['calm'],
                  ['composure'],
                ],
              },
              {
                id: 'p-value-beyond-traffic',
                label: 'Bashir believes human history and shelter matter even after modern routes move on',
                keywordGroups: [
                  ['history'],
                  ['memory'],
                  ['community'],
                  ['human'],
                  ['meaning'],
                  ['value', 'remain'],
                  ['shelter'],
                ],
              },
            ],
            modelAnswer:
              'Initially Hamza felt impatient and puzzled that Bashir would waste retirement hours maintaining an empty stop. Bashir’s brief pause shows quiet hurt handled with calm dignity, while his answer proves he believes a building’s community history still holds deep value even after faster roads divert commuters.',
            examinerNote:
              'Paraphrases "mildly bewildered / squander", "paused for only a heartbeat", and "worthless merely because traffic chooses a faster road".',
          },
          {
            id: 'ob2-l7-q4',
            code: 'Q1(d)',
            targetParagraphs: [4, 5],
            maxMarks: 3,
            questionType: 'vocab_context',
            requiresOwnWords: true,
            commandBadge: '3 marks · Context & Own Words (¶4–¶5)',
            questionText:
              'Using your own words, explain (i) the meaning of "squander" (¶4), (ii) why Hamza put his phone away (¶5), and (iii) what "a quiet theatre pausing between acts" implies about his changed perception (¶5).',
            pointAnchors: [
              {
                id: 'p-squander',
                label: 'squander = waste foolishly / throw away carelessly',
                keywordGroups: [['waste'], ['throw away'], ['spend foolishly']],
              },
              {
                id: 'p-remorse-respect',
                label: 'Felt embarrassed by his rudeness and wanted to give Bashir respectful full attention',
                keywordGroups: [['embarrass'], ['asham'], ['regret'], ['respect'], ['attention'], ['apolog']],
              },
              {
                id: 'p-living-story',
                label: 'Now sees the station as rich with living human stories rather than dead ruins',
                keywordGroups: [['living'], ['stories'], ['drama'], ['alive'], ['ruin'], ['meaningful'], ['waiting']],
              },
            ],
            modelAnswer:
              '"Squander" means to waste carelessly. Hamza pocketed his phone because he felt embarrassed by his blunt remark and wished to give Bashir genuine attention, realizing the yard was rich with living human stories rather than mere abandoned ruins.',
            examinerNote:
              '1 mark per distinct element in own words.',
          },
          {
            id: 'ob2-l7-q5',
            code: 'Q1(e)',
            targetParagraphs: [6],
            maxMarks: 4,
            questionType: 'implicit_r2',
            requiresOwnWords: false,
            commandBadge: '4 marks · Deep Inference R2 (¶6)',
            questionText:
              'What four things do Bashir’s gift and Hamza’s parting thoughts in Paragraph 6 reveal about the bond formed between them?',
            pointAnchors: [
              {
                id: 'p-bashir-trust',
                label: 'Giving the brass key tag shows Bashir quietly trusts Hamza as a worthy successor/custodian',
                keywordGroups: [['trust'], ['custodian'], ['successor'], ['welcome'], ['accept'], ['token'], ['key tag']],
              },
              {
                id: 'p-bashir-restraint',
                label: 'Not smiling broadly shows Bashir expresses deep emotion with understated reserve / quiet pride',
                keywordGroups: [['understated'], ['reserve'], ['quiet', 'pride'], ['restrained'], ['modest'], ['moved']],
              },
              {
                id: 'p-hamza-treasured',
                label: 'Holding the warm metal disc tightly in his fist shows Hamza treasures the responsibility',
                keywordGroups: [['treasur'], ['cherish'], ['responsib'], ['meaning'], ['proud'], ['clutch'], ['fist']],
              },
              {
                id: 'p-preserve-oral-history',
                label: 'Planning to sketch and interview elders proves Hamza intends to preserve the junction’s living heritage',
                keywordGroups: [['interview'], ['elder'], ['preserve'], ['document'], ['heritage'], ['history'], ['record']],
              },
            ],
            modelAnswer:
              'Handing over the brass key tag shows Bashir quietly trusts Hamza as a custodian of the station, while his restrained expression reflects understated pride. Clenching the warm disc inside his fist reveals how deeply Hamza values that trust, and planning to interview local elders proves he is committed to preserving the junction’s living heritage.',
            examinerNote:
              '4 distinct inferred points across Bashir’s gesture and Hamza’s transformation.',
          },
        ],
        spokenDefenseQuestion:
          'In 30 seconds, explain aloud how Hamza’s attitude toward the junction shifts from Paragraph 4 to Paragraph 6, citing two clues.',
      },
      timedScriptStudio: {
        taskKind: 'explicit_implicit_own_words',
        taskTitle: 'Section A 16-Mark Sprint Check',
        examConditionLabel: '16 Marks · Full Section A Pacing',
        targetMinWords: 60,
        targetMaxWords: 130,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Twilight Signals',
        stimulusText:
          'Bashir did not smile broadly, yet he handed the boy a spare brass key tag stamped with the junction’s three-letter code.',
        taskInstruction:
          'Explain what Bashir’s gift and Hamza’s reaction reveal about their new bond.',
        requiredContentAnchors: ['trust', 'heritage', 'restrained'],
        modelResponseTitle: 'A* Section A Inference Reference',
        modelResponseText:
          'Bashir’s restrained expression masks quiet pride as he entrusts the brass key tag to Hamza, who clutches it tightly and plans to interview local elders to preserve the junction’s living heritage.',
        spokenDefenseQuestion:
          'Explain aloud how you budgeted 30 minutes across the 16 marks.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob2-l7-r1',
            questionText:
              'What is the ideal total time budget for a full 16-mark Cambridge 1123 Q1 sprint (including reading Text A)?',
            options: [
              'Approximately 65 minutes so every short comprehension answer can run half a page with full supporting quotations.',
              '10 minutes without reading Paragraphs 4–6.',
              '90 minutes because Section B is optional.',
              'Approximately 30–32 minutes (~1.7–2 min per mark) so Q2 and Q3 stay protected.',
            ],
            correctAnswer:
              'Approximately 30–32 minutes (~1.7–2 min per mark) so Q2 and Q3 stay protected.',
            explanation:
              'Strict pacing preserves full marks across Section A and Section B.',
            errorGenomeId: 'EG-OB-09',
          },
          {
            id: 'ob2-l7-r2',
            questionText:
              'On a 3-mark own-words item inside Q1, which error causes the steepest mark drop?',
            options: [
              'Copying 4+ consecutive content words directly from the paragraph instead of rephrasing.',
              'Writing clear, direct English without archaic idioms.',
              'Separating your three distinct paraphrased inferences cleanly with crisp transition markers inside a tight response.',
              'Checking the target paragraph number before writing.',
            ],
            correctAnswer:
              'Copying 4+ consecutive content words directly from the paragraph instead of rephrasing.',
            explanation:
              'Own-words locks strictly withhold marks on verbatim lifting.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
    },
  },
];
