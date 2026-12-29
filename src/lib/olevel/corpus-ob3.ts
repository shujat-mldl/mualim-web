import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB3 Writer's Language Effects (Q2 / Q2d) & Continuous Summary / FBISE 1/3 Précis Corpus —
 * 6 deep, exam-authentic 5-Stage lessons (`ob3-l1`..`ob3-l6`) with numbered [¶1]–[¶5]/[¶6]
 * passages (>=465 words each), 3-Step Connotation Zoom workbenches, and true Examiner
 * Word-Ceiling Cutoff physics (<=150w Cambridge 1123, <=95w FBISE 1/3 Précis + Title).
 */

const BRIDGE_CLAIM = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l1',
  coreUnitNumber: 19,
  coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
  prerequisiteSkillLabel: 'Claim & Evidence Tracking',
} as const;

const BRIDGE_SUMMARY = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l4',
  coreUnitNumber: 19,
  coreLessonTitle: 'Writing Concise Objective Summaries',
  prerequisiteSkillLabel: 'Objective Summary Compression',
} as const;

export const OB3_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob3-l1',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 1,
    title: 'Selecting High-Yield 2–4 Word Quotes for Q2 Writer’s Effects',
    summary:
      'Spot loaded verbs, sensory contrasts, and figurative anchors instead of quoting full flat sentences.',
    deliveryWave: 2,
    estimatedTotalMin: 30,
    targetAos: ['R4_writers_effects'],
    errorGenomeFocus: ['EG-OB-03'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob3-l2',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 2,
    title: 'Connotation Chains: Atmosphere, Suspense & Character Vulnerability',
    summary:
      'Build 3-layer Meaning -> Connotation -> Reader Effect paragraphs scoring 8–9/9 on 1123 Q2.',
    deliveryWave: 2,
    estimatedTotalMin: 32,
    targetAos: ['R4_writers_effects'],
    errorGenomeFocus: ['EG-OB-03', 'EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob3-l3',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 3,
    title: 'IGCSE 0500 Q2(d) Dual-Paragraph Overview + 6-Image Synthesis',
    summary:
      'Deliver crisp paragraph overviews plus 6 precise image analyses within 24 minutes.',
    deliveryWave: 2,
    estimatedTotalMin: 35,
    targetAos: ['R4_writers_effects'],
    errorGenomeFocus: ['EG-OB-03'],
    trackRelevance: ['igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob3-l4',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 4,
    title: 'Text B 10-Point Extraction & Distractor/Example Filtering (R5)',
    summary:
      'Separate scoreable general points from statistics, anecdotes, and repeated examples.',
    deliveryWave: 2,
    estimatedTotalMin: 30,
    targetAos: ['R5_summary_selection'],
    errorGenomeFocus: ['EG-OB-02', 'EG-OB-11'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510'],
    coreUnitBridges: [BRIDGE_SUMMARY],
    contentStatus: 'authored',
  },
  {
    id: 'ob3-l5',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 5,
    title: 'Cohesive Continuous Prose Synthesis Under the 150-Word Cutoff',
    summary:
      'Merge 10–12 points smoothly using participial clauses and transitions inside 135–145 words.',
    deliveryWave: 2,
    estimatedTotalMin: 34,
    targetAos: [
      'R5_summary_selection',
      'W2_organize_structure',
      'W3_vocab_sentence_range',
    ],
    errorGenomeFocus: ['EG-OB-02', 'EG-OB-01'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'igcse_0510'],
    coreUnitBridges: [BRIDGE_SUMMARY],
    contentStatus: 'authored',
  },
  {
    id: 'ob3-l6',
    moduleId: 'ob3',
    moduleCode: 'OB3',
    orderIndex: 6,
    title: 'FBISE / BISE 1/3 Précis & Suitable Title Mastery',
    summary:
      'Compress 240–300 word unseen board passages into exact 1/3 third-person précis with crisp titles.',
    deliveryWave: 2,
    estimatedTotalMin: 30,
    targetAos: ['BOARD_slo_precis_translation', 'R5_summary_selection'],
    errorGenomeFocus: ['EG-OB-02', 'EG-OB-11'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_SUMMARY],
    contentStatus: 'authored',
  },
];

export const OB3_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB3-L1: Selecting High-Yield 2–4 Word Quotes for Q2 Writer's Effects (R4)
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Q2 (9 marks) and IGCSE 0500 Q2(d) (15 marks) are won or lost BEFORE you write your first sentence: if you pick flat factual plot statements ("he walked to the pier") or copy 15-word full sentences, even great grammar caps at Band 2. High-yield quotes are tight 2–4 word sensory or kinetic clusters packed with connotations.',
        pakistaniMarkLossTrap:
          'Quoting entire two-line sentences, naming "this is a metaphor/personification", and finishing with the banned academy phrase "creates a vivid picture in the reader’s mind and makes the reader want to read on."',
        aStarShiftRule:
          'Hunt exclusively for 2–4 word power anchors (violent verbs, sensory contrasts, uncanny adjectives), reject flat plot facts, and unpack Meaning -> Connotation -> Exact Reader Emotion.',
        urduSummary:
          'Q2 Writer’s Effects میں پورا جملہ نقل کرنے کے بجائے صرف 2 سے 4 طاقتور الفاظ چنیں، پھر ان کا لغوی مفہوم، گہرے اشارے (connotations) اور قاری پر جذباتی اثر بیان کریں۔',
        timeAllocationRows: [
          {
            section: 'Scan Spotlight Paragraphs & Pick 3 Micro-Quotes',
            marks: 'Prep',
            timeBudget: '3 min',
            targetPace: 'Reject flat literal plot lines',
          },
          {
            section: '1-Sentence Overarching Atmosphere Overview',
            marks: '1–2 / 9',
            timeBudget: '2 min',
            targetPace: 'Name exact mood / shift',
          },
          {
            section: '3-Step Zoom Across 3 Chosen Micro-Quotes',
            marks: '7–8 / 9',
            timeBudget: '13 min',
            targetPace: '~4 min per quote chain',
          },
        ],
        microCheck: {
          questionText:
            'Which quote from a storm passage yields the highest Q2 Writer’s Effects marks?',
          options: [
            '"clawed at the pilings"',
            '"rain fell from the sky for two hours"',
            '"the boat was parked beside the concrete pier at 7 p.m."',
          ],
          correctAnswer: '"clawed at the pilings"',
          examinerExplanation:
            'The predatory verb "clawed" packs animalistic violence, desperation, and menace inside 4 tight words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast flat feature-spotting against tight 2–4 word connotation zooms.',
        pairs: [
          {
            id: 'ob3-l1-c1',
            label: 'Surgical Micro-Quote vs. Full-Sentence Over-Quoting',
            weakBandLabel: 'Band 2 (3/9) — Over-Quoted + Cliché',
            weakScript:
              'The writer says "the bloated brown tide clawed hungrily at the cedar pilings while lanterns swung overhead" which is personification that creates a vivid picture in the reader’s mind.',
            targetBandLabel: 'Band 5 (9/9) — Micro-Quote + 3-Step Zoom',
            targetScript:
              'Describing how the surge "clawed hungrily" literally depicts waves scraping the wooden supports, yet its predatory animal connotations liken the estuary to a ravenous beast tearing at fragile defences, evoking claustrophobic dread.',
            examinerAnnotation:
              'Isolates a 2-word verb-adverb core and traces literal -> predatory connotation -> dread.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l1-c2',
            label: 'Rejecting Flat Plot Lines',
            weakBandLabel: 'Band 1 (2/9) — Literal Fact Selected',
            weakScript:
              'The phrase "checked the brass compass" is very effective because it makes the reader want to read on.',
            targetBandLabel: 'Band 5 (9/9) — Sensory Tension Anchor',
            targetScript:
              'The image of "bruised, copper clouds" literally describes storm-heavy skies, yet "bruised" connotes physical trauma and looming violence, immersing the reader in ominous foreboding.',
            examinerAnnotation:
              'Swaps a flat plot action for a loaded sensory adjective with rich associative layers.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l1-c3',
            label: 'Replacing Banned Generic Praise',
            weakBandLabel: 'Band 2 (3/9) — Empty Cliché',
            weakScript:
              '"Strangled the lantern glow" is a strong metaphor that keeps the reader hooked.',
            targetBandLabel: 'Band 5 (9/9) — Exact Psychological Effect',
            targetScript:
              '"Strangled the lantern glow" shows thick mist dimming the dock light, while "strangled" carries suffocating violence, stripping away human safety and leaving the reader acutely anxious for the crew.',
            examinerAnnotation:
              'Replaces "keeps the reader hooked" with suffocating loss of safety and acute anxiety.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Separate high-yield figurative micro-quotes from flat literal distractors.',
        items: [
          {
            id: 'ob3-l1-t1',
            stimulusLine:
              'Extract: "At six o’clock the boatman tied a rope. Beneath the planks, black silt boiled upward in choking plumes."',
            questionText: 'Which micro-quote yields rich R4 connotation analysis?',
            options: [
              '"tied a rope"',
              '"boiled upward"',
              '"At six o’clock"',
            ],
            correctAnswer: '"boiled upward"',
            explanation:
              '"Boiled" suggests scalding volcanic turbulence and uncontrollable pressure beneath calm surfaces.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l1-t2',
            stimulusLine:
              'A student writes: "The writer uses alliteration in ‘hissing, hollow wind’ which draws the reader in."',
            questionText: 'Why does Cambridge penalize this sentence heavily?',
            options: [
              'Sound devices such as consonant alliteration and sibilance are credited exclusively under Paper 2 descriptive composition rather than Paper 1.',
              'The quote is too short.',
              'It names a device ("alliteration") and adds a banned generic cliché ("draws the reader in") with zero connotation analysis.',
            ],
            correctAnswer:
              'It names a device ("alliteration") and adds a banned generic cliché ("draws the reader in") with zero connotation analysis.',
            explanation:
              'Unpack "hissing" (serpentine menace) and "hollow" (eerie emptiness) instead.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob3-l1-t3',
            stimulusLine:
              'Quote length guideline for Q2 Writer’s Effects.',
            questionText: 'Why should quotes stay inside 2–5 words rather than 14 words?',
            options: [
              'Short quotes prove you identified the exact loaded word creating the effect instead of guessing broadly.',
              'Cambridge examiners automatically deduct two language marks whenever an embedded passage quotation contains more than a single internal comma.',
              'Long quotes are illegal in British punctuation.',
            ],
            correctAnswer:
              'Short quotes prove you identified the exact loaded word creating the effect instead of guessing broadly.',
            explanation:
              'Surgical selection signals Level 5 reading discrimination immediately.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l1-t4',
            stimulusLine:
              'Opening line of a Band 5 Q2 paragraph.',
            questionText: 'What should your very first sentence do before zooming into Quote 1?',
            options: [
              'Open by defining textbook rhetorical figures clearly so the examiner sees you understand how metaphors operate across literature.',
              'State the overarching atmosphere or impression of the spotlight extract in one crisp sentence.',
              'Retell the biography of the main character.',
            ],
            correctAnswer:
              'State the overarching atmosphere or impression of the spotlight extract in one crisp sentence.',
            explanation:
              'An overview frames all three micro-quotes into one coherent analytical argument.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
      paper1Studio: {
        mode: 'writers_effects_zoom',
        paperLabel: 'Paper 1 Section A · Q2 Writer’s Effects Quote Selection (1123 / 0500)',
        examConditionLabel: '9 Marks · 3 High-Yield Micro-Quotes + 3-Step Connotation Zoom',
        passageTitle: 'Estuary Surge Before the Monsoon Breaks',
        passageIntro:
          'At dusk near a tidal fishing creek, harbour apprentice Farhan helps secure wooden trawlers as an unusually fierce monsoon surge funnels upriver.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'All afternoon the tide clock inside the brick harbour office had ticked noticeably slower than Farhan remembered, as though the entire tidal estuary were holding its breath before a reckoning. Along the low mudbank, four freshly painted wooden trawlers sat moored beside drying nylon nets while older crewmen hoisted blue fuel drums onto raised wooden pallets behind the customs gate. Nobody along the quay expected the coastal monsoon front to reach the creek before midnight, yet a sharp metallic tang already thickened the humid evening air and drove white egrets silently into the reed beds.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            isSpotlightExtract: true,
            text: 'By seven o’clock, bruised, copper clouds pressed low across the channel mouth, turning familiar sandbanks and mangrove markers into shadowy, indistinct ridges. Farhan checked his laminated roster beside the wooden shed while the bloated brown tide clawed hungrily at the cedar pilings beneath his rubber boots. Every receding swell dragged loose river shingle backward with a dry, unsettling rattle, leaving slick ribbons of yellow froth trembling against the rusted iron mooring rings along the quay wall.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Captain Naeem shouted across the bouncing gangway for double bow lines and spare storm fenders, his voice nearly swallowed by the rising gust funneling straight through the bamboo windbreaks. Farhan hurried along the slick concrete apron, looping heavy hemp around iron cleats until his wet knuckles burned raw against the coarse braid. Two open skiffs moored carelessly by visiting inland traders slammed violently side-to-side, their pale blue paint flaking off in curling strips onto the churning brown surface.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            isSpotlightExtract: true,
            text: 'Within ten minutes, dense sea-mist rolled upriver like a closing curtain and strangled the lantern glow hanging above the stone slipway. Inside the narrow boat basin, dark silt-heavy water boiled upward around the oak rudders, lifting heavy timber hulls like weightless matchboxes before dropping them with dull wooden thuds. Captain Naeem gripped the steel rail with whitened fingers, listening intently to the anchor chains groan under the sudden dead weight of the incoming storm surge.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'When the crest finally passed thirty tense minutes later, the concrete jetty lay ankle-deep in tangled kelp, river reeds, and splintered crates, yet every single double-moored trawler remained intact inside its sheltered berth. Farhan leaned back against the soaked brick shed wall, steadying his breathing as pale moonlight broke cleanly through the torn cloud ceiling and laid a quiet silver path across the subsiding estuary water. Somewhere upstream, a lone watchman struck the brass tide bell twice to signal the all-clear.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Walking slowly back toward the harbour gate with Captain Naeem, Farhan glanced down at the cedar pilings still glistening in the pale beam of his torch. Deep pale gouges marked the timber where floating driftwood had battered the quay, silent proof of the storm’s brief fury. Inside the warm office, kettle steam fogged the glass panes while older boatmen hung dripping oilskins along wooden pegs, already discussing which nets needed mending before dawn’s calm low tide returned.',
          },
        ],
        writersEffectsSpec: {
          maxMarks: 9,
          targetParagraphNumbers: [2, 4],
          requiredQuoteCount: 3,
          overviewTargetKeywords: [
            'menac',
            'ominous',
            'hostile',
            'threat',
            'predatory',
            'overwhelm',
            'suffocat',
            'claustrophob',
            'violent',
            'helpless',
            'dread',
          ],
          overviewInstruction:
            'Write 1 crisp sentence summarizing the overall menacing, overwhelming atmosphere created across Spotlight Paragraphs [¶2] and [¶4].',
          analysisInstruction:
            'Select the 3 high-yield sensory micro-quotes (avoiding the 3 flat literal distractors!), then unpack each chosen quote through Meaning -> Connotation -> Reader Emotion.',
          quoteBank: [
            {
              id: 'q-bruised',
              paragraphNumber: 2,
              quoteText: 'bruised, copper clouds',
              isHighYield: true,
              connotationKeywords: [
                'injury',
                'trauma',
                'violence',
                'metallic',
                'ominous',
                'wounded',
                'foreboding',
                'threat',
              ],
              effectFamilyLabel: 'Visual Menace & Looming Storm',
            },
            {
              id: 'q-clawed',
              paragraphNumber: 2,
              quoteText: 'clawed hungrily',
              isHighYield: true,
              connotationKeywords: [
                'predator',
                'beast',
                'animal',
                'ravenous',
                'tearing',
                'aggressive',
                'violent',
                'devour',
              ],
              effectFamilyLabel: 'Predatory Animalistic Surge',
            },
            {
              id: 'q-roster',
              paragraphNumber: 2,
              quoteText: 'checked his laminated roster',
              isHighYield: false,
              distractorReason:
                'Flat literal routine detail with no figurative or emotional weight.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-strangled',
              paragraphNumber: 4,
              quoteText: 'strangled the lantern glow',
              isHighYield: true,
              connotationKeywords: [
                'suffocat',
                'chok',
                'murder',
                'kill',
                'darkness',
                'hostile',
                'safety',
                'claustrophob',
              ],
              effectFamilyLabel: 'Suffocating Loss of Light & Safety',
            },
            {
              id: 'q-ten-min',
              paragraphNumber: 4,
              quoteText: 'Within ten minutes',
              isHighYield: false,
              distractorReason:
                'Simple time transition — yields zero sensory connotation.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-steel-rail',
              paragraphNumber: 4,
              quoteText: 'gripped the steel rail',
              isHighYield: false,
              distractorReason:
                'Mostly literal action; far weaker than "strangled the lantern glow" or "clawed hungrily".',
              connotationKeywords: [],
              effectFamilyLabel: 'Weak Literal Distractor',
            },
          ],
          modelOverview:
            'Across Paragraphs 2 and 4, the writer builds an ominous, predatory atmosphere in which the monsoon surge overwhelms fragile human defences.',
          modelZoomAnalysis:
            'First, "bruised, copper clouds" literally describes dark storm skies, yet "bruised" connotes physical injury and looming violence, evoking heavy foreboding in the reader before rain even falls. Second, saying the tide "clawed hungrily" depicts waves scraping the wooden supports, while the predatory animal connotations liken the estuary to a ravenous beast tearing at the jetty, creating acute dread. Finally, "strangled the lantern glow" shows thick sea-mist extinguishing dock light, yet "strangled" carries suffocating aggression that strips away visibility and leaves the reader feeling claustrophobic and anxious for the crew.',
          cambridge1123Q2SubQuestions: [
            {
              id: 'ob3-l1-q2a',
              code: '2(a)',
              targetParagraphNumber: 2,
              maxMarks: 1,
              kind: 'given_quote_effect',
              givenQuote: 'bruised, copper clouds',
              questionText:
                'What does the word "bruised" in "bruised, copper clouds" suggest about the approaching storm?',
              pointAnchors: [
                {
                  id: 'p-injury-violence',
                  label:
                    'Connotes physical injury / swollen darkness / ominous looming violence',
                  keywordGroups: [
                    ['injur'],
                    ['trauma'],
                    ['violen'],
                    ['ominous'],
                    ['foreboding'],
                    ['menac'],
                    ['damage'],
                    ['threat'],
                  ],
                },
              ],
              modelAnswer:
                '"Bruised" connotes physical injury and looming violence, making the swollen clouds feel ominous and threatening before the storm even breaks.',
              examinerNote:
                '1 mark for unpacking the exact association of physical damage or ominous storm threat.',
            },
            {
              id: 'ob3-l1-q2b',
              code: '2(b)',
              targetParagraphNumber: 2,
              maxMarks: 1,
              kind: 'given_quote_effect',
              givenQuote: 'bloated brown tide',
              questionText:
                'Why does the writer describe the rising tide as "bloated" rather than simply "high"?',
              pointAnchors: [
                {
                  id: 'p-swollen-unnatural',
                  label:
                    'Suggests unnaturally swollen, grotesque, dangerously overfilled water ready to burst',
                  keywordGroups: [
                    ['swollen'],
                    ['unnatural'],
                    ['grotesque'],
                    ['overfill'],
                    ['burst'],
                    ['excess'],
                    ['distend'],
                    ['unhealthy'],
                  ],
                },
              ],
              modelAnswer:
                '"Bloated" makes the water feel unnaturally swollen, grotesque, and dangerously overfilled as though ready to burst across the harbour wall.',
              examinerNote:
                '1 mark for capturing unnatural swelling or unhealthy, bursting excess.',
            },
            {
              id: 'ob3-l1-q2c',
              code: '2(c)',
              targetParagraphNumber: 2,
              maxMarks: 2,
              kind: 'given_quote_effect',
              givenQuote: 'dry, unsettling rattle',
              questionText:
                'Give two impressions created by the phrase "dry, unsettling rattle" as the swell pulls river shingle backward.',
              pointAnchors: [
                {
                  id: 'p-harsh-sound',
                  label:
                    'Harsh, hollow, skeletal scraping sound of stones grinding back',
                  keywordGroups: [
                    ['harsh'],
                    ['skeletal'],
                    ['scrap'],
                    ['grind'],
                    ['hollow'],
                    ['sharp', 'sound'],
                    ['clatter'],
                    ['bone'],
                  ],
                },
                {
                  id: 'p-eerie-warning',
                  label:
                    'Eerie unease / nervous dread warning of the incoming surge',
                  keywordGroups: [
                    ['uneas'],
                    ['eerie'],
                    ['dread'],
                    ['warning'],
                    ['nervous'],
                    ['anxious'],
                    ['foreboding'],
                    ['tension'],
                  ],
                },
              ],
              modelAnswer:
                'First, it evokes a harsh, skeletal scraping sound as stones grind backward; second, it creates eerie unease and nervous dread warning that a violent surge is building.',
              examinerNote:
                '1 mark for auditory texture + 1 mark for psychological tension/warning.',
            },
            {
              id: 'ob3-l1-q2d',
              code: '2(d)',
              targetParagraphNumber: 4,
              maxMarks: 2,
              kind: 'given_quote_effect',
              givenQuote: 'lifting heavy timber hulls like weightless matchboxes',
              questionText:
                'Explain two effects created by comparing the timber hulls to "weightless matchboxes" in Paragraph 4.',
              pointAnchors: [
                {
                  id: 'p-surge-power',
                  label:
                    'Shows the immense, effortless power of the storm surge',
                  keywordGroups: [
                    ['immense'],
                    ['overwhelm'],
                    ['power'],
                    ['effortless'],
                    ['force'],
                    ['mighty'],
                    ['violent'],
                  ],
                },
                {
                  id: 'p-fragile-boats',
                  label:
                    'Emphasises how flimsy, fragile, and easily crushed the boats become',
                  keywordGroups: [
                    ['fragil'],
                    ['flimsy'],
                    ['crush'],
                    ['helpless'],
                    ['vulnerab'],
                    ['tiny'],
                    ['insignificant'],
                  ],
                },
              ],
              modelAnswer:
                'First, it stresses the overwhelming power of the storm surge tossing heavy boats effortlessly; second, it exposes how flimsy, fragile, and easily crushed the wooden hulls become.',
              examinerNote:
                '1 mark for nature’s overpowering force + 1 mark for human/vessel fragility.',
            },
            {
              id: 'ob3-l1-q2e',
              code: '2(e)',
              targetParagraphNumber: 4,
              maxMarks: 3,
              kind: 'candidate_raw_phrase_and_effect',
              questionText:
                'Re-read Paragraph 4 ([¶4]). Copy ONE short phrase (2–6 words) of your own choice from Paragraph 4 that creates a strong impression of danger or suffocating tension, and explain its literal meaning and effect on the reader.',
              pointAnchors: [
                {
                  id: 'p-literal-context',
                  label: 'Explains literal physical action in Paragraph 4 accurately',
                  keywordGroups: [
                    ['mist', 'light'],
                    ['fog', 'lamp'],
                    ['extinguish'],
                    ['dim'],
                    ['water', 'churn'],
                    ['chain', 'strain'],
                    ['mist', 'block'],
                    ['dark'],
                  ],
                },
                {
                  id: 'p-connotation-effect',
                  label: 'Unpacks precise connotation and emotional reader effect',
                  keywordGroups: [
                    ['suffocat'],
                    ['claustrophob'],
                    ['hostile'],
                    ['anxious'],
                    ['dread'],
                    ['turbulen'],
                    ['agony'],
                    ['trapp'],
                    ['tension'],
                  ],
                },
              ],
              acceptedRawPhrases: [
                {
                  phrase: 'strangled the lantern glow',
                  connotationKeywords: [
                    'suffocat',
                    'chok',
                    'hostile',
                    'darkness',
                    'safety',
                    'claustrophob',
                    'violent',
                    'anxious',
                  ],
                },
                {
                  phrase: 'boiled upward',
                  connotationKeywords: [
                    'volcan',
                    'turbulen',
                    'scald',
                    'furious',
                    'pressure',
                    'violent',
                    'danger',
                    'uncontrollable',
                  ],
                },
                {
                  phrase: 'like a closing curtain',
                  connotationKeywords: [
                    'trap',
                    'enclos',
                    'final',
                    'cut off',
                    'claustrophob',
                    'darkness',
                    'doom',
                  ],
                },
                {
                  phrase: 'anchor chains groan',
                  connotationKeywords: [
                    'pain',
                    'strain',
                    'agony',
                    'snap',
                    'break',
                    'tension',
                    'suffering',
                  ],
                },
              ],
              modelSelectedPhrase: 'strangled the lantern glow',
              modelAnswer:
                'Literally showing dense sea-mist extinguishing the dock lamp, "strangled" carries violent, suffocating connotations that make the storm feel deliberately hostile, stripping away safety and leaving the reader claustrophobic and anxious.',
              examinerNote:
                '1 mark for selecting a valid 2–6 word high-yield phrase verbatim from [¶4] + 2 marks for literal meaning, precise connotation, and reader emotion.',
            },
          ],
        },
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why "clawed hungrily" earns far more marks than quoting "checked his laminated roster".',
      },
      timedScriptStudio: {
        taskKind: 'writers_effects',
        taskTitle: 'Q2 High-Yield Micro-Quote Zoom',
        examConditionLabel: '9 Marks · Paper 1 Q2',
        targetMinWords: 75,
        targetMaxWords: 160,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Estuary Surge',
        stimulusText:
          'By seven o’clock, bruised, copper clouds pressed low across the channel mouth while the bloated brown tide clawed hungrily at the cedar pilings. Dense sea-mist strangled the lantern glow.',
        taskInstruction:
          'Analyse three 2–4 word micro-quotes using Meaning -> Connotation -> Reader Effect.',
        requiredContentAnchors: ['connot', 'predatory', 'dread'],
        modelResponseTitle: 'A* 9/9 Q2 Reference',
        modelResponseText:
          'The writer builds a menacing, predatory atmosphere. "Bruised, copper clouds" connotes physical injury and looming violence, evoking foreboding; "clawed hungrily" likens the tide to a ravenous predator tearing at fragile piers, creating dread; and "strangled the lantern glow" implies suffocating aggression stripping away safety, leaving the reader anxious and claustrophobic.',
        spokenDefenseQuestion:
          'Explain aloud which exact connotation noun lifted your analysis into Band 5.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l1-r1',
            questionText:
              'Which phrase is strictly banned by Cambridge Principal Examiners in Q2 Writer’s Effects?',
            options: [
              '"Literally depicting mist dimming the light, ‘strangled’ implies violent suffocation."',
              '"This creates a vivid picture in the reader’s mind and makes the reader want to read on."',
              '"The verb ‘clawed’ connotes predatory aggression, evoking acute dread."',
              '"Overall, Paragraph 4 builds a suffocating, hostile atmosphere."',
            ],
            correctAnswer:
              '"This creates a vivid picture in the reader’s mind and makes the reader want to read on."',
            explanation:
              'Empty generic praise scores 0 effect marks (EG-OB-06).',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob3-l1-r2',
            questionText:
              'Why does quoting a 16-word full sentence hurt your Q2 score?',
            options: [
              'Copying a sixteen-word sentence violates Paper 1’s strict word-count penalty and triggers an automatic zero-mark ceiling on Q2.',
              'Full sentences are only allowed in Q3(a).',
              'It hides whether you actually spotted the 2–4 loaded words generating the connotation and effect.',
              'Examiners never read quotation marks.',
            ],
            correctAnswer:
              'It hides whether you actually spotted the 2–4 loaded words generating the connotation and effect.',
            explanation:
              'Surgical 2–5 word anchors prove selective R4 mastery (EG-OB-03).',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB3-L2: Connotation Chains: Atmosphere, Suspense & Character Vulnerability
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'To move from 5/9 (Band 3) to 9/9 (Band 5) on Cambridge 1123 Q2, you must chain all three analytical layers smoothly on every chosen micro-quote: (1) Literal Meaning in Context, (2) Layered Word Connotations, and (3) Specific Emotional / Atmospheric Impact on the Reader.',
        pakistaniMarkLossTrap:
          'Stopping at Layer 1 ("‘glowed like embers’ means the glass was very hot and bright red") — mere literal paraphrase without unpacking symbolic fragility, awe, or tension.',
        aStarShiftRule:
          'Never stop after "means"! Immediately pivot with "connoting..." or "echoing..." and conclude with a precise reader-response noun ("quiet reverence", "nervous vulnerability", "breathless suspense").',
        urduSummary:
          'صرف لفظ کا سادہ مطلب لکھ کر نہ رکیں؛ "means" کے فوراً بعد "connotes / implies" کے ذریعے پوشیدہ جذبات اور قاری کے احساس (مثلاً reverence, vulnerability, suspense) کو جوڑیں۔',
        timeAllocationRows: [
          {
            section: 'Layer 1: Literal Meaning in Context',
            marks: 'Base',
            timeBudget: '1 min / quote',
            targetPace: 'Show exact situational sense',
          },
          {
            section: 'Layer 2: Precise Connotation Chain',
            marks: 'Core R4',
            timeBudget: '2 min / quote',
            targetPace: 'Unpack 2 subtle associations',
          },
          {
            section: 'Layer 3: Reader Emotion / Atmosphere',
            marks: 'Band 5',
            timeBudget: '1 min / quote',
            targetPace: 'Exact feeling, zero clichés',
          },
        ],
        microCheck: {
          questionText:
            'A candidate writes: "‘Trembled like a moth’s wing’ literally describes thin hot glass shaking on the rod." What layer is missing to reach 9/9?',
          options: [
            'Nothing — literal meaning alone scores 9/9.',
            'Layer 2 Connotations (delicate fragility, fleeting life) and Layer 3 Reader Effect (breathless anxiety lest it shatter).',
            'Adding the concluding remark "this effective simile paints a vivid scene and keeps the reader eagerly hooked until the end."',
          ],
          correctAnswer:
            'Layer 2 Connotations (delicate fragility, fleeting life) and Layer 3 Reader Effect (breathless anxiety lest it shatter).',
          examinerExplanation:
            'Literal paraphrase caps at Band 2–3; connotations + reader effect unlock Band 5.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Watch a Band 3 literal comment transform into a 9/9 3-step connotation chain.',
        pairs: [
          {
            id: 'ob3-l2-c1',
            label: 'Unpacking Fragility & Breathless Tension',
            weakBandLabel: 'Band 2 (4/9) — Literal Paraphrase Only',
            weakScript:
              '"Breath-thin bubble" shows the glass was very thin and easy to break.',
            targetBandLabel: 'Band 5 (9/9) — Full 3-Step Connotation Chain',
            targetScript:
              '"Breath-thin bubble" literally depicts molten glass stretched to a paper-fine wall, yet linking it to human breath connotes fleeting, living delicacy that could vanish in an instant, suspending the reader in anxious awe.',
            examinerAnnotation:
              'Moves smoothly from physical thinness -> living delicacy -> anxious awe.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l2-c2',
            label: 'Contrasting Heat Violence With Artisan Mastery',
            weakBandLabel: 'Band 2 (3/9) — Device Name + Cliché',
            weakScript:
              '"Roaring throat of the furnace" is personification which makes the scene very effective.',
            targetBandLabel: 'Band 5 (9/9) — Layered Connotation',
            targetScript:
              '"Roaring throat" portrays the blazing kiln opening, yet its anatomical, monstrous connotations frame the oven as a fierce beast ready to devour careless hands, intensifying suspense around the apprentice’s vulnerability.',
            examinerAnnotation:
              'Exposes monstrous menace + human vulnerability with zero generic filler.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob3-l2-c3',
            label: 'Quiet Emotional Resolution',
            weakBandLabel: 'Band 2 (4/9) — Surface Summary',
            weakScript:
              '"Cradled the cooling goblet" means he held the finished cup carefully.',
            targetBandLabel: 'Band 5 (9/9) — Tender Connotation Zoom',
            targetScript:
              '"Cradled" literally describes holding the cooling glass steadily, yet its maternal connotations of protecting an infant evoke tender reverence and warm relief after intense tension.',
            examinerAnnotation:
              'Contrasts furnace hostility against maternal tenderness cleanly.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Spot which sentence completes all 3 layers (Meaning -> Connotation -> Effect).',
        items: [
          {
            id: 'ob3-l2-t1',
            stimulusLine:
              'Quote: "snarling orange tongue" (describing a furnace flame).',
            questionText: 'Which analysis completes the 3-step zoom cleanly?',
            options: [
              'It is a metaphor showing the fire was orange and hot.',
              'The writer uses a dramatic personification metaphor showing the kiln fire was orange, roaring loudly, and creating a vivid picture in the reader’s mind.',
              'Literally showing flames licking from the kiln door, "snarling" carries fierce, territorial animal connotations that heighten dread and danger around the young glassblower.',
            ],
            correctAnswer:
              'Literally showing flames licking from the kiln door, "snarling" carries fierce, territorial animal connotations that heighten dread and danger around the young glassblower.',
            explanation:
              'All three analytical layers appear cleanly inside one tight sentence.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l2-t2',
            stimulusLine:
              'Quote: "ghostly amber pulse" (molten glass cooling inside dark tongs).',
            questionText: 'Which connotation noun is sharpest here?',
            options: [
              'Uncanny, fading heartbeat / spectral delicacy that evokes hushed awe.',
              'An eerie supernatural ghost story meant strictly to frighten younger readers.',
              'Bright lamp bulb.',
            ],
            correctAnswer:
              'Uncanny, fading heartbeat / spectral delicacy that evokes hushed awe.',
            explanation:
              'Merges both "ghostly" (spectral) and "pulse" (living heartbeat).',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l2-t3',
            stimulusLine:
              'Candidate writes: "The writer uses sibilance and imagery to make the reader want to read more."',
            questionText: 'Which two Error-Genomes fire immediately?',
            options: [
              'None — this is Band 5.',
              'EG-OB-03 (feature-spotting without depth) and EG-OB-06 (banned generic cliché).',
              'EG-OB-02 (summary cutoff) and EG-OB-11 (precis title).',
            ],
            correctAnswer:
              'EG-OB-03 (feature-spotting without depth) and EG-OB-06 (banned generic cliché).',
            explanation:
              'Both bare technique naming and "want to read more" fail Cambridge Q2.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob3-l2-t4',
            stimulusLine:
              'Atmosphere shift between Paragraph 2 (intense danger) and Paragraph 4 (delicate calm).',
            questionText: 'How does noting this shift boost your Q2 overview?',
            options: [
              'Overview sentences should only mention Paragraph 1.',
              'Contrasts are not scored on Q2.',
              'Showing deliberate atmospheric contrast proves whole-text appreciation required for 8–9/9.',
            ],
            correctAnswer:
              'Showing deliberate atmospheric contrast proves whole-text appreciation required for 8–9/9.',
            explanation:
              'Tracking mood contrast elevates overview marks immediately.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
      paper1Studio: {
        mode: 'writers_effects_zoom',
        paperLabel: 'Paper 1 Section A · Q2 3-Step Connotation Chains (1123 / 0500)',
        examConditionLabel: '9 Marks · Suspense, Fragility & Emotional Shift',
        passageTitle: 'Midnight Shift at the Hyderabad Glass Foundry',
        passageIntro:
          'During his first solo night shift, apprentice glassblower Adeel attempts to shape a ceremonial chandelier globe under the silent watch of his master.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Long after evening traffic thinned along the Latifabad road, the low brick glass foundry remained wide awake in amber half-darkness, smelling sharply of scorched river sand, pine resin, and damp chalk. Adeel tied a damp cotton scarf tightly around his forehead, checked the cuffs of his canvas apron, and weighed the long iron blowpipe across his palms. Three failed earlier attempts lay swept inside the galvanized cullet bin behind his stool—jagged, clouded shards reminding him relentlessly that one hesitant breath could ruin an entire shift’s furnace melt.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            isSpotlightExtract: true,
            text: 'When he slid open the heavy refractory hatch, the roaring throat of the furnace exhaled a blistering wave that singed the fine hairs along his forearms and instantly parched his lips. A snarling orange tongue licked past the firebrick rim while Adeel rotated the steel pipe steadily through the molten soda-lime pool, gathering a glowing honey-thick core onto the tip. Across the dusty cement floor, two older warehouse labourers stacked cardboard cartons beside the loading ramp without glancing once toward the kiln.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Withdrawing the blazing gather from the glare, Adeel stepped swiftly toward the polished iron marvering slab, salty sweat stinging the corners of his eyes as he rolled the incandescent mass into a balanced, symmetrical teardrop. Both wrists ached sharply from counterbalancing gravity at arm’s length; stop spinning the rod for even two careless seconds and the heavy glowing liquid would sag off-centre, collapsing the entire ceremonial commission into lopsided, useless scrap destined for the bin.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            isSpotlightExtract: true,
            text: 'Raising the cool brass mouthpiece to his dry lips, he exhaled steadily until a breath-thin bubble swelled outward into the shadowed workshop, holding a ghostly amber pulse against the darkened timber rafters overhead. His master craftsman stood three paces away in complete stillness, watching the luminous sphere expand like a delicate soap film balanced precariously above fire. At last, Adeel scored the collar with wet shears, tapped the rim cleanly free, and cradled the cooling goblet inside padded iron forks.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Inside the brick annealing oven the finished chandelier globe settled safely beside six earlier commissions, its thin curve holding pure symmetry in the fading crimson glow. Adeel wiped charcoal soot across his cotton sleeve and exhaled a long, uneven laugh as his normally austere master finally placed a calloused hand on his shoulder and pointed quietly toward the dented tin kettle whistling softly in the tea corner. Tomorrow night he would step up to the furnace without dread.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Before stepping out into the cool pre-dawn air of Latifabad, Adeel paused beside the workbench to wrap his blowpipe handle in fresh linen tape and sweep stray glass dust neatly beneath the marvering table. Outside, milk carts rattled softly past shuttered bakery fronts while the first pale streak of indigo brightened behind the factory chimney. His forearms still tingled from the kiln’s radiant warmth, yet his fingers felt steadier than they ever had during daylight practice.',
          },
        ],
        writersEffectsSpec: {
          maxMarks: 9,
          targetParagraphNumbers: [2, 4],
          requiredQuoteCount: 3,
          overviewTargetKeywords: [
            'contrast',
            'danger',
            'fragil',
            'reveren',
            'suspense',
            'delicate',
            'hostile',
            'relief',
            'awe',
            'fierce',
            'vulnerability',
          ],
          overviewInstruction:
            'Summarize in 1 sentence how the writer contrasts fierce furnace menace in [¶2] against breathless fragility and tender relief in [¶4].',
          analysisInstruction:
            'Select the 3 high-yield figurative micro-quotes (excluding the 3 flat literal distractors) and write a 3-Step Zoom (Meaning -> Connotation -> Reader Effect) for each.',
          quoteBank: [
            {
              id: 'q-roaring-throat',
              paragraphNumber: 2,
              quoteText: 'roaring throat',
              isHighYield: true,
              connotationKeywords: [
                'monster',
                'beast',
                'devour',
                'swallow',
                'predator',
                'menac',
                'ferocious',
                'danger',
              ],
              effectFamilyLabel: 'Monstrous Furnace Menace',
            },
            {
              id: 'q-cartons',
              paragraphNumber: 2,
              quoteText: 'stacked cardboard cartons',
              isHighYield: false,
              distractorReason:
                'Mundane background detail with zero symbolic resonance.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-breath-thin',
              paragraphNumber: 4,
              quoteText: 'breath-thin bubble',
              isHighYield: true,
              connotationKeywords: [
                'delicat',
                'fragil',
                'fleeting',
                'human',
                'life',
                'shatter',
                'precarious',
                'anxious',
              ],
              effectFamilyLabel: 'Living Fragility & Suspense',
            },
            {
              id: 'q-three-paces',
              paragraphNumber: 4,
              quoteText: 'stood three paces away',
              isHighYield: false,
              distractorReason:
                'Pure physical measurement lacking sensory connotation.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-cradled',
              paragraphNumber: 4,
              quoteText: 'cradled the cooling goblet',
              isHighYield: true,
              connotationKeywords: [
                'maternal',
                'infant',
                'child',
                'tender',
                'protective',
                'reveren',
                'precious',
                'relief',
              ],
              effectFamilyLabel: 'Tender Protective Relief',
            },
            {
              id: 'q-mouthpiece',
              paragraphNumber: 4,
              quoteText: 'Raising the mouthpiece',
              isHighYield: false,
              distractorReason:
                'Literal procedural action without figurative depth.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
          ],
          modelOverview:
            'The writer shifts from fierce, monstrous danger in Paragraph 2 to hushed fragility and tender protective relief in Paragraph 4.',
          modelZoomAnalysis:
            'First, "roaring throat" literally refers to the blazing kiln opening, yet its monstrous anatomical connotations liken the furnace to a ferocious beast poised to devour careless hands, intensifying suspense around Adeel’s vulnerability. Second, "breath-thin bubble" depicts the paper-fine molten sphere, while linking glass to human breath connotes fleeting, precarious fragility that could shatter in a heartbeat, holding the reader in anxious awe. Finally, "cradled the cooling goblet" shows Adeel carrying the vessel gently, yet "cradled" evokes tender maternal protection of a newborn, replacing dread with solemn reverence and warm relief.',
          cambridge1123Q2SubQuestions: [
            {
              id: 'ob3-l2-q2a',
              code: '2(a)',
              targetParagraphNumber: 2,
              maxMarks: 1,
              kind: 'given_quote_effect',
              givenQuote: 'exhaled a blistering wave',
              questionText:
                'What does the verb "exhaled" in "exhaled a blistering wave" suggest about the furnace?',
              pointAnchors: [
                {
                  id: 'p-living-breath',
                  label:
                    'Personifies the furnace as a living, breathing creature blasting scorching heat',
                  keywordGroups: [
                    ['living'],
                    ['breath'],
                    ['creature'],
                    ['monster'],
                    ['beast'],
                    ['alive'],
                    ['blast'],
                    ['scorching'],
                  ],
                },
              ],
              modelAnswer:
                '"Exhaled" personifies the furnace as a living, breathing monster blasting scorching heat straight toward Adeel.',
              examinerNote:
                '1 mark for identifying the living-breath personification and scorching blast.',
            },
            {
              id: 'ob3-l2-q2b',
              code: '2(b)',
              targetParagraphNumber: 2,
              maxMarks: 1,
              kind: 'given_quote_effect',
              givenQuote: 'glowing honey-thick core',
              questionText:
                'What impression is created by describing the molten glass as "honey-thick"?',
              pointAnchors: [
                {
                  id: 'p-viscous-rich',
                  label:
                    'Conveys slow, heavy, viscous golden richness requiring controlled skill',
                  keywordGroups: [
                    ['viscous'],
                    ['heavy'],
                    ['slow'],
                    ['sticky'],
                    ['golden'],
                    ['rich'],
                    ['dense'],
                    ['syrup'],
                  ],
                },
              ],
              modelAnswer:
                '"Honey-thick" conveys a slow, heavy, viscous golden richness that glows attractively yet requires steady skill to control.',
              examinerNote:
                '1 mark for tactile viscosity/heaviness or rich golden warmth.',
            },
            {
              id: 'ob3-l2-q2c',
              code: '2(c)',
              targetParagraphNumber: 2,
              maxMarks: 2,
              kind: 'given_quote_effect',
              givenQuote: 'snarling orange tongue licked past the firebrick rim',
              questionText:
                'Give two impressions created by the phrase "snarling orange tongue licked past the firebrick rim".',
              pointAnchors: [
                {
                  id: 'p-ferocious-beast',
                  label:
                    'Portrays the fire as a ferocious, aggressive predator threatening to burn Adeel',
                  keywordGroups: [
                    ['ferocious'],
                    ['predator'],
                    ['beast'],
                    ['aggressive'],
                    ['animal'],
                    ['fierce'],
                    ['menac'],
                    ['savage'],
                  ],
                },
                {
                  id: 'p-eager-unpredictable',
                  label:
                    'Suggests restless, eager, unpredictable escaping flames creating suspense',
                  keywordGroups: [
                    ['eager'],
                    ['unpredictable'],
                    ['restless'],
                    ['escap'],
                    ['suspense'],
                    ['danger'],
                    ['devour'],
                    ['reach'],
                  ],
                },
              ],
              modelAnswer:
                'First, it portrays the furnace fire as a ferocious, predatory beast threatening Adeel; second, "licked" conveys restless, eager movement that makes the escaping flames feel dangerously unpredictable.',
              examinerNote:
                '1 mark for predatory ferocity + 1 mark for eager/unpredictable menace.',
            },
            {
              id: 'ob3-l2-q2d',
              code: '2(d)',
              targetParagraphNumber: 4,
              maxMarks: 2,
              kind: 'given_quote_effect',
              givenQuote: 'like a delicate soap film balanced precariously above fire',
              questionText:
                'Explain two impressions created by comparing the molten sphere to "a delicate soap film balanced precariously above fire".',
              pointAnchors: [
                {
                  id: 'p-extreme-fragility',
                  label:
                    'Emphasises extreme fragility that could burst or shatter at the slightest slip',
                  keywordGroups: [
                    ['fragil'],
                    ['shatter'],
                    ['burst'],
                    ['pop'],
                    ['paper-thin'],
                    ['fleeting'],
                    ['delicat'],
                    ['unstable'],
                  ],
                },
                {
                  id: 'p-contrast-suspense',
                  label:
                    'Contrasts fragile beauty against destructive fire, creating breathless suspense',
                  keywordGroups: [
                    ['contrast'],
                    ['suspense'],
                    ['breathless'],
                    ['tension'],
                    ['danger'],
                    ['anxious'],
                    ['risk'],
                    ['awe'],
                  ],
                },
              ],
              modelAnswer:
                'First, it stresses extreme fragility—one slight mistake could shatter the globe like a soap bubble; second, contrasting fleeting delicacy against destructive fire creates breathless suspense.',
              examinerNote:
                '1 mark for extreme fragility + 1 mark for high-stakes contrast/suspense.',
            },
            {
              id: 'ob3-l2-q2e',
              code: '2(e)',
              targetParagraphNumber: 4,
              maxMarks: 3,
              kind: 'candidate_raw_phrase_and_effect',
              questionText:
                'Re-read Paragraph 4 ([¶4]). Copy ONE short phrase (2–6 words) of your own choice from Paragraph 4 that creates a strong impression of fragility, awe, or tender relief, and explain its literal meaning and effect on the reader.',
              pointAnchors: [
                {
                  id: 'p-literal-action',
                  label: 'Explains literal physical scene in Paragraph 4 cleanly',
                  keywordGroups: [
                    ['vessel'],
                    ['glass'],
                    ['goblet'],
                    ['sphere'],
                    ['bubble'],
                    ['fork'],
                    ['glow'],
                    ['silent'],
                    ['still'],
                  ],
                },
                {
                  id: 'p-connotation-emotion',
                  label: 'Unpacks precise connotation and emotional reader effect',
                  keywordGroups: [
                    ['maternal'],
                    ['tender'],
                    ['infant'],
                    ['protective'],
                    ['relief'],
                    ['reveren'],
                    ['fragil'],
                    ['precarious'],
                    ['awe'],
                    ['heartbeat'],
                    ['suspense'],
                  ],
                },
              ],
              acceptedRawPhrases: [
                {
                  phrase: 'cradled the cooling goblet',
                  connotationKeywords: [
                    'maternal',
                    'infant',
                    'child',
                    'tender',
                    'protective',
                    'reveren',
                    'precious',
                    'relief',
                  ],
                },
                {
                  phrase: 'breath-thin bubble',
                  connotationKeywords: [
                    'delicat',
                    'fragil',
                    'fleeting',
                    'human',
                    'life',
                    'shatter',
                    'precarious',
                    'suspense',
                  ],
                },
                {
                  phrase: 'ghostly amber pulse',
                  connotationKeywords: [
                    'heartbeat',
                    'living',
                    'eerie',
                    'haunting',
                    'reveren',
                    'awe',
                    'fragil',
                  ],
                },
                {
                  phrase: 'in complete stillness',
                  connotationKeywords: [
                    'hush',
                    'tension',
                    'suspense',
                    'concentration',
                    'breathless',
                    'reveren',
                    'awe',
                  ],
                },
              ],
              modelSelectedPhrase: 'cradled the cooling goblet',
              modelAnswer:
                'Literally showing Adeel supporting the finished glass vessel inside padded forks, "cradled" carries tender, protective connotations of holding an infant, replacing furnace dread with solemn reverence and deep relief.',
              examinerNote:
                '1 mark for selecting a valid 2–6 word phrase verbatim from [¶4] + 2 marks for literal meaning, precise connotation, and emotional effect.',
            },
          ],
        },
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud how the connotation of "cradled" resolves the fear created earlier by "roaring throat".',
      },
      timedScriptStudio: {
        taskKind: 'writers_effects',
        taskTitle: '3-Step Connotation Chain Studio',
        examConditionLabel: '9 Marks · Paper 1 Q2',
        targetMinWords: 75,
        targetMaxWords: 160,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Midnight Shift',
        stimulusText:
          'The roaring throat of the furnace exhaled a blistering wave. Later, a breath-thin bubble swelled outward before Adeel cradled the cooling goblet.',
        taskInstruction:
          'Write a 3-step Meaning -> Connotation -> Reader Effect analysis covering three micro-quotes.',
        requiredContentAnchors: ['connot', 'fragil', 'relief'],
        modelResponseTitle: 'A* 9/9 Q2 Reference',
        modelResponseText:
          'The passage contrasts violent heat with delicate mastery. "Roaring throat" connotes a monstrous beast threatening the apprentice, evoking dread; "breath-thin bubble" suggests precarious, living fragility, holding the reader in breathless suspense; and "cradled the cooling goblet" carries maternal tenderness, evoking deep relief and reverence.',
        spokenDefenseQuestion:
          'Explain aloud how you avoided bare technique-spotting.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l2-r1',
            questionText:
              'What separates a Band 5 (9/9) Q2 analysis from a Band 3 (5/9) literal explanation?',
            options: [
              'Chaining exact word connotations directly to specific reader emotions and overall paragraph atmosphere.',
              'Identifying six advanced Greek rhetorical terms accurately across the extract even without unpacking specific word connotations.',
              'Writing solely about literal plot events.',
              'Repeating "this is very effective" after every quote.',
            ],
            correctAnswer:
              'Chaining exact word connotations directly to specific reader emotions and overall paragraph atmosphere.',
            explanation:
              'Connotation + reader impact is the core Band 5 discriminator.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l2-r2',
            questionText:
              'Why is "cradled" a stronger analytical focus than "held" in Paragraph 4?',
            options: [
              'Only verbs ending in -ed earn Q2 marks.',
              '"Cradled" carries tender, protective connotations of holding a precious infant, evoking emotional warmth and relief.',
              '"Cradled" sounds far more formal and poetic in exam prose because it carries additional syllables over ordinary verbs.',
              '"Held" is ungrammatical.',
            ],
            correctAnswer:
              '"Cradled" carries tender, protective connotations of holding a precious infant, evoking emotional warmth and relief.',
            explanation:
              'Specific emotional connotations unlock Level 5 R4 credit.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB3-L3: IGCSE 0500 Q2(d) Dual-Paragraph Overview + 6-Image Synthesis
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'IGCSE 0500 Paper 1 Question 2(d) is worth a massive 15 marks (nearly 20% of the paper!). Examiners explicitly require TWO separate paragraph discussions — each opening with an overall atmosphere overview followed by THREE precise micro-quotes unpacked through Meaning -> Connotation -> Reader Effect (6 images total).',
        pakistaniMarkLossTrap:
          'Analysing 5 images from the first spotlight paragraph and only 1 hurried image from the second paragraph (capping balance at Band 3), or omitting the overarching effect sentence.',
        aStarShiftRule:
          'Run the strict 2 × (Overview + 3 Micro-Quotes) architecture: 12 minutes on Spotlight Paragraph A + 12 minutes on Spotlight Paragraph B, hitting 6 crisp sensory images with zero banned clichés.',
        urduSummary:
          'IGCSE 0500 کے 15 نمبروں والے Q2(d) میں دونوں منتخب پیراگراف کا برابر احاطہ کریں: ہر پیراگراف کے لیے ایک عمومی تاثر (overview) اور 3 باریک اقتباسات کا گہرا تجزیہ لکھیں۔',
        timeAllocationRows: [
          {
            section: 'Paragraph A: Overview + 3 Micro-Quotes',
            marks: '7.5 / 15',
            timeBudget: '12 min',
            targetPace: '3 distinct images (~3.5m each)',
          },
          {
            section: 'Paragraph B: Overview + 3 Micro-Quotes',
            marks: '7.5 / 15',
            timeBudget: '12 min',
            targetPace: 'Equal analytical depth',
          },
        ],
        microCheck: {
          questionText:
            'Why does analysing 5 images from Paragraph 2 and only 1 image from Paragraph 4 cap an IGCSE 0500 Q2(d) script below 13/15?',
          options: [
            'Paragraph 4 is worth double marks.',
            'IGCSE 0500 Q2(d) enforces a strict eighty-word upper ceiling across both paragraphs combined, penalizing longer analyses.',
            'The mark scheme requires balanced coverage of BOTH named paragraphs (3 high-yield images each) plus overviews.',
          ],
          correctAnswer:
            'The mark scheme requires balanced coverage of BOTH named paragraphs (3 high-yield images each) plus overviews.',
          examinerExplanation:
            'Symmetrical 3 + 3 coverage guarantees full Band 5 access across all 15 marks.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how balanced 3 + 3 dual-paragraph synthesis unlocks 14–15/15 on IGCSE 0500 Q2(d).',
        pairs: [
          {
            id: 'ob3-l3-c1',
            label: 'Dual-Paragraph Overview Symmetry',
            weakBandLabel: 'Band 3 (8/15) — No Overview & Lopsided',
            weakScript:
              'In the text the desert is very hot and bright. Later night comes and it is quiet.',
            targetBandLabel: 'Band 5 (14/15) — Sharp Dual-Paragraph Overviews',
            targetScript:
              'Paragraph 2 creates a blinding, hostile atmosphere of scorching exhaustion, whereas Paragraph 4 transforms the same salt flats into a surreal, serene sanctuary of fragile wonder.',
            examinerAnnotation:
              'Sets up both halves cleanly before zooming into the 3 + 3 micro-quotes.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-c2',
            label: 'Hostile Noon Imagery Zoom',
            weakBandLabel: 'Band 2 (5/15) — Literal Summary',
            weakScript:
              '"Hammered the salt crust" means the sun shone down strongly on the ground.',
            targetBandLabel: 'Band 5 (15/15) — Connotation + Reader Impact',
            targetScript:
              '"Hammered the salt crust" portrays relentless midday glare beating down on the plain, yet "hammered" connotes brutal metallic blows, making the landscape feel actively hostile and leaving the reader acutely sympathetic to the exhausted surveyors.',
            examinerAnnotation:
              'Unpacks aggressive percussion verb -> hostility -> reader sympathy.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-c3',
            label: 'Nocturnal Transformation Zoom',
            weakBandLabel: 'Band 2 (6/15) — Generic Praise',
            weakScript:
              '"Frosted mirror of stars" creates a lovely picture in the reader’s mind.',
            targetBandLabel: 'Band 5 (15/15) — Crisp Sensory Wonder',
            targetScript:
              '"Frosted mirror" literally describes chilled saline pools reflecting starlight, yet combines crystalline delicacy with infinite reflection, evoking hushed awe and serene stillness after noon’s brutality.',
            examinerAnnotation:
              'Eliminates cliché while capturing visual coolness and awe.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four IGCSE 0500 Q2(d) tactical rules before opening the 15-mark studio.',
        items: [
          {
            id: 'ob3-l3-t1',
            stimulusLine:
              'IGCSE 0500 Q2(d) names Paragraph 2 and Paragraph 4.',
            questionText: 'What is the gold-standard quote split?',
            options: [
              '3 high-yield micro-quotes from Paragraph 2 + 3 high-yield micro-quotes from Paragraph 4 (6 total).',
              'Selecting six vivid micro-quotes concentrated inside Paragraph 2 while skipping Paragraph 4 because Paragraph 2 has denser imagery.',
              '1 long quote from each paragraph.',
            ],
            correctAnswer:
              '3 high-yield micro-quotes from Paragraph 2 + 3 high-yield micro-quotes from Paragraph 4 (6 total).',
            explanation:
              '3 + 3 directly matches the official Cambridge 0500 mark-scheme grid.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-t2',
            stimulusLine:
              'Quote: "bleached skeletons of acacia".',
            questionText: 'What layered connotations earn Band 5 marks here?',
            options: [
              'A fun biology exhibit.',
              'Death, aridity, and skeletal fragility — evoking desolate isolation and harsh survival.',
              'Bright sunlight bouncing harmlessly off smooth pale bark during an ordinary spring botanical walk.',
            ],
            correctAnswer:
              'Death, aridity, and skeletal fragility — evoking desolate isolation and harsh survival.',
            explanation:
              'Pairs "bleached" (sun-drained) with "skeletons" (mortality/desolation).',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-t3',
            stimulusLine:
              'Quote: "whispered across the brine".',
            questionText: 'How does "whispered" contrast with daytime verbs like "hammered"?',
            options: [
              'Demonstrates literally that coastal winds roared fiercely at high volume throughout the entire storm sequence.',
              'Proves people were gossiping nearby.',
              'Shifts from violent auditory assault to hushed, intimate stillness, evoking reverent calm.',
            ],
            correctAnswer:
              'Shifts from violent auditory assault to hushed, intimate stillness, evoking reverent calm.',
            explanation:
              'Tracking sonic contrast scores top R4 evaluation marks.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-t4',
            stimulusLine:
              'Target word count and timing for 15-mark IGCSE 0500 Q2(d).',
            questionText: 'What is the ideal length and budget?',
            options: [
              '200–300 tight analytical words completed cleanly inside 24 minutes.',
              '60 words written in 5 minutes.',
              'Roughly 600 detailed words quoting full passage sentences across every paragraph to guarantee zero missed nuances.',
            ],
            correctAnswer:
              '200–300 tight analytical words completed cleanly inside 24 minutes.',
            explanation:
              'Focused density beats rambling summary every time.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
      paper1Studio: {
        mode: 'writers_effects_zoom',
        paperLabel: 'Paper 1 Section A · IGCSE 0500 Q2(d) Dual-Paragraph Synthesis (15 Marks)',
        examConditionLabel: '15 Marks · Dual Overview + 6-Image Synthesis (3 from ¶2 + 3 from ¶4)',
        passageTitle: 'Crossing the Makran Salt Pans at Solstice',
        passageIntro:
          'Geological survey intern Sara accompanies a mapping team across blistering coastal salt flats from harsh midday glare into cool starlit silence.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'At nine in the morning our dusty survey jeep left the narrow coastal tarmac and rolled onto the blinding white rim of the Makran salt flats, where dried tidal basins stretched completely level toward the hazy southern horizon. Team leader Dr. Haris handed each geology intern a canvas-wrapped canteen, verified the spare fan belts stowed behind the rear seats, and checked the GPS antennas bolted firmly to the roof rack. From the highway ridge the flats looked deceptively smooth and hospitable, like an empty parade ground swept clean before inspection.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            isSpotlightExtract: true,
            text: 'By noon, however, the relentless sun hammered the salt crust until shimmering mirage pools trembled violently along every distant limestone ridge. Sara adjusted her clipboard strap beside the tailgate while blinding white glare needle-pricked her eyes even through dark tinted lenses. Along the sunken western margin stood bleached skeletons of acacia bushes twisted dry by decades of salt, while parched inland gusts scoured the tyres with stinging mineral grit that dried the back of every throat within minutes.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'We spent four gruelling midday hours drilling shallow mineral core samples, tagging polythene bags, and logging brine salinity tables beneath a loudly flapping canvas awning tied to the jeep’s bumper. Earlier joking conversation dwindled to clipped, single-word acknowledgements as water rations grew lukewarm inside insulated steel flasks. By five o’clock even the shaded dashboard thermometer had climbed past forty-seven degrees, and everyone moved with silent, mechanical economy simply to finish the final survey grid.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            isSpotlightExtract: true,
            text: 'Yet twenty minutes after sunset, a velvet hush settled effortlessly across the vast flats as trapped daytime heat drained abruptly into the deepening indigo sky. Shallow residual brine pools turned into a frosted mirror of stars, dissolving every visible boundary between salty earth and dark heaven. A cool maritime breeze whispered across the brine, carrying faint tidal perfume while Dr. Haris switched off the tripod lantern so the whole team could stand motionless in breathless wonder.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Packing the glass sample tubes gently back into foam-lined cases before the drive to camp, Sara realized how startlingly one landscape could wear two incompatible faces within eight short hours. What had felt like an unforgiving iron anvil of white heat at noon had softened completely into a quiet open-air cathedral of starlight, rewarding endurance with a spacious stillness no electric city skyline could ever imitate.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'As the survey jeep crept back along the marked bamboo stakes toward the coastal guest house, nobody switched on the dashboard radio or hurried to check phone reception. Through the open window, cool marine air brushed Sara’s sunburned cheeks while distant fishing beacons blinked steadily along the Makran shoreline. She opened her field notebook beneath the dim dome lamp, determined to capture both noon’s metallic fierceness and twilight’s luminous silence before the memory faded.',
          },
        ],
        writersEffectsSpec: {
          maxMarks: 15,
          targetParagraphNumbers: [2, 4],
          requiredQuoteCount: 6,
          overviewTargetKeywords: [
            'contrast',
            'hostile',
            'brutal',
            'serene',
            'awe',
            'wonder',
            'transform',
            'stillness',
            'exhaust',
            'sanctuary',
            'blinding',
          ],
          overviewInstruction:
            'Write a crisp dual-paragraph overview contrasting the punishing midday hostility of [¶2] against the serene, magical wonder of [¶4].',
          analysisInstruction:
            'Select all 6 high-yield micro-quotes (3 from [¶2] + 3 from [¶4], filtering out the 3 flat distractors) and unpack each through Meaning -> Connotation -> Reader Effect.',
          quoteBank: [
            {
              id: 'q-hammered',
              paragraphNumber: 2,
              quoteText: 'hammered the salt crust',
              isHighYield: true,
              connotationKeywords: [
                'brutal',
                'beat',
                'assault',
                'metal',
                'hostile',
                'relentless',
                'punish',
                'oppressive',
              ],
              effectFamilyLabel: '¶2 Brutal Solar Assault',
            },
            {
              id: 'q-clipboard',
              paragraphNumber: 2,
              quoteText: 'adjusted her clipboard strap',
              isHighYield: false,
              distractorReason: 'Routine literal movement with no atmospheric effect.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-skeletons',
              paragraphNumber: 2,
              quoteText: 'bleached skeletons of acacia',
              isHighYield: true,
              connotationKeywords: [
                'death',
                'arid',
                'desolat',
                'bone',
                'lifeless',
                'harsh',
                'mortality',
                'barren',
              ],
              effectFamilyLabel: '¶2 Barren Desolation',
            },
            {
              id: 'q-scoured',
              paragraphNumber: 2,
              quoteText: 'scoured the tyres',
              isHighYield: true,
              connotationKeywords: [
                'abrasive',
                'scrape',
                'erod',
                'violent',
                'unforgiving',
                'harsh',
                'scrub',
                'punishing',
              ],
              effectFamilyLabel: '¶2 Abrasive Wind Hostility',
            },
            {
              id: 'q-velvet-hush',
              paragraphNumber: 4,
              quoteText: 'velvet hush',
              isHighYield: true,
              connotationKeywords: [
                'soft',
                'comfort',
                'luxury',
                'quiet',
                'calm',
                'soothing',
                'peace',
                'serene',
              ],
              effectFamilyLabel: '¶4 Soothing Tactile Silence',
            },
            {
              id: 'q-twenty-min',
              paragraphNumber: 4,
              quoteText: 'twenty minutes after sunset',
              isHighYield: false,
              distractorReason: 'Plain timestamp offering zero imagery analysis.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
            {
              id: 'q-frosted-mirror',
              paragraphNumber: 4,
              quoteText: 'frosted mirror of stars',
              isHighYield: true,
              connotationKeywords: [
                'cool',
                'crystall',
                'infinite',
                'magic',
                'wonder',
                'awe',
                'reflect',
                'ethereal',
              ],
              effectFamilyLabel: '¶4 Crystalline Celestial Wonder',
            },
            {
              id: 'q-whispered',
              paragraphNumber: 4,
              quoteText: 'whispered across the brine',
              isHighYield: true,
              connotationKeywords: [
                'gentle',
                'intimate',
                'hushed',
                'reveren',
                'delicate',
                'calm',
                'soft',
                'secret',
              ],
              effectFamilyLabel: '¶4 Hushed Intimate Breeze',
            },
            {
              id: 'q-switched-off',
              paragraphNumber: 4,
              quoteText: 'switched off the tripod lantern',
              isHighYield: false,
              distractorReason: 'Practical physical action rather than figurative imagery.',
              connotationKeywords: [],
              effectFamilyLabel: 'Flat Distractor',
            },
          ],
          modelOverview:
            'The writer builds a dramatic contrast between punishing, hostile exhaustion under midday heat in Paragraph 2 and hushed, serene wonder beneath the stars in Paragraph 4.',
          modelZoomAnalysis:
            'In Paragraph 2, "hammered the salt crust" literally shows fierce noon sun beating down, yet "hammered" connotes brutal metallic blows, making the heat feel actively hostile and evoking sympathy for the crew. "Bleached skeletons of acacia" describes dead sun-dried shrubs, connoting barren mortality and desolate isolation. Similarly, gusts that "scoured the tyres" suggest abrasive, unforgiving scraping that heightens physical discomfort. Conversely, Paragraph 4 opens with a "velvet hush", combining plush tactile softness with calm stillness to soothe the reader. "Frosted mirror of stars" portrays cool reflective pools with crystalline elegance, evoking breathless awe, while the breeze that "whispered across the brine" shifts harsh noise into intimate, reverent serenity.',
        },
        spokenDefenseQuestion:
          'In 30 seconds, explain aloud how pairing "hammered" in Paragraph 2 with "whispered" in Paragraph 4 proves full dual-paragraph synthesis.',
      },
      timedScriptStudio: {
        taskKind: 'writers_effects',
        taskTitle: '0500 Q2(d) Dual-Paragraph Synthesis',
        examConditionLabel: '15 Marks · Dual Overview + 6 Images',
        targetMinWords: 90,
        targetMaxWords: 220,
        hardWordCeiling: null,
        stimulusTitle: 'Extract from Makran Salt Pans',
        stimulusText:
          'Noon hammered the salt crust beside bleached skeletons of acacia while gusts scoured the tyres. At dusk a velvet hush turned pools into a frosted mirror of stars as breeze whispered across the brine.',
        taskInstruction:
          'Write a balanced dual-paragraph overview and 6-image connotation analysis.',
        requiredContentAnchors: ['connot', 'hostile', 'awe'],
        modelResponseTitle: 'A* 15/15 Q2(d) Reference',
        modelResponseText:
          'Paragraph 2 establishes brutal midday hostility whereas Paragraph 4 evokes serene wonder. "Hammered" connotes violent blows, "bleached skeletons" evokes barren desolation, and "scoured" intensifies abrasive hardship. After sunset, "velvet hush" connotes soothing softness, "frosted mirror of stars" conjures crystalline awe, and "whispered" conveys hushed reverence.',
        spokenDefenseQuestion:
          'Explain aloud how you balanced 3 images from each paragraph.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l3-r1',
            questionText:
              'What is the required structural balance for Band 5 (13–15/15) on IGCSE 0500 Q2(d)?',
            options: [
              'Ten brief micro-quotes unpacked enthusiastically from Paragraph 2 alongside a brief one-line mention of Paragraph 4’s opening.',
              'Retelling the plot of Paragraphs 1 to 5.',
              'Listing literary terms with no connotation explanations.',
              'An overall atmosphere overview + 3 high-yield micro-quotes analysed cleanly for EACH of the two named paragraphs.',
            ],
            correctAnswer:
              'An overall atmosphere overview + 3 high-yield micro-quotes analysed cleanly for EACH of the two named paragraphs.',
            explanation:
              'Balanced 3 + 3 coverage + dual overviews unlocks 13–15/15.',
            errorGenomeId: 'EG-OB-03',
          },
          {
            id: 'ob3-l3-r2',
            questionText:
              'Why does "velvet hush" score higher than "switched off the tripod lantern"?',
            options: [
              '"Velvet hush" blends tactile softness with silence (synaesthesia), giving rich soothing connotations for the reader.',
              '"Velvet hush" is longer.',
              'Ordinary household lighting objects like brass lanterns never carry sufficient literary connotation to score marks on Q2(d).',
              'Paragraph 4 only accepts nouns.',
            ],
            correctAnswer:
              '"Velvet hush" blends tactile softness with silence (synaesthesia), giving rich soothing connotations for the reader.',
            explanation:
              'Sensory figurative blends yield deep Band 5 connotation chains.',
            errorGenomeId: 'EG-OB-03',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB3-L4: Text B 10-Point Extraction & Distractor/Example Filtering (R5)
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Q3(a) awards 10 Reading Content marks (R5) strictly for distinct general points answering the exact focus question — NEVER for illustrative examples, colorful anecdotes, celebrity names, or specific year/dollar figures. Every wasted word spent on an anecdote pushes real R5 points past the 150-word examiner cutoff line where they score 0!',
        pakistaniMarkLossTrap:
          'Copying impressive numbers ("in 2006 a 7.0 quake off Taiwan snapped nine cables for twelve days") or opening with a 25-word textbook introduction ("Deep-sea cables are very important in the modern world today..."), pushing 3 valid content points beyond word 150.',
        aStarShiftRule:
          'Cut all introductions, anecdotes, and statistics ruthlessly: isolate 10 clean, general content points first, then weave them straight into compact third-person prose under 145 words.',
        urduSummary:
          'Q3(a) سمری میں تمہید، مثالوں، تاریخوں اور اعداد و شمار پر الفاظ ضائع نہ کریں؛ صرف 10 اصل عمومی نکات (R5 points) چنیں تاکہ کوئی نکتہ 150 الفاظ کی حد سے باہر ضائع نہ ہو۔',
        timeAllocationRows: [
          {
            section: 'Underline 10–12 General Points (Strike Anecdotes)',
            marks: 'R5 Plan',
            timeBudget: '12 min',
            targetPace: 'Cross out examples & stats',
          },
          {
            section: 'Draft Continuous Prose (<=145 Words)',
            marks: '20 / 20',
            timeBudget: '25 min',
            targetPace: '10 R5 + 10 W2/W3 concision',
          },
          {
            section: 'Word Count & Lift Audit (<=150w Hard Ceiling)',
            marks: 'Guard',
            timeBudget: '6 min',
            targetPace: 'Trim anything above word 148',
          },
        ],
        microCheck: {
          questionText:
            'A Text B passage explains hazards to undersea cables and mentions: "In 2006, an earthquake near Taiwan damaged nine cables, delaying bank transfers." What belongs in your <=150-word summary?',
          options: [
            'The concise general point: underwater earthquakes / seismic activity can sever cables and disrupt data traffic.',
            'The complete 2006 Taiwan undersea earthquake case study listing exact calendar dates, affected cities, and damaged cable counts.',
            'Your opinion that satellites should replace all cables.',
          ],
          correctAnswer:
            'The concise general point: underwater earthquakes / seismic activity can sever cables and disrupt data traffic.',
          examinerExplanation:
            'Generalize the underlying hazard in 6–8 words; drop the date, country anecdote, and stat.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare anecdote-bloated drafts that trigger the 150-word cutoff against razor-sharp R5 filtering.',
        pairs: [
          {
            id: 'ob3-l4-c1',
            label: 'Stripping Anecdotes & Dates Into Pure R5 Points',
            weakBandLabel: 'Band 2 — Wasted 29 Words on One Example',
            weakScript:
              'For example, in 2006 a huge earthquake off Taiwan snapped nine cables and forced banks in Tokyo to delay transactions for twelve whole days.',
            targetBandLabel: 'Band 5 — 7-Word Pure Content Point',
            targetScript:
              'Submarine earthquakes and seabed landslides also snap cables.',
            examinerAnnotation:
              'Saves 22 words while securing the exact same R5 mark.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l4-c2',
            label: 'Zero Introductory Filler',
            weakBandLabel: 'Band 2 — 22 Words Scoring 0 Marks',
            weakScript:
              'In this passage the author discusses many interesting challenges and difficulties involved in repairing undersea internet cables across the world’s oceans.',
            targetBandLabel: 'Band 5 — Point 1 in Word 1',
            targetScript:
              'Maintaining undersea fibre cables is difficult because trawling nets and ship anchors frequently sever shallow lines.',
            examinerAnnotation:
              'Lands two distinct R5 points inside the opening 16 words.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l4-c3',
            label: 'Zero First-Person Opinion Injection',
            weakBandLabel: 'Band 1 — Opinion Penalty (EG-OB-11)',
            weakScript:
              'I think governments should immediately fine careless fishing trawlers to protect our internet.',
            targetBandLabel: 'Band 5 — Strictly Objective Passage Fact',
            targetScript:
              'Operators consequently bury coastal lines beneath seabed trenches and patrol exclusion corridors.',
            examinerAnnotation:
              'Stays 100% faithful to objective Text B content.',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Decide which lines stay as scoreable R5 points and which distractors get cut immediately.',
        items: [
          {
            id: 'ob3-l4-t1',
            stimulusLine:
              'Text B: "Repair ship Captain Henrik recalls spending Christmas Eve in 2019 eating tinned soup during a North Atlantic gale."',
            questionText: 'Should Captain Henrik’s Christmas dinner appear in your Q3(a) summary?',
            options: [
              'Put it in your conclusion paragraph.',
              'Cut completely — keep only the general point that violent ocean storms delay repair vessels.',
              'Retain the captain’s full surname, expedition year, and tinned-soup anecdote so the continuous summary sounds vivid and concrete.',
            ],
            correctAnswer:
              'Cut completely — keep only the general point that violent ocean storms delay repair vessels.',
            explanation:
              'Personal anecdotes score 0 R5 marks and waste precious word ceiling.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l4-t2',
            stimulusLine:
              'Candidate submits a 172-word summary containing Points 9 and 10 at words 158 and 166.',
            questionText: 'How many R5 marks do Points 9 and 10 receive under Cambridge 1123 Q3(a)?',
            options: [
              'Full R5 content credit as long as your continuous prose stays fluent, accurately punctuated, and completely free of lifting.',
              'Half marks.',
              'Zero marks — examiners draw a strict cutoff after word 150 and do not credit points beyond it.',
            ],
            correctAnswer:
              'Zero marks — examiners draw a strict cutoff after word 150 and do not credit points beyond it.',
            explanation:
              'Anything past word 150 is invisible to Reading Content scoring (EG-OB-02).',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l4-t3',
            stimulusLine:
              'Candidate writes 10 clean points as a numbered 1..10 bulleted list in 125 words.',
            questionText: 'What happens to the 10 Writing Concision/Cohesion marks?',
            options: [
              'Writing marks collapse heavily because Q3(a) strictly requires continuous connected prose, not bullets.',
              'Bullets earn 10/10 for neat layout.',
              'Cleanly indented bullet points are actually preferred by Cambridge Q3(a) markers because they make counting ten points effortless.',
            ],
            correctAnswer:
              'Writing marks collapse heavily because Q3(a) strictly requires continuous connected prose, not bullets.',
            explanation:
              'Continuous prose is mandatory for Band 4–5 Writing marks.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l4-t4',
            stimulusLine:
              'Passage notes: "Each cable is no thicker than a garden hose, yet carries 98% of global data."',
            questionText:
              'If the focus question asks ONLY for "the hazards and operational difficulties of maintaining undersea cables", should you include "98% of global data"?',
            options: [
              'Repeat it twice.',
              'Exclude it — background importance does not answer the specific focus on hazards and repair difficulties.',
              'Feature that dramatic background statistic inside your opening sentence so your summary begins with impressive global context.',
            ],
            correctAnswer:
              'Exclude it — background importance does not answer the specific focus on hazards and repair difficulties.',
            explanation:
              'Stay 100% locked onto the question’s exact focus.',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
      paper1Studio: {
        mode: 'summary_and_precis_compression',
        paperLabel: 'Paper 1 Section B · Q3(a) R5 Extraction & Distractor Filtering (20 Marks)',
        examConditionLabel: '20 Marks (10 R5 + 10 W2/W3) · Strict <=150-Word Cutoff Line',
        passageTitle: 'Mending the Abyss: The Hidden Hazards of Subsea Internet Cables',
        passageIntro:
          'Text B examines the hazards that damage deep-sea fibre-optic cables and the practical difficulties crews face when repairing them.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'Almost ninety-eight percent of intercontinental voice calls, cloud backups, academic lectures, and cross-border financial transfers travel not via orbiting satellites, as many commuters casually assume, but along slender glass fibres no thicker than a household garden hose resting kilometres beneath the ocean surface. Although marine engineers wrap these coastal segments inside double layers of galvanised steel wire armour, the shallow continental shelf remains a perilous neighbourhood. Heavy commercial fishing trawlers dragging weighted bottom nets across the seafloor account for nearly two-thirds of all documented breaks, while careless cargo vessels dropping massive anchors outside designated shipping lanes routinely snag and slice buried data trunks.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'Natural geology poses equally violent threats far beyond busy port corridors. Underwater earthquakes trigger dense, turbulent seabed landslides capable of shearing heavily armoured fibre lines cleanly in half across hundreds of metres. For instance, in December 2006 a magnitude-7.0 tremor near southern Taiwan severed nine major international arteries simultaneously, forcing Tokyo and Singapore banks to delay commercial settlements for twelve tense days. Closer to rocky shorelines, relentless tidal friction gradually grinds protective casings against jagged reefs, while curious deep-water sharks occasionally bite unshielded booster sleeves attracted by faint electromagnetic fields radiating along powered lines.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Once an outage alarm flashes on coastal landing-station monitors, locating and fixing the rupture becomes an extraordinary maritime operation. Pinpointing an exact break thousands of kilometres offshore requires sending calibrated laser light pulses down surviving glass strands to calculate reflection times, yet steep canyons and rough seabed topography can still leave repair ships searching wide ocean corridors in pitch darkness. Worse still, only a tiny global fleet of roughly sixty specialised cable-repair vessels exists worldwide, meaning damaged trunks in remote seas often wait two or three weeks simply for a vessel to steam into position.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Even after a repair ship finally reaches the coordinates overhead, fierce open-ocean gales and towering swells frequently force deck crews to lock down heavy winch cranes and wait idle for days at a time. Veteran Captain Henrik Lindholm fondly remembers spending Christmas Eve in 2019 eating tinned tomato soup on a pitching North Atlantic bridge waiting for fifty-knot winds to subside. Furthermore, operating inside sovereign territorial waters demands slow diplomatic clearances, security escorts, and naval permits from multiple coastal ministries before a single steel grapnel hook may legally touch the seafloor.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Retrieving snapped cable ends from crushing depths exceeding four kilometres tests both precision machinery and human nerve. Crews either pilot remotely operated submarines equipped with hydraulic cutters or drag specialised grapnels slowly across abyssal ooze to haul both fragile ends up into a climate-controlled splicing bay. Inside that sterile onboard cabin, technicians spend up to sixteen uninterrupted hours microscopically aligning and fusing hair-thin glass filaments under high-voltage insulation before lowering the newly mended loop gently back onto the seabed—a painstaking ritual costing millions per outage.',
          },
        ],
        summaryPrecisSpec: {
          maxReadingMarks: 10,
          maxWritingMarks: 10,
          hardWordCeiling: 150,
          recommendedMinWords: 110,
          requiresPrecisTitle: false,
          taskInstruction:
            'In continuous own-words prose of NO MORE THAN 150 WORDS, summarize the hazards that damage subsea cables AND the practical difficulties involved in repairing them. Cut background stats and anecdotes (Taiwan 2006, Captain Henrik, 98% satellite intro).',
          contentPoints: [
            {
              id: 'pt-trawlers',
              label: 'Commercial fishing trawlers / dragged nets severing shallow lines',
              paragraphNumber: 1,
              keywordGroups: [['trawl'], ['fishing', 'net'], ['fishing', 'gear']],
            },
            {
              id: 'pt-anchors',
              label: 'Ship anchors dropped outside lanes snagging or slicing cables',
              paragraphNumber: 1,
              keywordGroups: [['anchor']],
            },
            {
              id: 'pt-quakes-slides',
              label: 'Underwater earthquakes and seabed landslides shearing lines',
              paragraphNumber: 2,
              keywordGroups: [['earthquake'], ['tremor'], ['seismic'], ['landslide']],
            },
            {
              id: 'pt-tidal-abrasion',
              label: 'Tidal currents / rocky reefs abrading protective casings',
              paragraphNumber: 2,
              keywordGroups: [['tidal'], ['reef'], ['rock', 'grind'], ['abrasion'], ['friction'], ['rock', 'wear']],
            },
            {
              id: 'pt-sharks',
              label: 'Sharks / marine predators biting cables drawn by electromagnetic fields',
              paragraphNumber: 2,
              keywordGroups: [['shark'], ['marine', 'bite'], ['predator', 'bite']],
            },
            {
              id: 'pt-pinpointing',
              label: 'Difficulty pinpointing exact fault locations across dark / rugged seabeds',
              paragraphNumber: 3,
              keywordGroups: [['locat'], ['pinpoint'], ['find', 'break'], ['find', 'fault'], ['dark', 'seabed']],
            },
            {
              id: 'pt-scarce-ships',
              label: 'Shortage of specialised repair vessels causing long transit delays',
              paragraphNumber: 3,
              keywordGroups: [['scarce', 'ship'], ['few', 'vessel'], ['limited', 'fleet'], ['shortage', 'ship'], ['wait', 'ship'], ['few', 'ship'], ['small', 'fleet']],
            },
            {
              id: 'pt-storms',
              label: 'Severe ocean storms / rough swells halting recovery work',
              paragraphNumber: 4,
              keywordGroups: [['storm'], ['gale'], ['swell'], ['bad weather'], ['rough sea'], ['high wind']],
            },
            {
              id: 'pt-permits',
              label: 'Slow diplomatic / government clearances needed across coastal territories',
              paragraphNumber: 4,
              keywordGroups: [['permit'], ['clearance'], ['diplomatic'], ['legal', 'permission'], ['ministry'], ['authori']],
            },
            {
              id: 'pt-deep-retrieval-splicing',
              label: 'Extreme ocean depth hauling and painstaking microscopic glass splicing / high cost',
              paragraphNumber: 5,
              keywordGroups: [['splic'], ['microscop'], ['deep', 'haul'], ['retriev', 'depth'], ['fusing', 'glass'], ['expensive', 'repair'], ['costly']],
            },
          ],
          distractorTraps: [
            {
              id: 'trap-taiwan',
              label: '2006 Taiwan earthquake anecdote',
              triggerKeywords: ['taiwan', 'tokyo', 'singapore', '2006'],
              explanation: 'Specific illustrative anecdote — state the general seismic hazard instead.',
            },
            {
              id: 'trap-henrik',
              label: 'Captain Henrik Christmas soup anecdote',
              triggerKeywords: ['henrik', 'christmas', 'tomato soup'],
              explanation: 'Personal anecdote — scores 0 R5 marks and wastes word budget.',
            },
            {
              id: 'trap-98-intro',
              label: 'Background 98% satellite intro',
              triggerKeywords: ['ninety-eight', '98%', 'garden hose'],
              explanation: 'Irrelevant background intro outside the hazards/repair focus.',
            },
          ],
          modelSummaryText:
            'Subsea internet lines suffer damage from both human activity and ocean forces. In shallow coastal waters, dragged fishing nets and misplaced ship anchors frequently slice lines, while deeper offshore, underwater earthquakes, seabed landslides, abrasive rocky tides, and occasional shark bites also rupture casings. Repairing outages proves equally demanding. Pinpointing an exact break across dark, rugged ocean floors is difficult, and because only a small global fleet of specialist vessels exists, remote faults face long transit delays. Once on site, violent storms and rough swells routinely halt work, while obtaining diplomatic permits in territorial waters adds further bottlenecks. Finally, hauling snapped ends from extreme depths requires specialised submersibles or grapnels before technicians undertake lengthy, costly microscopic glass splicing inside sterile onboard cabins.',
        },
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why cutting Captain Henrik’s Christmas story and the 2006 Taiwan anecdote saved your summary from crossing word 150.',
      },
      timedScriptStudio: {
        taskKind: 'summary_150w',
        taskTitle: 'R5 Extraction & Distractor Filtering (<=150w)',
        examConditionLabel: '20 Marks · <=150 Words Continuous Prose',
        targetMinWords: 110,
        targetMaxWords: 148,
        hardWordCeiling: 150,
        stimulusTitle: 'Extract from Mending the Abyss',
        stimulusText:
          'Fishing trawlers dragging nets and careless ship anchors snag lines; underwater earthquakes, rocky tides, and sharks damage cables; scarce vessels, ocean storms, diplomatic permits, deep hauling, and microscopic splicing slow repairs.',
        taskInstruction:
          'Summarize the hazards and repair difficulties in <=150 words of continuous own-words prose.',
        requiredContentAnchors: ['anchor', 'earthquake', 'storm', 'permit'],
        modelResponseTitle: 'A* <=150w Reference',
        modelResponseText:
          'Subsea internet lines face damage from dragged fishing nets, misplaced ship anchors, underwater earthquakes, seabed landslides, rocky tidal abrasion, and shark bites. Repairing faults is equally tough: locating breaks across dark seabeds is slow, specialised ships are scarce, severe storms halt winching, territorial permits cause diplomatic delays, and hauling deep cables for microscopic glass splicing is painstaking and expensive.',
        spokenDefenseQuestion:
          'Name aloud two distractors you deliberately left out of your summary.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l4-r1',
            questionText:
              'Why must specific dates, named individuals, and illustrative statistics be excluded from a Cambridge 1123 Q3(a) summary?',
            options: [
              'Numerical figures, dates, and proper geographical names are strictly disallowed anywhere inside Cambridge Paper 1 continuous summaries.',
              'They are only scored in Paper 2.',
              'They earn zero R5 content marks and consume word budget that pushes genuine general points past the 150-word cutoff.',
              'Examiners dislike reading proper nouns.',
            ],
            correctAnswer:
              'They earn zero R5 content marks and consume word budget that pushes genuine general points past the 150-word cutoff.',
            explanation:
              'Generalize examples into concise R5 concepts (EG-OB-11 + EG-OB-02).',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l4-r2',
            questionText:
              'What happens to a completely valid R5 content point written at word 154 of a 160-word Q3(a) summary?',
            options: [
              'It still receives one full R5 reading mark provided the vocabulary stays own-words and every noun is spelled accurately.',
              'It earns half a mark.',
              'It counts toward Q3(b).',
              'It scores 0 marks because examiners enforce a strict cutoff after word 150.',
            ],
            correctAnswer:
              'It scores 0 marks because examiners enforce a strict cutoff after word 150.',
            explanation:
              'Word 150 is an absolute examiner cutoff line (EG-OB-02).',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB3-L5: Cohesive Continuous Prose Synthesis Under the 150-Word Cutoff
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Half of Cambridge 1123 Q3(a) (10/20 marks) tests Writing Concision, Own-Words Paraphrase, and Cohesion (W2–W3). Listing 10 choppy simple sentences ("First... Also... Another thing...") caps Writing around 5/10; merging 2–3 related points into crisp participial or concessive sentences inside 135–146 words unlocks 9–10/10.',
        pakistaniMarkLossTrap:
          'Stringing ten disconnected "Moreover... Furthermore... Additionally..." sentences together, or copying 6-word chunks straight out of Text B while overshooting 150 words.',
        aStarShiftRule:
          'Synthesize pairs of related points using compact grammar ("Beyond cooling roofs, reflective coatings cut summer power spikes", "While shade trees trap dust, permeable pavements prevent flash runoff") and land strictly between 130 and 148 words.',
        urduSummary:
          '150 الفاظ کے اندر 10 نکات سمیٹنے کے لیے چھوٹے الگ جملوں کے بجائے دو سے تین متعلقہ نکات کو participial اور linking ساختوں میں جوڑ کر رواں اور مختصر پیراگراف بنائیں۔',
        timeAllocationRows: [
          {
            section: 'Group 10 R5 Points Into 4 Thematic Pairs',
            marks: 'Cohesion Plan',
            timeBudget: '5 min',
            targetPace: 'Cooling / Water / Cost / Barriers',
          },
          {
            section: 'Synthesize in 6–7 Compact Sentences',
            marks: '10 W2/W3',
            timeBudget: '20 min',
            targetPace: 'Target 132–146 words total',
          },
          {
            section: '150w Redline & Own-Words Sweep',
            marks: 'Zero Penalty',
            timeBudget: '5 min',
            targetPace: 'Verify 0 lifts & <=150 words',
          },
        ],
        microCheck: {
          questionText:
            'Which sentence merges TWO summary points with Band 5 syntactic compression?',
          options: [
            'White roofs reflect sunlight. Also white roofs reduce indoor air-conditioning bills for residents.',
            'By bouncing harsh sunlight upward, pale roof coatings simultaneously curb indoor air-conditioning bills.',
            'In addition to what was stated before, roofs that are painted white are very helpful in cities.',
          ],
          correctAnswer:
            'By bouncing harsh sunlight upward, pale roof coatings simultaneously curb indoor air-conditioning bills.',
          examinerExplanation:
            'A single 13-word participial structure links both points smoothly in fresh own words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how participial clauses and tight noun phrases compress 32 choppy words down to 16 Band 5 words.',
        pairs: [
          {
            id: 'ob3-l5-c1',
            label: 'Participial Compression of 2 Points',
            weakBandLabel: 'Band 2 (31 words) — Choppy & Wordy',
            weakScript:
              'Another benefit is that cities plant rows of native shade trees. These trees cool busy footpaths for pedestrians. Furthermore, their leaves also filter fine traffic dust out of the air.',
            targetBandLabel: 'Band 5 (13 words) — Seamless Synthesis',
            targetScript:
              'Native street canopies simultaneously shade pedestrian walkways while filtering fine traffic dust.',
            examinerAnnotation:
              'Saves 18 words and earns top W3 syntactic range.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l5-c2',
            label: 'Eliminating Wordy Transition Padding',
            weakBandLabel: 'Band 2 — Bloated Connector',
            weakScript:
              'On the other hand, it is also important to remember that there is a major problem regarding the high upfront cost.',
            targetBandLabel: 'Band 5 — Razor-Sharp Pivot',
            targetScript:
              'However, steep upfront retrofitting costs deter low-income landlords.',
            examinerAnnotation:
              'Cuts 14 filler words in a single stroke.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l5-c3',
            label: 'Rebuilding Lifted Technical Phrases',
            weakBandLabel: 'Band 1 — Verbatim Lifting (EG-OB-01)',
            weakScript:
              'Permeable paving blocks allow monsoon rainwater to seep safely into depleted underground aquifers.',
            targetBandLabel: 'Band 5 — Clean Own-Words Compression',
            targetScript:
              'Porous street tiles channel storm runoff down to replenish groundwater.',
            examinerAnnotation:
              'Zero 4-word lift and 4 words shorter.',
            errorGenomeId: 'EG-OB-01',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Choose the tightest Band 5 synthesis move for each compression dilemma.',
        items: [
          {
            id: 'ob3-l5-t1',
            stimulusLine:
              'Your first draft hits 163 words and already captures all 10 R5 points.',
            questionText: 'What is the highest-scoring way to bring it under 150 words?',
            options: [
              'Cut out the final two valid content points immediately so the total drops safely to 145 words without editing earlier sentences.',
              'Leave it at 163 words and hope the examiner ignores the rule.',
              'Replace wordy connectors ("in addition to this") and fuse two short sentences with participial verbs while preserving all 10 points.',
            ],
            correctAnswer:
              'Replace wordy connectors ("in addition to this") and fuse two short sentences with participial verbs while preserving all 10 points.',
            explanation:
              'Syntactic compression keeps all 10 R5 marks safely inside the 150-word ceiling.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l5-t2',
            stimulusLine:
              'Pair of ideas: (1) reflective roofs bounce solar heat; (2) dark roofs peel less in dusty winds.',
            questionText: 'Which connector links this contrast most economically?',
            options: [
              '"Although reflective coatings deflect heat, accumulated dust quickly dulls their bright finish."',
              '"Reflective coatings deflect heat. And also on the other side, dust makes them dull."',
              '"I believe dust makes white roofs annoying."',
            ],
            correctAnswer:
              '"Although reflective coatings deflect heat, accumulated dust quickly dulls their bright finish."',
            explanation:
              'One concessive clause conveys contrast cleanly in 12 words.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l5-t3',
            stimulusLine:
              'Summary Writing Concision rubric (W2/W3).',
            questionText:
              'Why can a 140-word summary that captures 9/10 points still score only 4/10 on Writing?',
            options: [
              'Because omitting a concluding personal judgment leaves the summary feeling detached and incomplete under Cambridge W2 criteria.',
              'If it lifts multi-word passage chunks verbatim or reads like disjointed bullet fragments.',
              'Because 140 words is under 150.',
            ],
            correctAnswer:
              'If it lifts multi-word passage chunks verbatim or reads like disjointed bullet fragments.',
            explanation:
              'Writing marks reward own-words independence + seamless prose flow.',
            errorGenomeId: 'EG-OB-01',
          },
          {
            id: 'ob3-l5-t4',
            stimulusLine:
              'Target word range for Cambridge 1123 Q3(a) continuous summary.',
            questionText: 'Which target window maximizes both R5 density and safety margin?',
            options: [
              '60–70 words.',
              '155–165 words (wide enough to preserve every passage detail comfortably past the soft guideline).',
              '130–148 words (dense enough for 10 points, safely under the 150w cutoff).',
            ],
            correctAnswer:
              '130–148 words (dense enough for 10 points, safely under the 150w cutoff).',
            explanation:
              'Landing just below 150 gives full content density with zero cutoff risk.',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
      paper1Studio: {
        mode: 'summary_and_precis_compression',
        paperLabel: 'Paper 1 Section B · Q3(a) Cohesive Synthesis & 150w Cutoff (20 Marks)',
        examConditionLabel: '20 Marks (10 R5 + 10 W2/W3) · Live 150-Word Cutoff Visualizer',
        passageTitle: 'Cooling Concrete Cities: Passive Design Against Urban Heat Islands',
        passageIntro:
          'Text B outlines practical ways cities cool dense neighbourhoods using passive architecture and the implementation obstacles urban planners still confront.',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            text: 'During scorching May heatwaves across Lahore, Ahmedabad, and Cairo, dark asphalt boulevards and uninsulated concrete rooftops absorb relentless solar radiation all afternoon and radiate trapped thermal warmth long past midnight, turning crowded inner districts up to six degrees hotter than surrounding irrigated farmland. Rather than relying solely on power-hungry mechanical air conditioners—which overload national grids and vent extra waste heat straight back onto cramped residential lanes—urban architects are reviving proven passive cooling strategies tailored to arid, fast-growing megacities.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            text: 'The fastest low-cost intervention begins directly overhead. Coating dark concrete roofs with lime-based reflective white paint bounces intense solar glare skyward, dropping indoor top-floor ceiling temperatures significantly and trimming peak afternoon electricity demand across low-rise neighbourhoods. Complementing cool roofs, municipal forestry drives plant deep-rooted native shade trees along wide avenues and bus corridors; besides sheltering commuters from direct sun, dense leafy canopies cool adjacent streets through natural transpiration while trapping fine vehicular exhaust dust.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            text: 'Ground-level surfaces matter equally to neighbourhood comfort. Replacing impermeable concrete car parks and courtyard slabs with porous interlocking paving tiles allows sudden monsoon downpours to drain downward, replenishing depleted underground aquifers while reducing flash street flooding and harsh surface glare. Architects are also redesigning civic plazas around shaded arcades, narrow wind-catching courtyards, and evaporative water channels inspired by historic sandstone havelis—for example, a celebrated heritage restoration in Multan won a 2022 design trophy at a gala attended by four hundred foreign delegates.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Nevertheless, scaling passive cooling across entire sprawling metropolises encounters stubborn practical hurdles. First, reflective white roof coatings rapidly lose brightness in dusty industrial corridors and smog-heavy winters, requiring annual re-washing or costly repainting every two summers to stay effective. Second, cash-strapped low-income landlords frequently hesitate to fund upfront roof insulation or porous courtyard retrofits because monthly tenants—rather than building owners—reap the lower utility bills, creating a classic split-incentive deadlock.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Severe water scarcity complicates urban greening projects as well: imported exotic ornamental grass lawns demand heavy summer irrigation that arid cities simply cannot spare, forcing municipal planners to enforce hardy drought-tolerant native species instead. Finally, narrow historic streets already crowded beneath the tarmac with buried telecom and power utility cables leave cramped root space for mature shade trees, while outdated municipal building codes rarely mandate external shading or passive cross-airflow standards for speculative new apartment towers.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Urban planners across South Asia note that passive cooling succeeds fastest when municipal councils coordinate small local incentives rather than waiting for billion-dollar masterplans. Neighbourhood associations that pool bulk limewash purchases, share shade-tree maintenance rosters, and audit new rooftop permits consistently measure cooler evening pavements within two summers. By blending low-tech traditional masonry wisdom with updated municipal regulations, dense cities can protect outdoor workers and elderly residents long before peak seasonal temperatures arrive.',
          },
        ],
        summaryPrecisSpec: {
          maxReadingMarks: 10,
          maxWritingMarks: 10,
          hardWordCeiling: 150,
          recommendedMinWords: 115,
          requiresPrecisTitle: false,
          taskInstruction:
            'In continuous own-words prose of NO MORE THAN 150 WORDS, summarize the passive cooling methods cities use AND the obstacles that hinder wider adoption. Exclude the Multan trophy anecdote and intro temperature figures.',
          contentPoints: [
            {
              id: 'pt-cool-roofs',
              label: 'Reflective white roof coatings deflecting sun / lowering indoor heat & power bills',
              paragraphNumber: 2,
              keywordGroups: [['white', 'roof'], ['reflective', 'roof'], ['pale', 'roof'], ['cool', 'roof'], ['reflective', 'coating']],
            },
            {
              id: 'pt-shade-trees',
              label: 'Native street trees shading walkways, cooling air via evaporation, and filtering dust',
              paragraphNumber: 2,
              keywordGroups: [['tree'], ['canop'], ['forestry']],
            },
            {
              id: 'pt-porous-tiles',
              label: 'Porous / permeable paving tiles draining rainwater to recharge groundwater & curb floods',
              paragraphNumber: 3,
              keywordGroups: [['porous'], ['permeable'], ['paving'], ['drain', 'groundwater']],
            },
            {
              id: 'pt-traditional-courtyards',
              label: 'Shaded arcades, wind-catching courtyards, and evaporative water channels',
              paragraphNumber: 3,
              keywordGroups: [['courtyard'], ['arcade'], ['airflow'], ['water channel'], ['evaporative']],
            },
            {
              id: 'pt-dust-maintenance',
              label: 'Industrial dust dulling white roofs, requiring frequent washing / recoating',
              paragraphNumber: 4,
              keywordGroups: [['dust'], ['re-wash'], ['wash'], ['repaint'], ['recoat'], ['dull']],
            },
            {
              id: 'pt-landlord-incentive',
              label: 'High upfront costs deterring landlords when tenants receive the lower energy bills',
              paragraphNumber: 4,
              keywordGroups: [['landlord'], ['tenant'], ['upfront', 'cost'], ['owner', 'pay']],
            },
            {
              id: 'pt-water-scarcity',
              label: 'Water shortages limiting irrigation / ruling out thirsty ornamental lawns',
              paragraphNumber: 5,
              keywordGroups: [['water', 'scarc'], ['irrigation'], ['drought'], ['thirsty', 'lawn'], ['water', 'shortage']],
            },
            {
              id: 'pt-underground-cables',
              label: 'Cramped streets and underground utility cables restricting tree root space',
              paragraphNumber: 5,
              keywordGroups: [['cable'], ['root', 'space'], ['narrow', 'street'], ['utility']],
            },
            {
              id: 'pt-outdated-codes',
              label: 'Outdated municipal building codes failing to mandate passive shading / ventilation',
              paragraphNumber: 5,
              keywordGroups: [['building code'], ['regulation'], ['rule'], ['mandate'], ['policy']],
            },
            {
              id: 'pt-ac-waste-heat',
              label: 'Passive designs reduce reliance on air-conditioning units that vent extra heat outdoors',
              paragraphNumber: 1,
              keywordGroups: [['air-condition'], ['air condition'], ['electricity', 'demand'], ['cooling', 'bill'], ['power', 'spike']],
            },
          ],
          distractorTraps: [
            {
              id: 'trap-multan',
              label: '2022 Multan design trophy anecdote',
              triggerKeywords: ['multan', 'trophy', 'four hundred', 'delegates'],
              explanation: 'Illustrative ceremony anecdote — earns 0 R5 marks.',
            },
            {
              id: 'trap-cities',
              label: 'Opening city roster / 6-degree stat',
              triggerKeywords: ['ahmedabad', 'cairo', 'six degrees'],
              explanation: 'Introductory backdrop outside methods and obstacles.',
            },
          ],
          modelSummaryText:
            'Cities reduce dependence on heat-venting air conditioners through affordable passive cooling. Applying pale roof coatings deflects harsh sun to cut cooling bills, while native avenue trees shade pedestrians, lower heat naturally, and filter grime. Meanwhile, porous paving blocks channel storm water underground to limit flooding, alongside breezeway courtyards, covered arcades, and cooling channels. Yet wider rollout faces stubborn barriers. Airborne grime soon dulls bright roofs, requiring regular washing or recoating, while building owners resist upfront upgrades whose lower bills benefit tenants. Moreover, water shortages bar thirsty ornamental lawns in favour of drought-resilient planting, underground utility cables cramp tree roots beneath tight streets, and outdated municipal regulations rarely enforce passive airflow on new apartment projects.',
        },
        spokenDefenseQuestion:
          'In 25 seconds, read aloud one sentence where you combined two passive cooling methods without exceeding 150 words.',
      },
      timedScriptStudio: {
        taskKind: 'summary_150w',
        taskTitle: 'Cohesive <=150w Synthesis Sprint',
        examConditionLabel: '20 Marks · <=150 Words Hard Ceiling',
        targetMinWords: 115,
        targetMaxWords: 148,
        hardWordCeiling: 150,
        stimulusTitle: 'Extract from Cooling Concrete Cities',
        stimulusText:
          'Reflective roofs, native trees, porous paving, and shaded courtyards cool urban blocks; however, dust maintenance, landlord cost gaps, water scarcity, buried cables, and weak building codes slow adoption.',
        taskInstruction:
          'Write a cohesive continuous summary inside 130–148 words.',
        requiredContentAnchors: ['roof', 'tree', 'porous', 'landlord', 'code'],
        modelResponseTitle: 'A* <=150w Synthesis Reference',
        modelResponseText:
          'Cities combat extreme urban heat by applying reflective roof coatings to lower indoor temperatures and electricity demand, planting native trees to shade lanes and trap dust, installing porous paving to recharge groundwater, and reviving shaded courtyards and water channels. However, wider rollout stalls because dust quickly dulls white roofs, landlords resist upfront costs benefiting tenants, water shortages limit greenery, buried cables restrict tree roots, and outdated building codes omit passive standards.',
        spokenDefenseQuestion:
          'Explain aloud how you kept your draft comfortably inside 145 words.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l5-r1',
            questionText:
              'Which syntactic technique best compresses two summary points while earning Band 5 Writing Cohesion (W2–W3)?',
            options: [
              'Formatting points as 10 numbered bullets.',
              'Linking related points with concise participial or concessive clauses ("Beyond shading lanes, street canopies trap traffic dust").',
              'Starting every single sentence with "Furthermore, another point is that...".',
              'Compressing all ten content points into one breathless 145-word run-on sentence joined solely by commas to maximize speed.',
            ],
            correctAnswer:
              'Linking related points with concise participial or concessive clauses ("Beyond shading lanes, street canopies trap traffic dust").',
            explanation:
              'Participial and concessive synthesis maximizes density and elegance.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l5-r2',
            questionText:
              'Why is a 138-word own-words summary safer than a 150-word draft right on the line?',
            options: [
              'Cambridge 1123 Q3(a) enforces an unstated 100-word soft cap where examiners stop crediting complex connectives past word 100.',
              'Short drafts skip Reading marks.',
              'Hyphenated words may be counted differently by markers, so a 5–12 word buffer guarantees zero points are lost past the cutoff.',
              'Examiners deduct marks for writing 149 words.',
            ],
            correctAnswer:
              'Hyphenated words may be counted differently by markers, so a 5–12 word buffer guarantees zero points are lost past the cutoff.',
            explanation:
              'Leaving a slight margin keeps every R5 point safely above the examiner’s line.',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB3-L6: FBISE / BISE 1/3 Précis & Suitable Title Mastery
   * ======================================================================== */
  {
    slot: OB3_LESSON_SLOTS[5]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Pakistani Federal Board (FBISE SLO) and Provincial BISE English papers award 8–10 high-ROI marks for an unseen 1/3 Précis + Suitable Title. Board examiners check four non-negotiables: (1) strict ~1/3 length of the core passage (±5 words), (2) concise 3–7 word noun-phrase Title with no full stop, (3) strict third-person indirect objective voice (zero "I think" / "we should"), and (4) single continuous paragraph in fresh own words.',
        pakistaniMarkLossTrap:
          'Forgetting the Title completely (instant -2 marks), copying the first and last sentences of the original passage verbatim, or injecting moral sermons ("We should all stop using smartphones immediately!").',
        aStarShiftRule:
          'Count the core extract’s exact words (270w -> target 85–95w), write a crisp 4–6 word noun-phrase Title first, distill the central thesis + supporting causes/remedies in third-person prose, and strip every tangential anecdote.',
        urduSummary:
          'FBISE اور BISE کے 1/3 پریسی (Précis) میں اصل عبارت کے تقریباً ایک تہائی الفاظ (270 میں سے 85 تا 95 الفاظ)، 4 سے 6 الفاظ کا جامع عنوان (Title) اور غیر جانبدار تھرڈ پرسن انداز لازمی رکھیں۔',
        timeAllocationRows: [
          {
            section: 'Count Core Extract & Isolate 6–8 Core Ideas',
            marks: 'Plan',
            timeBudget: '6 min',
            targetPace: '270w core -> 90w ±5 target',
          },
          {
            section: 'Draft 4–6 Word Noun-Phrase Title',
            marks: '2 / 10',
            timeBudget: '2 min',
            targetPace: 'Zero full stop, zero "I/we"',
          },
          {
            section: 'Draft Single Continuous 1/3 Paragraph',
            marks: '8 / 10',
            timeBudget: '14 min',
            targetPace: 'Own words + objective voice',
          },
        ],
        microCheck: {
          questionText:
            'Which heading earns full FBISE / BISE Précis Title marks for a passage on digital distraction and deep reading?',
          options: [
            'Reading.',
            'We must stop checking phones because reading deeply is very important for students.',
            'Digital Distraction and Deep Reading',
          ],
          correctAnswer: 'Digital Distraction and Deep Reading',
          examinerExplanation:
            'A crisp 5-word objective noun phrase captures the central tension with zero full-stop sentence clutter.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare common Pakistani board précis traps against 10/10 FBISE/BISE models.',
        pairs: [
          {
            id: 'ob3-l6-c1',
            label: 'Précis Title Precision (2 Marks)',
            weakBandLabel: 'Band 1 (0/2) — Full Sentence / Preachy',
            weakScript:
              'Title: In this passage the writer tells us that smartphones are destroying our focus.',
            targetBandLabel: 'Band 5 (2/2) — Crisp 5-Word Noun Phrase',
            targetScript: 'Title: Attention Fragmentation and Deep Reading',
            examinerAnnotation:
              'Concise, objective, 5 words, zero first-person pronouns or trailing full stop.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l6-c2',
            label: 'Strict Third-Person Objective Register',
            weakBandLabel: 'Band 1 — Moralizing Sermon (EG-OB-11)',
            weakScript:
              'I believe teenagers today should throw away social media because we are ruining our brains.',
            targetBandLabel: 'Band 5 — Calm Indirect Third-Person',
            targetScript:
              'Constant digital alerts fracture sustained concentration, conditioning young readers to skim rather than absorb complex arguments.',
            examinerAnnotation:
              'Reports the passage’s thesis accurately with zero personal lecturing.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l6-c3',
            label: 'Hitting the Exact 1/3 Ceiling (~90 Words)',
            weakBandLabel: 'Band 2 — 138 Words (Over Half Length!)',
            weakScript:
              'Copies 50% of the passage including a 1995 library survey and ancient printing history.',
            targetBandLabel: 'Band 5 — 88 Words (Exact 1/3 of 270w)',
            targetScript:
              'Compresses every core cause, cognitive cost, and reading remedy into one tight 88-word paragraph.',
            examinerAnnotation:
              'Honours strict 1/3 board length discipline.',
            errorGenomeId: 'EG-OB-02',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four FBISE / BISE Précis rules before drafting your 1/3 response.',
        items: [
          {
            id: 'ob3-l6-t1',
            stimulusLine:
              'Core board passage length = 270 words.',
            questionText: 'What is the ideal FBISE / BISE précis word window?',
            options: [
              '85–95 words (exact 1/3 ±5 words), excluding the short Title.',
              '150–180 words of continuous prose, matching Cambridge O-Level 1123 Q3(a) guidelines.',
              '35 words.',
            ],
            correctAnswer:
              '85–95 words (exact 1/3 ±5 words), excluding the short Title.',
            explanation:
              'Staying inside 1/3 ±5 words satisfies strict board length rules.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob3-l6-t2',
            stimulusLine:
              'Title candidate: "Smartphones are ruining reading habits."',
            questionText: 'Why do board examiners prefer "Digital Fragmentation and Deep Reading" instead?',
            options: [
              'FBISE and BISE précis headings must form a complete twelve-word declarative sentence ending with an exclamation mark or full stop.',
              'A précis title should be a concise 3–8 word noun phrase rather than a finite sentence ending in a full stop.',
              'Smartphones cannot appear in headings.',
            ],
            correctAnswer:
              'A précis title should be a concise 3–8 word noun phrase rather than a finite sentence ending in a full stop.',
            explanation:
              'Nominalized headings look polished and academic.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l6-t3',
            stimulusLine:
              'Opening line of a board précis: "The author says in this paragraph that..."',
            questionText: 'Why should you cut "The author says..." from a précis?',
            options: [
              'Board examiners ban the word "author".',
              'Pakistani Board précis scripts must adopt an engaged first-person voice so examiners see direct student reflection on the passage.',
              'It wastes 6–8 precious words; state the ideas directly in concise third-person prose.',
            ],
            correctAnswer:
              'It wastes 6–8 precious words; state the ideas directly in concise third-person prose.',
            explanation:
              'Direct objective phrasing maximizes precision inside 90 words.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l6-t4',
            stimulusLine:
              'Passage includes an extra background paragraph citing a 1998 library census in Oxford.',
            questionText: 'How should you handle tangential background stats in a 1/3 précis?',
            options: [
              'Exclude the tangential census completely so all 90 words preserve the core argument.',
              'Make the 1998 census half your précis.',
              'Replace the outdated census with modern Pakistani statistical estimates from memory to strengthen the factual relevance of your précis.',
            ],
            correctAnswer:
              'Exclude the tangential census completely so all 90 words preserve the core argument.',
            explanation:
              'Only central theses, causes, impacts, and remedies belong in a 1/3 précis.',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
      paper1Studio: {
        mode: 'summary_and_precis_compression',
        paperLabel: 'FBISE / BISE Section B · 1/3 Précis & Suitable Title Mastery (20 Marks)',
        examConditionLabel: '20 Marks · 270w Core Extract -> <=95w 1/3 Précis + 3–8w Title',
        passageTitle: 'The Quiet Erosion of Deep Reading in an Age of Endless Feeds',
        passageIntro:
          'Compress the 270-word core analytical extract ([¶1]–[¶3]) into an objective 1/3 third-person précis (<=95 words) with a suitable 3–8 word Title, excluding the tangential historical notes in [¶4]–[¶5].',
        paragraphs: [
          {
            id: 'p1',
            number: 1,
            label: '[¶1]',
            isSpotlightExtract: true,
            text: 'Human brains did not evolve with a built-in circuit for sustained reading; instead, deep literacy is a fragile neural habit painstakingly sculpted through years of uninterrupted immersion in long texts. Today, however, constant phone alerts, infinite scroll feeds, and rapid headline snippets train young minds to scan surfaces impatiently rather than dwell inside layered prose. Whenever a reader glances away every forty seconds to verify a fresh notification, working memory resets before complex ideas can link together into durable understanding.',
          },
          {
            id: 'p2',
            number: 2,
            label: '[¶2]',
            isSpotlightExtract: true,
            text: 'The intellectual cost extends far beyond slower examination comprehension. Deep reading nurtures two rare civic capacities: analytical scepticism—the patience to test weak evidence against counter-arguments—and imaginative empathy, built by inhabiting unfamiliar perspectives across entire chapters. When hurried skimming becomes a student’s default reflex, subtle irony disappears, nuanced debates collapse into tribal slogans, and sustained independent reasoning quietly withers under algorithmic distraction.',
          },
          {
            id: 'p3',
            number: 3,
            label: '[¶3]',
            isSpotlightExtract: true,
            text: 'Reclaiming deep attention does not demand abandoning modern digital tools altogether, nor retreating into nostalgic hostility toward technology. Rather, educators and families can rebuild cognitive stamina through deliberate daily boundaries: scheduling distraction-free paper reading blocks, silencing non-urgent alerts during study hours, and encouraging reflective margin notes that slow the eye back down to the pace of genuine thought.',
          },
          {
            id: 'p4',
            number: 4,
            label: '[¶4]',
            text: 'Historical context (background distractor — exclude from 1/3 précis): In 1998, a municipal library census in Oxford recorded four hundred thousand paperback loans across twelve winter weeks, showing cyclical dips around festive holidays and wet January weekends. Centuries earlier, seventeenth-century European pamphleteers and bustling coffeehouse critics had similarly worried that printed daily newspapers and inexpensive pocket broadsheets would permanently distract university scholars from studying classical Latin folios, reminding historians that every new publishing format sparks nostalgic public debate.',
          },
          {
            id: 'p5',
            number: 5,
            label: '[¶5]',
            text: 'Publisher anecdote (background distractor — exclude from 1/3 précis): Last autumn a veteran Karachi bookshop owner on Tariq Road joked during a lively weekend radio interview that some corporate buyers still order thick leather-bound hardcovers and gilt-edged encyclopaedias mainly to decorate home bookshelves behind remote video calls, sparking amused chatter across local evening talk shows, lifestyle podcasts, and Sunday newspaper columns about the theatre of modern home offices without adding any concrete evidence on student reading endurance.',
          },
          {
            id: 'p6',
            number: 6,
            label: '[¶6]',
            text: 'Exhibition note (background distractor — exclude from 1/3 précis): Earlier this winter, a travelling stationery fair in Islamabad displayed antique brass fountain pens, hand-stitched linen bookmarks, embossed leather reading journals, and scented desk candles imported from three continents. Hundreds of weekend visitors queued patiently along the pavilion corridors to photograph calligraphy demonstrations, compare fountain-pen ink shades, collect stamped exhibition postcards, and record short aesthetic reels for social media channels, illustrating how bookish decor and literary souvenirs remain wildly fashionable among urban commuters even when uninterrupted long-form reading habits face relentless daily digital competition across busy modern households.',
          },
        ],
        summaryPrecisSpec: {
          maxReadingMarks: 10,
          maxWritingMarks: 10,
          hardWordCeiling: 95,
          recommendedMinWords: 72,
          requiresPrecisTitle: true,
          sourceWordCount: 270,
          taskInstruction:
            'Provide a crisp 3–8 word Précis Title AND compress the 270-word core passage ([¶1]–[¶3]) into ONE objective third-person paragraph of NO MORE THAN 95 WORDS (target 78–92w). Exclude [¶4]–[¶5] background anecdotes and all personal opinions.',
          contentPoints: [
            {
              id: 'pt-acquired-habit',
              label: 'Deep reading is a fragile learned habit requiring uninterrupted focus',
              paragraphNumber: 1,
              keywordGroups: [['learned'], ['habit'], ['acquired'], ['fragile'], ['uninterrupted'], ['neural'], ['built']],
            },
            {
              id: 'pt-alerts-skimming',
              label: 'Frequent digital notifications and endless feeds encourage shallow skimming',
              paragraphNumber: 1,
              keywordGroups: [['alert'], ['notification'], ['scroll'], ['feed'], ['skim'], ['digital', 'distract']],
            },
            {
              id: 'pt-memory-reset',
              label: 'Constant interruptions disrupt working memory / block durable comprehension',
              paragraphNumber: 1,
              keywordGroups: [['memory'], ['comprehension'], ['understanding'], ['interrupt'], ['fragment']],
            },
            {
              id: 'pt-critical-reasoning',
              label: 'Sustained reading builds critical scepticism / testing evidence',
              paragraphNumber: 2,
              keywordGroups: [['sceptic'], ['skeptic'], ['critical'], ['analytical'], ['evidence'], ['reason']],
            },
            {
              id: 'pt-empathy',
              label: 'Long texts cultivate empathy by exploring unfamiliar perspectives',
              paragraphNumber: 2,
              keywordGroups: [['empathy'], ['perspective'], ['viewpoint'], ['imaginative']],
            },
            {
              id: 'pt-slogans-loss',
              label: 'Habitual skimming erodes nuance, irony, and independent thought into slogans',
              paragraphNumber: 2,
              keywordGroups: [['slogan'], ['nuance'], ['irony'], ['independent', 'thought'], ['debate']],
            },
            {
              id: 'pt-no-tech-ban',
              label: 'Recovery does not require rejecting modern technology outright',
              paragraphNumber: 3,
              keywordGroups: [['not', 'abandon'], ['not', 'reject'], ['without', 'abandon'], ['without', 'reject'], ['ban', 'tech'], ['keep', 'tech'], ['balance']],
            },
            {
              id: 'pt-paper-blocks',
              label: 'Deliberate distraction-free print reading sessions rebuild mental stamina',
              paragraphNumber: 3,
              keywordGroups: [['print'], ['paper', 'reading'], ['offline'], ['uninterrupted', 'session'], ['daily', 'boundar'], ['stamina']],
            },
            {
              id: 'pt-mute-alerts',
              label: 'Silencing non-essential alerts during study protects concentration',
              paragraphNumber: 3,
              keywordGroups: [['silenc'], ['muting'], ['mute'], ['switch off'], ['turn off'], ['study', 'hour']],
            },
            {
              id: 'pt-margin-notes',
              label: 'Reflective note-taking / margin annotations slow reading into deep thought',
              paragraphNumber: 3,
              keywordGroups: [['note'], ['annotat'], ['margin'], ['reflect']],
            },
          ],
          distractorTraps: [
            {
              id: 'trap-oxford',
              label: '1998 Oxford library census distractor',
              triggerKeywords: ['oxford', '1998', 'latin folios', 'pamphleteer'],
              explanation: 'Background historical distractor in ¶4 — exclude from 1/3 précis.',
            },
            {
              id: 'trap-karachi-bookshop',
              label: 'Karachi hardcover video-call joke',
              triggerKeywords: ['karachi', 'bookshop', 'hardcover', 'video call'],
              explanation: 'Tangential publisher anecdote in ¶5 — exclude from 1/3 précis.',
            },
          ],
          modelTitle: 'Attention Fragmentation and Deep Reading',
          modelSummaryText:
            'Deep literacy is a fragile learned habit requiring uninterrupted focus, yet constant phone notifications and rapid feeds promote shallow skimming that resets memory and weakens comprehension. Consequently, habitual skimming erodes critical evidence-checking, empathy for unfamiliar viewpoints, and nuanced independent thought into simplistic slogans. Restoring mental stamina does not require rejecting digital tools outright; instead, deliberate daily boundaries—such as offline print reading blocks, muting non-essential alerts during study, and reflective margin note-taking—slow attention back down to genuine thought.',
        },
        spokenDefenseQuestion:
          'In 25 seconds, explain aloud why your précis title uses a concise noun phrase and why Paragraphs 4 and 5 were excluded.',
      },
      timedScriptStudio: {
        taskKind: 'board_precis',
        taskTitle: 'FBISE / BISE 1/3 Précis + Suitable Title',
        examConditionLabel: '20 Marks · <=95 Words + 3–8 Word Title',
        targetMinWords: 72,
        targetMaxWords: 95,
        hardWordCeiling: 95,
        stimulusTitle: 'Extract from Quiet Erosion of Deep Reading',
        stimulusText:
          'Deep literacy is sculpted through uninterrupted reading; phone alerts encourage skimming that disrupts memory and weakens critical reasoning and empathy; boundaries like print blocks, muted alerts, and margin notes rebuild stamina without rejecting technology.',
        taskInstruction:
          'Write "Title: ..." followed by a <=95-word objective third-person précis.',
        requiredContentAnchors: ['title', 'skimming', 'empathy', 'note'],
        modelResponseTitle: 'A1 FBISE / BISE 1/3 Précis Reference',
        modelResponseText:
          'Title: Attention Fragmentation and Deep Reading\n\nDeep literacy is a fragile learned habit requiring uninterrupted focus, yet constant alerts encourage shallow skimming that disrupts memory and erodes critical reasoning, empathy, and nuanced thought into slogans. Rebuilding stamina does not require rejecting technology; deliberate daily offline print blocks, muted study notifications, and reflective margin notes restore genuine concentration.',
        spokenDefenseQuestion:
          'Explain aloud how you verified third-person objectivity across your précis.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob3-l6-r1',
            questionText:
              'Which combination satisfies all FBISE / BISE 1/3 Précis mark-scheme rules?',
            options: [
              'A 3–8 word objective noun-phrase Title + single continuous third-person own-words paragraph around 1/3 of core length with zero personal opinions.',
              'Omitting a heading while organizing a 200-word numbered bullet list that closes with motivational civic advice ("We must read more!").',
              'Copying the first and last sentences of the original passage verbatim.',
              'Writing a 12-word full sentence with a full stop as the title.',
            ],
            correctAnswer:
              'A 3–8 word objective noun-phrase Title + single continuous third-person own-words paragraph around 1/3 of core length with zero personal opinions.',
            explanation:
              'Exact length, crisp heading, and third-person own words guarantee full précis marks.',
            errorGenomeId: 'EG-OB-11',
          },
          {
            id: 'ob3-l6-r2',
            questionText:
              'Why does "I think students should silence their phones" lose précis marks even if it agrees with the passage?',
            options: [
              'Only past tense is allowed in board exams.',
              'First-person opinion ("I think") breaks the mandatory objective third-person précis register (EG-OB-11).',
              'The word "phones" is informal.',
              'Effective FBISE précis responses must critically challenge the author’s main thesis rather than echoing the original stance neutrally.',
            ],
            correctAnswer:
              'First-person opinion ("I think") breaks the mandatory objective third-person précis register (EG-OB-11).',
            explanation:
              'Always report ideas objectively without personal pronouns.',
            errorGenomeId: 'EG-OB-11',
          },
        ],
      },
    },
  },
];
