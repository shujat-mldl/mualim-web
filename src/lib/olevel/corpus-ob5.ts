import type {
  OlevelAuthoredLessonEntry,
  OlevelLessonCatalogItem,
} from '../../types/olevel.ts';

/**
 * Full OB5 Paper 2 Composition & Pakistani Board Discursive Essay Corpus —
 * 8 deep 5-Stage lessons (`ob5-l1`..`ob5-l8`) covering Cambridge 1123 Sec B (25m),
 * IGCSE 0500 (40m), and FBISE/BISE 250–300w Discursive Essays. Includes 4-Zone
 * Spatial/Narrative Planners, Plot-Drift / Cliché / Tense-Slide Guardrails,
 * Band 3 -> Band 5 Redline Surgery, and Blind Examiner Calibration.
 */

const BRIDGE_CLAIM = {
  coreUnitId: 'u7',
  coreLessonId: 'u7-l1',
  coreUnitNumber: 19,
  coreLessonTitle: 'Spotting the Author’s Main Claim & Evidence',
  prerequisiteSkillLabel: 'Claim & Evidence Tracking',
} as const;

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

export const OB5_LESSON_SLOTS: readonly OlevelLessonCatalogItem[] = [
  {
    id: 'ob5-l1',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 1,
    title: 'Descriptive Architecture: 4-Zone Spatial Camera Planning',
    summary:
      'Structure 350–450 word atmospheric descriptions across shifting light, sound, and texture.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W2_organize_structure'],
    errorGenomeFocus: ['EG-OB-04'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l2',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 2,
    title: 'Micro-Sensory Verbs & Restrained Metaphor (Zero Purple Prose)',
    summary:
      'Replace thesaurus-stuffed clichés with exact physical verbs and understated imagery.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-06'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_PARAPHRASE],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l3',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 3,
    title: 'Narrative Craft: Single-Scene Stakes & Opening In Medias Res',
    summary:
      'Start inside tension with 2 grounded characters instead of sprawling 5-year biographies.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W2_organize_structure'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l4',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 4,
    title: 'Pacing Climax, Controlled Dialogue & Earned Quiet Endings',
    summary:
      'Use sparse dialogue punctuation and rhythmic short sentences to land memorable resolutions.',
    deliveryWave: 3,
    estimatedTotalMin: 34,
    targetAos: ['W1_articulate_experience', 'W3_vocab_sentence_range'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_SPEAK],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l5',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 5,
    title:
      'Sentence Variety & Punctuation Mastery (Semicolons, Colons, Em-Dashes)',
    summary:
      'Eliminate comma splices and showcase intentional syntax control for Band 5 W5 marks.',
    deliveryWave: 3,
    estimatedTotalMin: 30,
    targetAos: ['W3_vocab_sentence_range', 'W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-07'],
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
    id: 'ob5-l6',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 6,
    title: 'Narrative & Essay Tense Consistency & Subject-Verb Proofreading',
    summary:
      'Run a rapid 4-minute finite-verb audit to eradicate past/present sliding.',
    deliveryWave: 3,
    estimatedTotalMin: 28,
    targetAos: ['W5_spag_accuracy'],
    errorGenomeFocus: ['EG-OB-10'],
    trackRelevance: ['cambridge_1123', 'igcse_0500', 'pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_FORMAL],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l7',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 7,
    title: 'FBISE / BISE 250–300 Word Discursive & Analytical Essays',
    summary:
      'Board-exclusive Matric/FSc discursive essay workshop: craft tightly thesis-driven arguments with real Pakistani civic evidence and zero cramming.',
    deliveryWave: 3,
    estimatedTotalMin: 32,
    targetAos: ['W2_organize_structure', 'BOARD_slo_precis_translation'],
    errorGenomeFocus: ['EG-OB-06', 'EG-OB-08'],
    trackRelevance: ['pak_fbise_bise'],
    coreUnitBridges: [BRIDGE_DIPLOMATIC],
    contentStatus: 'authored',
  },
  {
    id: 'ob5-l8',
    moduleId: 'ob5',
    moduleCode: 'OB5',
    orderIndex: 8,
    title: 'Composition Redline Surgery: Band 3 Cliché Script -> Band 5 A*',
    summary:
      'Excise melodrama, plot drift, and comma splices across full 400-word benchmark essays.',
    deliveryWave: 3,
    estimatedTotalMin: 36,
    targetAos: [
      'W1_articulate_experience',
      'W3_vocab_sentence_range',
      'W5_spag_accuracy',
    ],
    errorGenomeFocus: ['EG-OB-04', 'EG-OB-06', 'EG-OB-07'],
    trackRelevance: ['cambridge_1123', 'igcse_0500'],
    coreUnitBridges: [BRIDGE_CLAIM],
    contentStatus: 'authored',
  },
];

export const OB5_AUTHORED_LESSONS: readonly OlevelAuthoredLessonEntry[] = [
  /* ==========================================================================
   * OB5-L1: Descriptive Architecture: 4-Zone Spatial Camera Planning
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[0]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Cambridge 1123 Paper 2 Section B (25 marks) and IGCSE 0500 Paper 2 Section B (40 marks) offer Descriptive and Narrative titles side by side. The #1 reason strong students drop from Band 5 to Band 2 on a Descriptive title is Plot Drift (EG-OB-04): turning a sensory scene into a sequential action story ("First we woke up... suddenly a thief grabbed a bag... finally we went home").',
        pakistaniMarkLossTrap:
          'Writing a diary recount of arriving, shopping, witnessing a robbery, and driving back home instead of moving an observer’s camera deliberately across space, light, sound, and texture.',
        aStarShiftRule:
          'Plan strictly with the 4-Zone Spatial Camera before drafting: Zone 1 Wide Panorama -> Zone 2 Mid-Ground Motion & Sound -> Zone 3 Micro-Sensory Close-Up -> Zone 4 Shifting Light / Atmosphere Finale.',
        urduSummary:
          'Descriptive مضمون کو ہرگز کہانی (plot) نہ بنائیں؛ کیمرے کی طرح 4 حصوں (وسیع منظر، درمیانی حرکت، باریک حسی تفصیل، اور روشنی یا ماحول کی تبدیلی) میں منظر کشی کریں۔',
        timeAllocationRows: [
          {
            section: '5-Min 4-Zone Spatial Camera Plan',
            marks: 'W2 Shape',
            timeBudget: '5 min',
            targetPace: '4 zones + 2 sensory nouns each',
          },
          {
            section: 'Draft 350–450w Atmospheric Prose',
            marks: '25 / 50',
            timeBudget: '42 min',
            targetPace: '~100w per spatial zone',
          },
          {
            section: 'Plot-Drift & Punctuation Audit',
            marks: 'W5 Guard',
            timeBudget: '8 min',
            targetPace: 'Verify zero "suddenly / finally" plot',
          },
        ],
        microCheck: {
          questionText:
            'Title: "Describe a wholesale fruit and spice market just before dawn." Which structural plan unlocks Band 5 W2 without Plot Drift?',
          options: [
            '1. Wide blue-black courtyard under sodium lamps -> 2. Mid-ground wooden crates, porters & scale clatter -> 3. Close-up on wet citrus peel, crushed cardamom & brass weights -> 4. First pink sunlight transforming steam and shadow.',
            '1. Explaining why fruit vitamins are healthy for Pakistan’s economy.',
            '1. Waking up late at 4 a.m. in a rush -> 2. Minibus tyre bursts midway down the bypass -> 3. Chasing a pickpocket through narrow bazaar lanes -> 4. Returning home triumphantly for morning tea with the family.',
          ],
          correctAnswer:
            '1. Wide blue-black courtyard under sodium lamps -> 2. Mid-ground wooden crates, porters & scale clatter -> 3. Close-up on wet citrus peel, crushed cardamom & brass weights -> 4. First pink sunlight transforming steam and shadow.',
          examinerExplanation:
            'Moving spatially across light, sound, and tactile close-ups keeps 100% atmospheric focus.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Compare sequential plot-drift recounts against deliberate 4-zone spatial architecture.',
        pairs: [
          {
            id: 'ob5-l1-c1',
            label: 'Spatial Camera Entry vs. Diary Recount',
            weakBandLabel: 'Band 2 — Plot Drift Opener (EG-OB-04)',
            weakScript:
              'First I woke up early at four o’clock and drove with my uncle to the fruit market to buy mangoes for my grandmother.',
            targetBandLabel: 'Band 5 — Wide Atmospheric Panorama',
            targetScript:
              'Half an hour before sunrise, the wholesale courtyard hummed beneath sputtering sodium lamps that cast long amber pools across damp cobblestones.',
            examinerAnnotation:
              'Drops the reader straight into light, sound, and wet surface texture.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l1-c2',
            label: 'Micro-Sensory Close-Up vs. Flat Listing',
            weakBandLabel: 'Band 2 — Vague Summary',
            weakScript:
              'There were many nice fruits, vegetables, and spices everywhere and it smelled good.',
            targetBandLabel: 'Band 5 — Concrete Olfactory & Tactile Zoom',
            targetScript:
              'Split pomegranate rinds leaked ruby juice across rough pine slats; beside them, burlap sacks breathed sharp waves of bruised coriander, green cardamom, and wet river mud.',
            examinerAnnotation:
              'Replaces "nice/good" with physical colour, texture, and layered scent.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l1-c3',
            label: 'Atmospheric Shift Finale vs. "Then We Went Home"',
            weakBandLabel: 'Band 1 — Diary Ending',
            weakScript:
              'Finally we finished shopping and drove home happily before breakfast.',
            targetBandLabel: 'Band 5 — Shifting Light Resolution',
            targetScript:
              'Slowly, pale apricot light bleached the overhead lamps into faint glass shells; the market’s frantic nocturnal murmur settled into the brisk daytime clatter of shop shutters rising along the avenue.',
            examinerAnnotation:
              'Provides satisfying structural closure purely through shifting light and sound.',
            errorGenomeId: 'EG-OB-04',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Diagnose four Descriptive architecture rules before opening the planner.',
        items: [
          {
            id: 'ob5-l1-t1',
            stimulusLine:
              'Descriptive title: "Describe a railway waiting room during a winter fog delay."',
            questionText: 'Which development breaks the Descriptive genre lock?',
            options: [
              'Closing as morning sun burns thin gold streaks through frosted glass.',
              'Suddenly a mysterious spy drops a briefcase and a ten-minute chase breaks out across the tracks.',
              'Zooming from fog-blurred skylights to steaming clay teacups and the muffled rhythmic cough of an idling engine.',
            ],
            correctAnswer:
              'Suddenly a mysterious spy drops a briefcase and a ten-minute chase breaks out across the tracks.',
            explanation:
              'Action plots turn Descriptive scripts into Narrative drift (EG-OB-04).',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l1-t2',
            stimulusLine:
              'Target word count for Cambridge 1123 Paper 2 Section B Composition.',
            questionText: 'What is the official target length window?',
            options: [
              '150 words.',
              '900 words of unedited stream-of-consciousness prose spanning four pages.',
              '350–450 tightly crafted words across 4 cohesive paragraphs.',
            ],
            correctAnswer:
              '350–450 tightly crafted words across 4 cohesive paragraphs.',
            explanation:
              '350–450 words enables rich 4-zone density while keeping SPaG spotless.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob5-l1-t3',
            stimulusLine:
              'Sensory layering in Zone 2 & Zone 3.',
            questionText: 'Why do Band 5 descriptions combine sight with sound, smell, and temperature?',
            options: [
              'Multi-sensory precision immerses the examiner physically inside the scene rather than reciting a flat visual list.',
              'Cambridge descriptive mark schemes penalize visual colour words unless you replace every colour adjective with abstract metaphors.',
              'Smell words count for double words.',
            ],
            correctAnswer:
              'Multi-sensory precision immerses the examiner physically inside the scene rather than reciting a flat visual list.',
            explanation:
              'Layered senses define Band 5 W1/W3 craft.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l1-t4',
            stimulusLine:
              'Ending a Descriptive essay without "Finally we left."',
            questionText: 'What gives a Descriptive composition natural momentum and closure?',
            options: [
              'Closing the descriptive piece with "In conclusion, wholesale fruit and spice markets remain economically vital for bustling Pakistani cities."',
              'A subtle shift in light, weather, or sound tempo across a 20-minute real-time window.',
              'Waking up and realizing the market was a dream.',
            ],
            correctAnswer:
              'A subtle shift in light, weather, or sound tempo across a 20-minute real-time window.',
            explanation:
              'Atmospheric progression gives structural shape with zero plot melodrama.',
            errorGenomeId: 'EG-OB-04',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Descriptive Architecture (1123 / 0500)',
        examConditionLabel: '25 Marks (10 Content + 15 Style) · 350–450 Words',
        compositionSpec: {
          primaryGenre: 'descriptive',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Complete your 4-Zone Spatial Camera Plan first, then write a 350–450 word atmospheric description of a wholesale fruit and spice market just before dawn. Hold the camera strictly on light, sound, motion, and scent — zero chronological story plot!',
          titleOptions: [
            {
              id: 't-market',
              genre: 'descriptive',
              label: 'Descriptive Title 1 (Featured)',
              titleText:
                'Describe a wholesale fruit and spice market in the final half-hour before dawn.',
            },
            {
              id: 't-waiting-room',
              genre: 'descriptive',
              label: 'Descriptive Title 2',
              titleText:
                'Describe a fog-bound railway platform waiting for an overdue winter express.',
            },
          ],
          plannerBoxes: [
            {
              id: 'z1',
              zoneLabel: 'Zone 1 · Wide Panorama (Sky & Lighting)',
              guidance: 'Establish pre-dawn sky, lamps, mist, and wet ground.',
              placeholder: 'Sodium lamps, damp cobblestones, indigo sky, exhaust haze...',
            },
            {
              id: 'z2',
              zoneLabel: 'Zone 2 · Mid-Ground Kinetic Motion & Sound',
              guidance: 'Focus on unloading crates, auction calls, brass scales, and carts.',
              placeholder: 'Creaking handcarts, iron scale chains, rhythmic auction chant...',
            },
            {
              id: 'z3',
              zoneLabel: 'Zone 3 · Micro-Sensory Close-Up',
              guidance: 'Zoom tight onto textures, scents, hands, and vibrant produce.',
              placeholder: 'Crushed cardamom, split pomegranates, damp burlap, chalk marks...',
            },
            {
              id: 'z4',
              zoneLabel: 'Zone 4 · Shifting Dawn Light Finale',
              guidance: 'Close cleanly as sunrise transforms colour, heat, and sound.',
              placeholder: 'Apricot horizon bleaching lamps, tea steam rising, steady daytime hum...',
            },
          ],
          formatChecklist: [
            'Stay strictly Descriptive across 4 spatial zones (zero "First I woke up... suddenly a thief" plot drift)',
            'Layer at least 4 sensory channels (visual light, auditory soundscape, olfactory spice/air, tactile texture)',
            'Vary sentence lengths intentionally + deploy semicolons, colons, or em-dashes cleanly',
            'Land cleanly inside 350–450 words with zero comma splices or clichés',
          ],
          modelBand5Title:
            'Describe a wholesale fruit and spice market in the final half-hour before dawn.',
          modelBand5Script:
            'Half an hour before sunrise, the wholesale courtyard hummed beneath sputtering sodium lamps that cast amber pools across damp, uneven cobblestones. Above the corrugated zinc sheds, an indigo sky hovered breathless and cool, holding the thin diesel haze of idling Bedford lorries backed tight against the concrete loading bays. Even before the gates stood fully wide, a restless current pulsed through the alleyways—not chaos, yet a practised nocturnal urgency shaped by decades of early mornings.\n\nAlong the central aisle, sound arrived in crisp, overlapping layers. Wooden handcarts groaned under stacked crates of highland apples, their iron wheels clattering across shallow puddles while auctioneers perched on upturned baskets rattled off rapid bids in hoarse, rhythmic cadence. Beneath the shouted figures ran quieter domestic percussions: heavy brass scale pans chiming against rusted counterweights, sharp shears snipping twine from bundled mint, and the soft hiss of canvas tarpaulins whipped clear of chilled mangoes. Nobody wasted a gesture; every shoulder pivoted smoothly around narrow stacks with silent choreography.\n\nStepping closer to the spice arcade shifted the world from broad motion into intoxicating detail. Open burlap sacks leaned side by side like dark soldiers, breathing dense waves of green cardamom, roasted cumin, and earthy turmeric that dusted the ledges in pale ochre powder. Beside the neighbouring stall, split pomegranate rinds leaked glossy droplets across splintered pine slats while crushed citrus peel sharpened the cool air with a clean, tangy bite. An elderly wholesaler crouched beside a brass lantern, chalking neat Urdu tallies onto slate boards with knuckles stained faintly saffron from dried ginger.\n\nGradually, a pale apricot streak thinned the dark rim behind the water tower. One by one the overhead sodium lamps bleached into dull glass shells, surrendering the courtyard to crisp morning clarity. Steam curled delicately from clay teacups balanced along tailgates as the first retail grocers wheeled empty bicycles through the archway. The frantic pre-dawn auction eased into a steadier daytime murmur—crate lids hammered shut, loose leaves swept cleanly into damp gutters—leaving the bricks smelling faintly of wet cedar, bruised coriander, and the approaching heat of noon.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l1',
          title: 'Excise Plot Drift & Clichés From a Band 3 Market Description',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Remove the chronological diary plot drift, the thief chase, the comma splice, and the bland "very nice" summary; rebuild into focused sensory atmosphere.',
          flawedBand3Script:
            'First I woke up early at four o’clock and drove to the fruit market with my cousin. The stalls looked very nice, fruit sellers shouted loudly. Suddenly a thief grabbed a vendor’s cash box and ran past the onions while police chased him down the road! Finally we went home safely and ate breakfast.',
          defects: [
            {
              id: 'd-diary-open',
              genomeId: 'EG-OB-04',
              label: 'Diary plot opener ("First I woke up early... drove")',
              flawedSnippetPattern: 'first\\s+i\\s+woke\\s+up',
              fixHint: 'Drop the reader directly into pre-dawn sodium lamps and wet cobblestones.',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("very nice, fruit sellers shouted")',
              flawedSnippetPattern: 'very\\s+nice,\\s+fruit\\s+sellers',
              fixHint: 'Replace flat "very nice" and the comma splice with vivid sensory syntax and a semicolon.',
            },
            {
              id: 'd-thief-chase',
              genomeId: 'EG-OB-04',
              label: 'Action-story plot drift ("Suddenly a thief grabbed... police chased")',
              flawedSnippetPattern: 'suddenly\\s+a\\s+thief|police\\s+chased',
              fixHint: 'Replace the robbery subplot with close-up spice scents, brass scales, and crates.',
            },
            {
              id: 'd-diary-end',
              genomeId: 'EG-OB-04',
              label: 'Diary ending ("Finally we went home safely")',
              flawedSnippetPattern: 'finally\\s+we\\s+went\\s+home',
              fixHint: 'Close with shifting dawn light bleaching the market lamps.',
            },
          ],
          upgradedBand5Reference:
            'Half an hour before sunrise, the wholesale courtyard hummed beneath sputtering sodium lamps casting amber pools across damp cobblestones. Along the crowded aisles, iron handcart wheels clattered through puddles; auctioneers rattled rapid bids while heavy brass scale pans chimed cleanly against counterweights.\n\nBeside the narrow spice arcade, open burlap sacks breathed sharp waves of crushed cardamom, roasted cumin, and damp coriander, while split pomegranate rinds stained rough pine crates crimson. Slowly, pale apricot sunlight thinned the dark sky above the zinc roofs, bleaching the overhead lamps into dull shells as tea steam rose quietly over the waking avenue.',
        },
        recommendedCalibrationIds: ['cal-comp-d', 'cal-comp-astar', 'cal-comp-b'],
        spokenPitchQuestion:
          'In 25 seconds, describe aloud the 4 spatial zones your camera will glide across so zero plot drift enters your draft.',
      },
      timedScriptStudio: {
        taskKind: 'descriptive_composition',
        taskTitle: '4-Zone Spatial Market Description',
        examConditionLabel: '25 Marks · Zero Plot Drift',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Pre-Dawn Wholesale Fruit & Spice Market',
        stimulusText:
          'Move across Wide Panorama -> Mid-Ground Sound -> Micro-Sensory Close-Up -> Dawn Shift.',
        taskInstruction:
          'Write a sensory description of a pre-dawn market with zero sequential story plot.',
        requiredContentAnchors: ['amber', 'cardamom', 'cobblestone'],
        modelResponseTitle: 'Band 5 Descriptive Reference',
        modelResponseText:
          'Beneath sputtering amber lamps, damp cobblestones gleamed while brass scales chimed across stacked fruit crates; open sacks breathed sharp cardamom and wet mint until pale dawn light softened the waking courtyard.',
        spokenDefenseQuestion:
          'Explain aloud how your final paragraph creates closure without saying "finally we left".',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l1-r1',
            questionText:
              'What happens when a Cambridge Descriptive essay includes "First we drove there... suddenly a thief ran... finally police arrived"?',
            options: [
              'Nothing — Descriptive and Narrative are graded identically.',
              'Examiners penalize Descriptive-to-Narrative Plot Drift (EG-OB-04), capping marks in Band 2.',
              'Examiners award bonus excitement marks.',
              'Turning a Descriptive prompt into a crime storyline automatically earns full marks under Narrative criteria instead.',
            ],
            correctAnswer:
              'Examiners penalize Descriptive-to-Narrative Plot Drift (EG-OB-04), capping marks in Band 2.',
            explanation:
              'Descriptive titles demand sustained atmospheric focus across shifting sensory zones.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l1-r2',
            questionText:
              'What is the strongest way to close a 4-zone Descriptive composition?',
            options: [
              '"Suddenly my bedside alarm rang loudly and I realized the entire dramatic market episode had been nothing but a vivid dream."',
              '"In conclusion, this place is very important."',
              'A subtle real-time shift in light, weather, or ambient sound across the same location.',
              '"Finally we got back into our car and drove home."',
            ],
            correctAnswer:
              'A subtle real-time shift in light, weather, or ambient sound across the same location.',
            explanation:
              'Atmospheric change creates organic architectural closure.',
            errorGenomeId: 'EG-OB-04',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L2: Micro-Sensory Verbs & Restrained Metaphor (Zero Purple Prose)
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[1]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Examiners immediately spot "thesaurus stuffing" ("the resplendent cerulean firmament radiated pulchritudinous luminance") and cap it in Band 3 as unnatural purple prose. Band 5 W3 vocabulary comes from exact, restrained physical verbs ("sagged", "drummed", "bleached", "steamed") and grounded metaphor.',
        pakistaniMarkLossTrap:
          'Piling three ornate adjectives onto every noun ("dark, gloomy, menacing stormy night") or recycling memorized academy imagery ("like pearls", "bolt from the blue", "pin-drop silence").',
        aStarShiftRule:
          'Cut every redundant adjective in half and replace weak "was + adjective" clauses with one kinetic sensory verb anchored to a concrete surface (wet brick, brass rim, terracotta parapet).',
        urduSummary:
          'بھاری اور مصنوعی الفاظ (purple prose) کے بجائے سادہ مگر عین مطابق حسی افعال (sensory verbs) اور نپا تلا استعارہ استعمال کریں جو منظر کو قدرتی طور پر زندہ کر دے۔',
        timeAllocationRows: [
          {
            section: 'Draft Sensory Scene (Zero Stacked Adjectives)',
            marks: 'W3 Precision',
            timeBudget: '38 min',
            targetPace: '1 crisp verb > 3 adjectives',
          },
          {
            section: 'Purple-Prose & Cliché Pruning Pass',
            marks: 'Band 5 Lift',
            timeBudget: '10 min',
            targetPace: 'Cut stock clichés cleanly',
          },
        ],
        microCheck: {
          questionText:
            'Which sentence earns higher Cambridge Band 5 W3 Vocabulary marks?',
          options: [
            'The magnificent, terrifying, gigantic clouds unleashed torrential, glistening liquid pearls across the sombre firmament.',
            'Low slate clouds sagged against the terracotta parapet before fat raindrops drummed across inverted brass trays.',
            'It was a dark and stormy night with pin-drop silence until thunder struck like a bolt from the blue.',
          ],
          correctAnswer:
            'Low slate clouds sagged against the terracotta parapet before fat raindrops drummed across inverted brass trays.',
          examinerExplanation:
            'Exact physical verbs ("sagged", "drummed") and concrete surfaces ("terracotta parapet", "brass trays") outscore ornate clichés every time.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Watch thesaurus purple prose and academy clichés transform into restrained Band 5 precision.',
        pairs: [
          {
            id: 'ob5-l2-c1',
            label: 'Exact Physical Verb vs. Three Stacked Adjectives',
            weakBandLabel: 'Band 2 — Purple Prose Stuffing',
            weakScript:
              'The enormously furious, angry, loud wind blew violently past the terribly wet, dark, shivering courtyard trees.',
            targetBandLabel: 'Band 5 — Surgical Kinetic Verbs',
            targetScript:
              'Gusts combed sideways through the neem canopy, snapping loose twigs cleanly onto the flooded drain grating.',
            examinerAnnotation:
              '"Combed" and "snapping" carry physical precision with zero bloat.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-c2',
            label: 'Grounded Silence vs. "Pin-Drop Silence"',
            weakBandLabel: 'Band 2 — Memorized Cliché (EG-OB-06)',
            weakScript:
              'When the electricity went out there was pin-drop silence and thunder hit like a bolt from the blue.',
            targetBandLabel: 'Band 5 — Auditory Precision',
            targetScript:
              'When the ceiling fan shuddered to a halt, the courtyard fell so still that we heard a loose gutter latch tapping softly against the brick wall.',
            examinerAnnotation:
              'Shows silence through one tiny newly audible sound.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-c3',
            label: 'Restrained Candlelight Metaphor',
            weakBandLabel: 'Band 2 — Overblown Simile',
            weakScript:
              'The bright magical candle shone like a radiant golden diamond in the pitch-black abyss of doom.',
            targetBandLabel: 'Band 5 — Quiet Concrete Image',
            targetScript:
              'A single struck match bloomed amber against the brass rim of the teapot, turning the verandah into a small, sheltered island.',
            examinerAnnotation:
              'Understated warmth creates effortless Band 5 emotional atmosphere.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Filter purple prose and academy clichés out of four descriptive drafts.',
        items: [
          {
            id: 'ob5-l2-t1',
            stimulusLine:
              'Draft line: "The rain fell like glistening pearls from the dark and stormy sky."',
            questionText: 'Which rewrite upgrades this into Band 5 restrained craft?',
            options: [
              'The torrential liquid diamonds poured dramatically down from the ominous, terrifyingly blackened firmament onto the soaked rooftop tiles below.',
              'It rained very hard on the roof and made everything wet.',
              'Rain slanted in silver needles across the courtyard tiles, raising a sharp smell of wet lime plaster and bruised mint.',
            ],
            correctAnswer:
              'Rain slanted in silver needles across the courtyard tiles, raising a sharp smell of wet lime plaster and bruised mint.',
            explanation:
              'Concrete geometry + olfactory detail beats generic pearl similes.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-t2',
            stimulusLine:
              'Weak sentence: "The fan was slow and stopped. The room was hot and dark."',
            questionText: 'Which verb-driven revision elevates W3 instantly?',
            options: [
              'As the iron blades slowed to a heavy tick and stalled, stagnant heat settled thick beneath the rafters.',
              'The extraordinarily slow ceiling fan gradually stopped spinning and the pitch-dark bedroom quickly became unbearably sticky and super hot.',
              'The fan halted like a bolt from the blue.',
            ],
            correctAnswer:
              'As the iron blades slowed to a heavy tick and stalled, stagnant heat settled thick beneath the rafters.',
            explanation:
              'Active verbs ("slowed", "stalled", "settled") replace flat "was" linking verbs.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-t3',
            stimulusLine:
              'Why examiners penalize misused thesaurus words.',
            questionText: 'What happens if you swap "rain" for an obscure word used in the wrong collocation?',
            options: [
              'Simple precise verbs cannot reach Band 5.',
              'Inaccurate pretentious vocabulary lowers W3 marks far more than crisp, natural, exact words.',
              'Cambridge markers award 15/15 for W3 whenever a composition includes rare twelve-letter dictionary words even if slightly misused.',
            ],
            correctAnswer:
              'Inaccurate pretentious vocabulary lowers W3 marks far more than crisp, natural, exact words.',
            explanation:
              'Precision and natural collocation beat artificial complexity.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-t4',
            stimulusLine:
              'One-metaphor discipline per paragraph.',
            questionText: 'Why should each paragraph sustain one clear image family instead of mixing four clashing metaphors?',
            options: [
              'Cambridge descriptive mark schemes discourage using more than two concrete physical nouns inside any single descriptive paragraph.',
              'Only poetry uses metaphor.',
              'Sustained restraint builds cohesive mood, whereas mixed metaphors sound chaotic and forced.',
            ],
            correctAnswer:
              'Sustained restraint builds cohesive mood, whereas mixed metaphors sound chaotic and forced.',
            explanation:
              'Cohesive imagery signals sophisticated editorial control.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Micro-Sensory Verbs & Restrained Metaphor',
        examConditionLabel: '25 Marks (10 Content + 15 Style) · 350–450 Words',
        compositionSpec: {
          primaryGenre: 'descriptive',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Plan 4 sensory zones and write a 350–450 word description of a family courtyard during the first twenty minutes of a monsoon power cut. Rely on crisp physical verbs and concrete surfaces with ZERO clichés or purple prose.',
          titleOptions: [
            {
              id: 't-monsoon-cut',
              genre: 'descriptive',
              label: 'Descriptive Title 1 (Featured)',
              titleText:
                'Describe a rooftop and courtyard during the opening minutes of a monsoon power cut.',
            },
            {
              id: 't-heat-break',
              genre: 'descriptive',
              label: 'Descriptive Title 2',
              titleText:
                'Describe a quiet neighbourhood library just as a summer dust storm gathers outside.',
            },
          ],
          plannerBoxes: [
            {
              id: 'z1',
              zoneLabel: 'Zone 1 · The Instant Power Fails',
              guidance: 'Show silence through stopping fans, fading hum, and dimming walls.',
              placeholder: 'Ceiling fan ticking down, distant transformer sigh, cooling hum...',
            },
            {
              id: 'z2',
              zoneLabel: 'Zone 2 · Rooftop Sky & Wind Shift',
              guidance: 'Capture heavy clouds, swaying neem branches, and temperature drop.',
              placeholder: 'Slate clouds sagging, laundry rope whipping, dust smell turning damp...',
            },
            {
              id: 'z3',
              zoneLabel: 'Zone 3 · First Heavy Downpour Surfaces',
              guidance: 'Show rain hitting brass trays, lime plaster, clay pots, and drains.',
              placeholder: 'Fat drops drumming brass, wet chalk scent, silver gutter stream...',
            },
            {
              id: 'z4',
              zoneLabel: 'Zone 4 · Struck Match & Verandah Calm',
              guidance: 'Close with one warm amber lantern or matchlight anchoring the dark.',
              placeholder: 'Single wooden match, brass teapot rim, sheltered quiet verandah...',
            },
          ],
          formatChecklist: [
            'Replace weak "was + adjective" lines with kinetic physical verbs',
            'Zero academy clichés ("pin-drop silence", "dark and stormy night", "bolt from the blue")',
            'Zero sequential plot drift ("First we ran inside... finally power came back")',
            'Maintain 350–450 words with clean semicolon/em-dash rhythm',
          ],
          modelBand5Title:
            'Describe a rooftop and courtyard during the opening minutes of a monsoon power cut.',
          modelBand5Script:
            'For three breathless seconds after the neighbourhood transformer sighed and fell silent, the courtyard hung in an unfamiliar hush. Overhead, the heavy iron ceiling fan coasted from a blur into separate, sluggish paddles before halting with a faint metallic tick; immediately, the warm July air seemed to thicken along the limewashed veranda pillars. From across adjacent terraces came the muted clatter of wooden shutters being latched—small domestic sounds usually drowned beneath evening air conditioners—now rising clearly into the sudden dusk.\n\nHigh above the terracotta parapet, slate-grey clouds sagged low enough to brush the television aerials, draining every bright colour from the climbing bougainvillea until its crimson clusters looked dipped in dark ink. A sudden cool downdraft swept off the far canal, combing sideways through the courtyard neem tree and scattering dry yellow leaflets across the damp brick paving. Along the rooftop clothesline, white cotton sheets snapped sharply like yacht sails before neighbours hurried along ledges to unpin them, their silhouettes crisp against brief silver flickers pulsing deep inside the cloudbank.\n\nThen the rain arrived—not in timid sprinkles, yet in heavy, deliberate coins that drummed against inverted brass trays beside the kitchen step. Within thirty seconds the scatter tightened into a rushing silver curtain, lifting a sudden, unmistakable fragrance of parched earth, wet chalk plaster, and crushed mint leaves from the terracotta planters. Overflow spouts along the upper roof began gurgling steadily, spilling arched ribbons onto the central drain grating while shallow puddles rippled with overlapping rings of grey light.\n\nInside the sheltered archway, Grandmother struck a single wooden match against her brass box. A brief amber bloom caught the curved belly of the steel teapot and warmed the carved lintel overhead, turning the narrow veranda into a quiet, dry island while water sang down the alley drainpipe outside. Nobody reached for a phone screen; for twenty unhurried minutes, cool spray brushed our ankles as rain washed dust cleanly from the brick courtyard, trading neon glare for the older, steadier calm of a monsoon night.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l2',
          title: 'Prune Clichés & Purple Prose From a Band 3 Storm Description',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 120,
          maxWords: 250,
          stimulusContext:
            'Excise "dark and stormy night", "pin-drop silence", "bolt from the blue", "tears rolled down like pearls", and the comma splice; replace with grounded sensory verbs.',
          flawedBand3Script:
            'It was a dark and stormy night when the electricity cut off in pin-drop silence. Suddenly thunder hit like a bolt from the blue, everyone felt terrified. Rain fell and wet drops shone as if tears rolled down like pearls across the gloomy glass. Then we lit a candle and waited.',
          defects: [
            {
              id: 'd-dark-stormy',
              genomeId: 'EG-OB-06',
              label: 'Stock opening cliché ("dark and stormy night" + "pin-drop silence")',
              flawedSnippetPattern: 'dark\\s+and\\s+stormy\\s+night|pin[-\\s]drop\\s+silence',
              fixHint: 'Show darkness and stillness via the slowing ceiling fan and distant shutters.',
            },
            {
              id: 'd-bolt',
              genomeId: 'EG-OB-06',
              label: 'Memorized melodrama ("bolt from the blue")',
              flawedSnippetPattern: 'bolt\\s+from\\s+the\\s+blue',
              fixHint: 'Replace with a crisp physical sound or visual flicker inside the clouds.',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("blue, everyone felt terrified")',
              flawedSnippetPattern: 'blue,\\s+everyone\\s+felt',
              fixHint: 'Separate independent clauses cleanly with a semicolon or full stop.',
            },
            {
              id: 'd-pearls',
              genomeId: 'EG-OB-06',
              label: 'Overworn simile ("tears rolled down like pearls")',
              flawedSnippetPattern: 'tears\\s+rolled\\s+down\\s+like\\s+pearls',
              fixHint: 'Describe fat raindrops drumming brass trays and raising the sharp scent of wet plaster.',
            },
          ],
          upgradedBand5Reference:
            'The instant the street transformer sighed and fell quiet, the ceiling fan slowed to a dull metallic tick; across adjacent roofs, wooden shutters clattered shut inside the sudden July dusk. Low slate clouds sagged over the terracotta parapet while a cool gust combed through the neem branches and whipped loose leaves across damp brickwork.\n\nSeconds later, fat raindrops drummed across inverted brass trays before tightening into a steady silver curtain that lifted the sharp fragrance of wet lime plaster and bruised mint. Inside the arched doorway, a single struck match bloomed amber against the brass teapot, anchoring the darkened veranda in calm warmth.',
        },
        recommendedCalibrationIds: ['cal-comp-astar', 'cal-comp-b', 'cal-comp-d'],
        spokenPitchQuestion:
          'Read aloud 3 physical verbs you chose for your monsoon courtyard and explain why they beat generic adjectives.',
      },
      timedScriptStudio: {
        taskKind: 'descriptive_composition',
        taskTitle: 'Restrained Sensory Storm Scene',
        examConditionLabel: '25 Marks · Zero Clichés',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Monsoon Power-Cut Courtyard',
        stimulusText:
          'Replace clichés with concrete verbs, wet brick scent, brass sound, and matchlight warmth.',
        taskInstruction:
          'Write a restrained sensory description of a monsoon power cut without purple prose.',
        requiredContentAnchors: ['brass', 'amber', 'plaster'],
        modelResponseTitle: 'Band 5 Sensory Reference',
        modelResponseText:
          'When the fan stalled with a faint metallic tick, slate clouds sagged above the parapet; rain drummed across brass trays, lifting the sharp scent of wet lime plaster as a struck match bloomed amber inside the sheltered veranda.',
        spokenDefenseQuestion:
          'Name aloud two memorized clichés you deliberately kept out of your essay.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l2-r1',
            questionText:
              'Why does "sagged above the terracotta parapet" score higher on W3 than "hung ominously in the resplendent firmament"?',
            options: [
              'Exact, grounded physical verbs and concrete nouns create genuine sensory immersion without pretentious purple prose.',
              'Short single-syllable words are universally graded higher than multi-syllable verbs regardless of sensory precision or atmosphere.',
              'Examiners dislike the word "firmament" only on Fridays.',
              'Adjectives earn zero marks.',
            ],
            correctAnswer:
              'Exact, grounded physical verbs and concrete nouns create genuine sensory immersion without pretentious purple prose.',
            explanation:
              'Natural precision always beats artificial thesaurus stuffing (EG-OB-06).',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l2-r2',
            questionText:
              'Which phrase is an immediate Band-capping academy cliché to cut on sight?',
            options: [
              '"Cool downdraft combed sideways through the neem canopy."',
              '"It was a dark and stormy night in pin-drop silence until thunder hit like a bolt from the blue."',
              '"A loose shutter tapped twice against the damp plaster."',
              '"A single struck sulphur match briefly warmed the tarnished rim of the old brass kettle beside the shuttered kitchen doorway."',
            ],
            correctAnswer:
              '"It was a dark and stormy night in pin-drop silence until thunder hit like a bolt from the blue."',
            explanation:
              'Purging memorized stock phrases frees W3 to reach Band 5.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L3: Narrative Craft: Single-Scene Stakes & Opening In Medias Res
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[2]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'You only have 350–450 words on a Cambridge Narrative composition. Trying to cram five years of backstory, six relatives, and a car crash into 400 words produces rushed, cartoonish plot summary. Band 5 narratives zoom into ONE intense 30-minute scene with TWO grounded characters and open In Medias Res (right inside tension).',
        pakistaniMarkLossTrap:
          'Opening with two dull paragraphs of biography ("My name is Ali, I live in Rawalpindi with my loving parents and two sisters...") and then rushing the real conflict into five breathless lines.',
        aStarShiftRule:
          'Apply the 1-2-1 Narrative Rule: 1 tight setting/hour, 2 complex characters, 1 concrete emotional stake (an unmailed envelope, a missed departure) — opening inside Line 1 tension with locked past tense.',
        urduSummary:
          '400 الفاظ کی کہانی میں پانچ سال کی تفصیل نہ ٹھونسیں؛ کہانی کو فوراً تناؤ (In Medias Res) سے شروع کریں اور صرف ایک منظر، دو مضبوط کردار اور ایک ہی ٹینس برقرار رکھیں۔',
        timeAllocationRows: [
          {
            section: 'Box 1: In Medias Res Hook (Line 1 Tension)',
            marks: 'W1 Engagement',
            timeBudget: '10 min',
            targetPace: 'Zero dull biography intro',
          },
          {
            section: 'Boxes 2–3: Rising Stakes & Quiet Pivot',
            marks: 'W2 Pacing',
            timeBudget: '22 min',
            targetPace: 'Show conflict via gesture/detail',
          },
          {
            section: 'Box 4: Earned Resolution + Tense Sweep',
            marks: 'W5 / EG-OB-10',
            timeBudget: '12 min',
            targetPace: 'Verify 100% locked anchor tense',
          },
        ],
        microCheck: {
          questionText:
            'Which opening line launches a Band 5 400-word narrative immediately In Medias Res?',
          options: [
            'In life, punctuality is a very important virtue that everyone must remember.',
            'My name is Hamza, I am sixteen years old, and last Tuesday morning I woke up early, brushed my teeth, packed my blue backpack carefully, and walked slowly down the lane toward the station.',
            'Twelve minutes before the Khyber Mail pulled out of Platform Four, I realized the scholarship envelope still lay flat beside my father’s spectacles at home.',
          ],
          correctAnswer:
            'Twelve minutes before the Khyber Mail pulled out of Platform Four, I realized the scholarship envelope still lay flat beside my father’s spectacles at home.',
          examinerExplanation:
            'Instant ticking clock, concrete object, and personal stakes inside 25 words.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast sprawling backstory openings against razor-sharp single-scene In Medias Res craft.',
        pairs: [
          {
            id: 'ob5-l3-c1',
            label: 'In Medias Res Opening vs. Biography Preamble',
            weakBandLabel: 'Band 2 — Wasted Backstory Intro',
            weakScript:
              'Ever since I was born my father worked hard at the postal office. One winter morning I had to go to Lahore by train for my scholarship interview.',
            targetBandLabel: 'Band 5 — Line 1 Ticking Clock',
            targetScript:
              'Twelve minutes before the departure bell, my fingers closed on empty corduroy inside my coat pocket; the sealed university dossier was still resting on the hallway sideboard six kilometres away.',
            examinerAnnotation:
              'Creates instant narrative tension without wasting a single word on biography.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l3-c2',
            label: 'Showing Panic Through Micro-Action vs. Cliché',
            weakBandLabel: 'Band 1 — Melodrama Cliché (EG-OB-06)',
            weakScript:
              'My blood froze in my veins and my heart skipped a beat like a bolt from the blue.',
            targetBandLabel: 'Band 5 — Grounded Physical Restraint',
            targetScript:
              'I unzipped the side pouch twice, hoping stubby fingers had simply missed the stiff brown corner, while the station loudspeaker crackled the final boarding call.',
            examinerAnnotation:
              'Physical checking conveys genuine panic far more credibly than stock phrases.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l3-c3',
            label: 'Locked Past Tense vs. Tense Sliding',
            weakBandLabel: 'Band 2 — Past/Present Tense Slide (EG-OB-10)',
            weakScript:
              'I stepped back from the barrier and run toward the ticket window while the guard watches my face.',
            targetBandLabel: 'Band 5 — Clean Locked Past Tense',
            targetScript:
              'I stepped back from the iron barrier and hurried toward the archway, catching the guard’s quiet glance over the ticket punch.',
            examinerAnnotation:
              'Every finite narration verb stays cleanly locked in past simple.',
            errorGenomeId: 'EG-OB-10',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Verify four single-scene narrative rules before planning.',
        items: [
          {
            id: 'ob5-l3-t1',
            stimulusLine:
              'Word budget: 350–450 words for a Narrative composition.',
            questionText: 'Why is the "2 characters, 1 location, 1 hour" scope ideal?',
            options: [
              'It leaves room for vivid sensory atmosphere, authentic tension, and nuanced character emotion instead of rushed plot summaries.',
              'Cambridge Section B narratives penalize any story introducing more than two named characters or a single outdoor location.',
              'Short scenes cannot have climaxes.',
            ],
            correctAnswer:
              'It leaves room for vivid sensory atmosphere, authentic tension, and nuanced character emotion instead of rushed plot summaries.',
            explanation:
              'Focused scope enables literary depth inside 400 words.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l3-t2',
            stimulusLine:
              'Narration line: "She glanced at the timetable, drops her satchel, and hurried down the ramp."',
            questionText: 'Which Error-Genome fires immediately?',
            options: [
              'EG-OB-11 (Missing précis title).',
              'EG-OB-10 (Tense inconsistency: "drops" slides into present between "glanced" and "hurried").',
              'EG-OB-01 (Verbatim lifting from the prompt title without fresh synonyms).',
            ],
            correctAnswer:
              'EG-OB-10 (Tense inconsistency: "drops" slides into present between "glanced" and "hurried").',
            explanation:
              'Lock all narration verbs into one consistent anchor tense.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l3-t3',
            stimulusLine:
              'Backstory rule in single-scene narratives.',
            questionText: 'How do Band 5 writers slip essential background context into an In Medias Res scene?',
            options: [
              'Dedicate your entire opening 140-word paragraph to "Five years ago in 2019..." explaining your grandfather’s childhood, schooling, and family history thoroughly.',
              'Add a footnote.',
              'Weave 1 brief phrase organically inside action ("the worn envelope Father had ironed flat the night before") instead of pausing for a 100-word biography.',
            ],
            correctAnswer:
              'Weave 1 brief phrase organically inside action ("the worn envelope Father had ironed flat the night before") instead of pausing for a 100-word biography.',
            explanation:
              'Embedded micro-details carry emotional history effortlessly.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l3-t4',
            stimulusLine:
              'Ending check on suspense narratives.',
            questionText: 'Which resolution ruins an otherwise Band 5 narrative immediately?',
            options: [
              '"Suddenly my alarm rang and I woke up realizing it was all a dream."',
              'A quiet, earned physical gesture showing restored trust between parent and child.',
              'A crisp final short sentence echoing the opening image.',
            ],
            correctAnswer:
              '"Suddenly my alarm rang and I woke up realizing it was all a dream."',
            explanation:
              'Dream endings tell examiners you ran out of ideas (EG-OB-06).',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Narrative Single-Scene Stakes (1123 / 0500)',
        examConditionLabel: '25 Marks (10 Content + 15 Style) · 350–450 Words',
        compositionSpec: {
          primaryGenre: 'narrative',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Plan 4 crisp narrative beats (2 characters, 1 hour) and write a 350–450 word story opening In Medias Res about a misplaced envelope twelve minutes before a vital train departure. Lock one anchor tense with zero clichés or dream endings.',
          titleOptions: [
            {
              id: 't-envelope',
              genre: 'narrative',
              label: 'Narrative Title 1 (Featured)',
              titleText:
                'Write a story that begins with the realization that something vital has been left behind minutes before departure.',
            },
            {
              id: 't-keys',
              genre: 'narrative',
              label: 'Narrative Title 2',
              titleText:
                'Write a story about a moment when an unexpected gesture changed how you saw someone.',
            },
          ],
          plannerBoxes: [
            {
              id: 'n1',
              zoneLabel: 'Beat 1 · In Medias Res Opening',
              guidance: 'Open with ticking clock and empty pocket — zero backstory intro.',
              placeholder: '12 minutes to departure, unzipped pocket, sealed dossier missing...',
            },
            {
              id: 'n2',
              zoneLabel: 'Beat 2 · Rising Complication & Guilt',
              guidance: 'Show emotional stakes: remembering Father’s quiet pride / stubborn morning rush.',
              placeholder: 'Remembered brushing off Father’s reminder at breakfast, final boarding whistle...',
            },
            {
              id: 'n3',
              zoneLabel: 'Beat 3 · Unexpected Intervention',
              guidance: 'Keep grounded and believable — Father arriving quietly on his scooter at the gate.',
              placeholder: 'Distant blue scooter beyond railings, breathless walk through steam...',
            },
            {
              id: 'n4',
              zoneLabel: 'Beat 4 · Quiet Earned Resolution',
              guidance: 'Avoid melodramatic speeches; let one small physical gesture land the emotion.',
              placeholder: 'Warm creased envelope, brief apologetic glance, train pulling smoothly out...',
            },
          ],
          formatChecklist: [
            'Open straight inside tension (In Medias Res) — no "My name is..." biography',
            'Keep focused on 2 grounded characters across 1 real-time scene',
            'Zero past/present tense sliding outside quoted dialogue (EG-OB-10)',
            'Zero memorized clichés ("bolt from the blue", "all a dream") (EG-OB-06)',
          ],
          modelBand5Title:
            'Write a story that begins with the realization that something vital has been left behind minutes before departure.',
          modelBand5Script:
            'Twelve minutes before the morning express pulled out of Platform Four, my fingers closed on empty lining inside my canvas satchel. I froze beside the iron ticket barrier, unzipping the side pocket twice as though stubbornness alone might conjure the stiff manila envelope back into place. Nothing sat there except a rolled sweater and a cracked ruler. Six kilometres across morning traffic, the sealed scholarship transcripts—stamped, ribboned, and ironed flat by my father the night before—still rested beside his reading spectacles on the hallway table.\n\nA thin whistle echoed beneath the vaulted iron roof as porters swung green luggage trolleys clear of Carriage Six. Behind me, impatient commuters sidestepped my stillness with muttered sighs. My throat tightened, not merely from the cost of forfeiting the Lahore interview, yet from a sharper pang of memory: an hour earlier at the front gate, I had brushed aside my father’s quiet question about checking my documents, irritated by what I had dismissed as fussy over-caution. Calling him now meant hearing that familiar calm voice try to disguise disappointment.\n\nBefore I could even unlock my phone, a sharp cough sounded beyond the brass ticket railing. Turning toward the arched entrance, I caught sight of a faded grey wool shawl threading briskly past tea vendors and stacked mailbags. My father stood slightly winded at the barrier, his old canvas slippers pale with road dust from the rickshaw stand, holding the crisp brown envelope wrapped inside a folded newspaper to shield it from platform drizzle. Neither of us spoke for two seconds; the station clock clicked forward to seven fifty-five.\n\n“You left it beside the kettle,” he said lightly, sliding the package across the iron rail without a trace of reproach. “Keep it buttoned inside your coat.”\n\nI pressed the warm paper against my ribs and muttered a quick apology that sounded terribly small beside his kindness. He only tapped the rail once and nodded toward the steaming blue carriage. Climbing aboard just as the guard lowered his green flag, I leaned against the cool window glass and watched his grey shawl remain steady beside the pillar until the curved platform carried him gently out of sight.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l3',
          title: 'Repair Tense Sliding & Melodrama in a Band 3 Narrative',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 120,
          maxWords: 250,
          stimulusContext:
            'Remove the cliché melodrama, fix past/present tense sliding ("walked/glanced" -> "runs/checks/grabs"), and replace the "all a dream" ending with an earned quiet moment.',
          flawedBand3Script:
            'I walked onto the busy platform and glanced at the iron clock. Like a bolt from the blue, my blood froze in my veins when the envelope vanished. I rush back to the archway, check every pocket, and grab the rail while my father watches quietly from the tea stall. Then my alarm rang and I woke up realizing it was all a dream.',
          defects: [
            {
              id: 'd-cliches',
              genomeId: 'EG-OB-06',
              label: 'Stacked melodrama clichés ("bolt from the blue", "blood froze in my veins")',
              flawedSnippetPattern: 'bolt\\s+from\\s+the\\s+blue|blood\\s+froze\\s+in\\s+my\\s+veins',
              fixHint: 'Show real panic through physical checking of an empty pocket.',
            },
            {
              id: 'd-tense-slide',
              genomeId: 'EG-OB-10',
              label: 'Past-to-present tense slide ("rush... check... grab... watches")',
              flawedSnippetPattern: '\\brush\\b|\\bwatches\\b',
              fixHint: 'Keep every narration verb strictly in past tense ("rushed", "checked", "grabbed", "watched").',
            },
            {
              id: 'd-dream-end',
              genomeId: 'EG-OB-06',
              label: 'Unearned dream ending ("alarm rang... all a dream")',
              flawedSnippetPattern: 'alarm\\s+rang|all\\s+a\\s+dream',
              fixHint: 'Close with a grounded, quiet reconciliation as Father passes the envelope over the rail.',
            },
          ],
          upgradedBand5Reference:
            'Twelve minutes before departure, I paused beside the ticket barrier and glanced at the iron clock; my fingers brushed only bare canvas inside my satchel. I unzipped the pocket twice as the boarding whistle echoed beneath the vaulted roof, remembering how impatiently I had dismissed my father’s reminder at breakfast.\n\nJust as I turned toward the archway, I spotted his faded grey shawl moving briskly through the crowd. Breathless from the road, he slid the newspaper-wrapped envelope smoothly across the railing without a single word of scolding; climbing aboard the blue carriage, I pressed the warm package inside my coat and watched him wait quietly beside the pillar until the train curved out of view.',
        },
        recommendedCalibrationIds: ['cal-comp-b', 'cal-comp-astar', 'cal-comp-d'],
        spokenPitchQuestion:
          'Speak your opening In Medias Res sentence aloud and confirm it drops listeners straight into tension.',
      },
      timedScriptStudio: {
        taskKind: 'narrative_composition',
        taskTitle: 'Single-Scene In Medias Res Narrative',
        examConditionLabel: '25 Marks · Locked Past Tense',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Twelve Minutes Before Departure',
        stimulusText:
          'Open inside tension at Platform Four with 2 characters, locked past tense, and a quiet earned ending.',
        taskInstruction:
          'Write a tightly focused single-scene narrative opening In Medias Res.',
        requiredContentAnchors: ['platform', 'envelope', 'shawl'],
        modelResponseTitle: 'Band 5 Narrative Reference',
        modelResponseText:
          'Twelve minutes before departure, my fingers met empty lining inside my satchel; the scholarship envelope still lay at home. Just before the final whistle, my father appeared breathless beyond the barrier, sliding the dry package across the rail without reproach.',
        spokenDefenseQuestion:
          'Explain aloud how you avoided backstory bloat in Paragraph 1.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l3-r1',
            questionText:
              'Why does opening "In Medias Res" outperform a two-paragraph childhood backstory on a 400-word narrative?',
            options: [
              'Examiners never read Paragraph 1.',
              'Including even a single brief hint of earlier family backstory is strictly barred under Cambridge 1123 Paper 2 narrative rules.',
              'It makes the story under 100 words.',
              'It creates immediate emotional stakes and preserves word budget for rich scene tension and character nuance.',
            ],
            correctAnswer:
              'It creates immediate emotional stakes and preserves word budget for rich scene tension and character nuance.',
            explanation:
              'Focused single-scene craft earns Band 5 W1/W2.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l3-r2',
            questionText:
              'What does the "all a dream" ending signal to a Cambridge examiner?',
            options: [
              'An unearned cliché shortcut that undermines every emotional stake built earlier (EG-OB-06).',
              'A clever structural twist worthy of 25/25 because it surprises the reader unexpectedly.',
              'Correct use of past tense.',
              'Strong formal register.',
            ],
            correctAnswer:
              'An unearned cliché shortcut that undermines every emotional stake built earlier (EG-OB-06).',
            explanation:
              'Always resolve the real human conflict inside the scene.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L4: Pacing Climax, Controlled Dialogue & Earned Quiet Endings
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[3]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Too much chatty dialogue ("‘Hi,’ he said. ‘How are you?’ she asked.") drains narrative tension and triggers punctuation errors. Band 5 narratives deploy SPARSE, high-stakes dialogue (3–4 short lines total), use short rhythmic sentences at the turning point to slow time, and land on an understated quiet ending.',
        pakistaniMarkLossTrap:
          'Writing ten lines of soap-opera shouting with sloppy speech punctuation, then tacking on a preachy moral lesson ("And that day I learned honesty is the best policy!").',
        aStarShiftRule:
          'Start a new line for every new speaker, tuck punctuation INSIDE quotation marks, cut every line of small talk, and let one concrete physical action carry your emotional resolution without preaching.',
        urduSummary:
          'کہانی میں مکالمے (dialogue) مختصر اور بامعنی رکھیں، ہر نئے بولنے والے کے لیے نئی سطر شروع کریں اور اختتام پر نصیحت لکھنے کے بجائے کسی بامعنی عمل سے جذباتی اثر چھوڑیں۔',
        timeAllocationRows: [
          {
            section: 'Atmospheric Rising Tension',
            marks: 'W1/W2',
            timeBudget: '15 min',
            targetPace: 'Build unspoken strain first',
          },
          {
            section: 'Sparse Dialogue Climax (3–4 Lines)',
            marks: 'W3/W5',
            timeBudget: '15 min',
            targetPace: 'Punctuate inside quotes + short beats',
          },
          {
            section: 'Quiet Physical Resolution',
            marks: 'Band 5',
            timeBudget: '10 min',
            targetPace: 'Zero moral sermon ending',
          },
        ],
        microCheck: {
          questionText:
            'Which dialogue punctuation follows strict Band 5 W5 conventions?',
          options: [
            '“You promised to keep the compass dry,” Tariq murmured, without turning from the rail.',
            '"You promised to keep the compass dry." Tariq murmured.',
            '"You promised to keep the brass lantern dry inside the canvas pouch", Tariq muttered darkly.',
          ],
          correctAnswer:
            '“You promised to keep the compass dry,” Tariq murmured, without turning from the rail.',
          examinerExplanation:
            'Comma sits cleanly INSIDE closing quotation marks before a lowercase speech tag ("murmured").',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast cluttered melodramatic dialogue and preachy endings against restrained Band 5 pacing.',
        pairs: [
          {
            id: 'ob5-l4-c1',
            label: 'Sparse High-Stakes Dialogue vs. Chatty Small Talk',
            weakBandLabel: 'Band 2 — Empty Dialogue Filler',
            weakScript:
              '"Hello cousin," I said. "Hi," he replied. "The boat is moving now," I said. "Yes it is very windy today," he replied.',
            targetBandLabel: 'Band 5 — Charged Understatement',
            targetScript:
              '“You never checked the hinge, did you?” he asked quietly, eyes fixed on the pale wake behind the ferry.',
            examinerAnnotation:
              'One crisp line paired with physical gaze carries ten times the emotional weight.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l4-c2',
            label: 'Rhythmic Short Sentences at Climax',
            weakBandLabel: 'Band 2 — Flat Run-On Climax',
            weakScript:
              'The wave hit the boat and the wooden box slid fast toward the wet edge and I jumped forward and caught it barely in time.',
            targetBandLabel: 'Band 5 — Controlled Rhythmic Pacing',
            targetScript:
              'A cross-swell tilted the deck sharply. The varnished box skated toward the open scupper. Dropping to one knee on the slick planks, I caught the brass corner an inch above grey foam.',
            examinerAnnotation:
              'Two tight short sentences accelerate urgency before the longer physical catch.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l4-c3',
            label: 'Earned Quiet Resolution vs. Preachy Moral',
            weakBandLabel: 'Band 2 — Moral Sermon Cliché',
            weakScript:
              'That evening I learned a huge life lesson that keeping promises is the greatest treasure in the world.',
            targetBandLabel: 'Band 5 — Understated Physical Gesture',
            targetScript:
              'He wiped salt spray from the lid with his sleeve, hesitated a heartbeat, and set the spare key back inside my palm. Neither of us spoke again until the harbour lights curved into view.',
            examinerAnnotation:
              'Trusts the reader to feel forgiveness through action alone.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Audit four dialogue and pacing choices before entering the studio.',
        items: [
          {
            id: 'ob5-l4-t1',
            stimulusLine:
              'Dialogue layout rule in Cambridge Narrative essays.',
            questionText: 'What must happen every time a different character begins speaking?',
            options: [
              'Write "Speaker 1:" like a drama script.',
              'Start a fresh paragraph line so the reader tracks speakers effortlessly.',
              'Keep every character’s spoken dialogue compressed inside one continuous paragraph so action moves faster without white space.',
            ],
            correctAnswer:
              'Start a fresh paragraph line so the reader tracks speakers effortlessly.',
            explanation:
              'New speaker -> new line is a core Band 5 W2/W5 convention.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l4-t2',
            stimulusLine:
              'Speech tag capitalization: “Wait beside the bow,” ___ whispered.',
            questionText: 'Should "he" or "He" follow the comma inside quotation marks?',
            options: [
              'Capital "He" always.',
              'Always capitalize "He" immediately after a closing quotation mark even when the speech tag ends with a comma.',
              'Lowercase "he" (unless a proper name), because the speech tag continues the same sentence.',
            ],
            correctAnswer:
              'Lowercase "he" (unless a proper name), because the speech tag continues the same sentence.',
            explanation:
              'Clean dialogue mechanics protect top W5 accuracy marks.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l4-t3',
            stimulusLine:
              'Ending check: "And thus I realized friendship matters more than pride."',
            questionText: 'How can you upgrade this flat moral sentence into Band 5?',
            options: [
              'Cut the explicit moral lecture and show one small physical act of restored trust.',
              'Put three exclamation marks after "pride".',
              'Keep the moral maxim intact and add "In conclusion, readers must always remember..." to make the lesson unmistakable.',
            ],
            correctAnswer:
              'Cut the explicit moral lecture and show one small physical act of restored trust.',
            explanation:
              'Show-don’t-preach endings define literary Band 5 endings.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l4-t4',
            stimulusLine:
              'Sentence pacing at the moment of crisis.',
            questionText: 'Why does pairing one 5-word sentence with a 24-word descriptive sentence raise Style marks?',
            options: [
              'Short sentences save fountain-pen ink while examiners penalize complex multi-clause sentences inside narrative prose.',
              'Deliberate sentence-length contrast controls reader pulse and showcases mature syntactic range (W3).',
              'Short sentences save ink.',
            ],
            correctAnswer:
              'Deliberate sentence-length contrast controls reader pulse and showcases mature syntactic range (W3).',
            explanation:
              'Intentional rhythmic variance distinguishes Band 5 prose.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Climax Pacing, Dialogue & Quiet Endings',
        examConditionLabel: '25 Marks (10 Content + 15 Style) · 350–450 Words',
        compositionSpec: {
          primaryGenre: 'narrative',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Plan 4 beats and write a 350–450 word narrative set aboard a dusk harbour ferry where two cousins confront a broken promise. Use 3–4 sharp, cleanly punctuated dialogue lines, varied climax pacing, and an earned quiet ending.',
          titleOptions: [
            {
              id: 't-ferry',
              genre: 'narrative',
              label: 'Narrative Title 1 (Featured)',
              titleText:
                'Write a story about repairing a broken promise during an uncomfortable journey.',
            },
            {
              id: 't-apology',
              genre: 'narrative',
              label: 'Narrative Title 2',
              titleText:
                'Write a story ending with the words: "Neither of us spoke again until the lights curved into view."',
            },
          ],
          plannerBoxes: [
            {
              id: 'p1',
              zoneLabel: 'Beat 1 · Unspoken Tension Aboard',
              guidance: 'Establish dusk harbour ferry, salt wind, and silent distance between cousins.',
              placeholder: 'Manora ferry rail, bruised brass barometer box, silent gulf...',
            },
            {
              id: 'p2',
              zoneLabel: 'Beat 2 · Sparse Confrontation Dialogue',
              guidance: 'Use 2 sharp lines exposing the broken promise without screaming.',
              placeholder: '"You lent it out without asking." Quiet confession without excuses...',
            },
            {
              id: 'p3',
              zoneLabel: 'Beat 3 · Physical Turning Point',
              guidance: 'Use short rhythmic sentences as swell jolts deck and forces split-second care.',
              placeholder: 'Cross-swell tilts deck; slipping timber case; catching it on bruised knees...',
            },
            {
              id: 'p4',
              zoneLabel: 'Beat 4 · Quiet Earned Ending',
              guidance: 'Zero moral sermon — one shared gesture as harbour lights appear.',
              placeholder: 'Shared folded scarf / returned latch key; quiet gaze at shore...',
            },
          ],
          formatChecklist: [
            'Sparse high-stakes dialogue (3–4 short lines, new paragraph per speaker, punctuation inside quotes)',
            'Deliberate rhythmic contrast (short urgent beats at climax + complex flowing sentences)',
            'Locked past tense outside quoted speech (EG-OB-10) and zero clichés (EG-OB-06)',
            'Earned quiet physical resolution — zero preachy moral lecture',
          ],
          modelBand5Title:
            'Write a story about repairing a broken promise during an uncomfortable journey.',
          modelBand5Script:
            'For the first ten minutes after the Manora ferry slipped away from the stone jetty, Salman kept both elbows braced along the flaking blue rail without glancing once in my direction. Between us on the slatted timber bench sat his grandfather’s varnished surveyor’s compass—the brass rim newly dented along its southern hinge because I had lent it carelessly to a school film crew after swearing it would never leave my desk. Diesel exhaust drifted thin and bitter across the darkening channel while gulls wheeled overhead in wide, indifferent circles.\n\n“You didn’t even bring it back yourself,” Salman murmured at last, his voice barely louder than the engine’s steady thrum. “You left it on Auntie’s porch like a parcel.”\n\nI swallowed the tidy excuse I had rehearsed all afternoon along the bus ride. “I panicked,” I admitted quietly. “I thought if I fixed the latch first, you wouldn’t notice.”\n\nHe turned halfway toward me, salt breeze lifting the collar of his jacket, yet before he could answer, the ferry met a broad cargo-ship wake rolling inward from the breakwater. The hull pitched sideways. Unlatched on the wet bench, the varnished mahogany case slid swiftly toward the open drainage gap beside the stern. Dropping straight onto one knee across the gritty, spray-slick planks, I caught the heavy brass corner half an inch short of the churning foam, scraping my knuckles raw against an iron cleat.\n\nFor a long second the boat steadied again. Breathing unevenly, I climbed upright and dried the salt droplets off the engraved lid with the hem of my cotton shirt, checking twice that the floating needle still settled cleanly north. My palm stung sharply where the rust had nicked the skin, though I kept it tucked neatly behind the box.\n\nSalman watched my scraped hand for a quiet heartbeat before reaching into his coat pocket and handing me a clean folded handkerchief. “Wrap that before the salt bites,” he said softly, lifting the brass case onto his lap with careful fingers. “Next time, tell me straight when something breaks.”\n\nI knotted the cloth around my knuckles and nodded once. Neither of us spoke again until the warm amber lights of the island pier curved gently into view.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l4',
          title: 'Upgrade Soap-Opera Dialogue & Cliché Ending to Band 5',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 120,
          maxWords: 250,
          stimulusContext:
            'Remove the melodrama clichés ("tears rolled down like pearls", "heart skipped a beat"), fix the comma splice and tense slide, and replace the preachy moral ending with quiet physical restraint.',
          flawedBand3Script:
            'Salman stood by the ferry rail and tears rolled down like pearls when he saw the dented compass. My heart skipped a beat, I felt terrible about breaking my promise. Suddenly a wave hits the deck and I grab the wooden box while Salman stares quietly. That evening I learned that honesty is the best policy forever.',
          defects: [
            {
              id: 'd-cliches',
              genomeId: 'EG-OB-06',
              label: 'Melodrama clichés ("tears rolled down like pearls", "heart skipped a beat")',
              flawedSnippetPattern: 'tears\\s+rolled\\s+down\\s+like\\s+pearls|heart\\s+skipped\\s+a\\s+beat',
              fixHint: 'Show guilt and hurt through sparse dialogue and tense silence.',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("beat, I felt terrible")',
              flawedSnippetPattern: 'beat,\\s+i\\s+felt',
              fixHint: 'Replace with clean complex syntax or a semicolon.',
            },
            {
              id: 'd-tense',
              genomeId: 'EG-OB-10',
              label: 'Tense sliding ("hits... grab... stares" inside past narration)',
              flawedSnippetPattern: '\\bhits\\b|\\bstares\\b',
              fixHint: 'Lock all narration verbs into past tense ("struck", "caught", "watched").',
            },
            {
              id: 'd-moral',
              genomeId: 'EG-OB-06',
              label: 'Preachy moral ending ("honesty is the best policy forever")',
              flawedSnippetPattern: 'honesty\\s+is\\s+the\\s+best\\s+policy',
              fixHint: 'End with one quiet physical gesture (handing over a folded handkerchief) as lights appear.',
            },
          ],
          upgradedBand5Reference:
            'Salman leaned silently along the flaking blue ferry rail, staring past the dented brass compass resting on the damp bench. “You left it on the porch instead of facing me,” he murmured quietly; every rehearsed excuse vanished from my throat.\n\nA steep cargo wake jolted the hull. Sliding across slick planks, the mahogany box shot toward the open stern until I dropped to one knee and caught the brass rim with scraped knuckles. Watching me wipe salt spray gently from the lid, Salman passed over a clean folded handkerchief without a lecture; neither of us spoke again until the warm harbour lights curved into view.',
        },
        recommendedCalibrationIds: ['cal-comp-b', 'cal-comp-astar', 'cal-comp-d'],
        spokenPitchQuestion:
          'Read aloud the 2 dialogue lines of your ferry scene and explain why you cut all small talk.',
      },
      timedScriptStudio: {
        taskKind: 'narrative_composition',
        taskTitle: 'Paced Climax & Quiet Resolution',
        examConditionLabel: '25 Marks · Sparse Dialogue + Pacing',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Harbour Ferry Crossing',
        stimulusText:
          'Build tension with 2–3 crisp dialogue lines, short climax sentences, and an earned physical ending.',
        taskInstruction:
          'Write a tightly paced ferry narrative with spotless dialogue punctuation and zero moral preaching.',
        requiredContentAnchors: ['ferry', 'compass', 'handkerchief'],
        modelResponseTitle: 'Band 5 Pacing Reference',
        modelResponseText:
          '“You left it on the porch,” Salman murmured beside the ferry rail. A steep wake pitched the hull. I dropped onto slick planks and caught the brass compass box before it vanished; Salman quietly passed me a folded handkerchief as pier lights appeared.',
        spokenDefenseQuestion:
          'Explain aloud how sentence length shifted during the climax.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l4-r1',
            questionText:
              'Which dialogue punctuation is 100% accurate under Cambridge Band 5 W5?',
            options: [
              '"Keep the compass buttoned inside your coat." he murmured softly.',
              'Keep the compass buttoned inside your coat, the boy muttered.',
              '“Keep the compass buttoned inside your coat,” he whispered.',
              '"Keep the compass buttoned inside your coat", He said quietly.',
            ],
            correctAnswer:
              '“Keep the compass buttoned inside your coat,” he whispered.',
            explanation:
              'Comma inside closing quotes + lowercase speech tag.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l4-r2',
            questionText:
              'Why should you avoid closing a narrative with "That day I learned honesty is the best policy"?',
            options: [
              'Examiners dislike honest characters.',
              'Ending a story with a direct moral proverb is penalized solely because proverbs belong exclusively inside Directed Writing speeches.',
              'It makes the essay too vivid.',
              'Explicit moralizing sounds juvenile; an understated physical gesture delivers far stronger Band 5 resonance.',
            ],
            correctAnswer:
              'Explicit moralizing sounds juvenile; an understated physical gesture delivers far stronger Band 5 resonance.',
            explanation:
              'Earned physical endings lift W1 and W2 into Band 5.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L5: Sentence Variety & Punctuation Mastery (Semicolons, Colons, Em-Dashes)
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[4]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'On both Cambridge 1123 (W3 + W5) and IGCSE 0500, punctuation is NOT just error-avoidance — it is an active style weapon! Candidates who rely solely on full stops and comma splices cap around 9–10/15 Style; intentional semicolons (joining twin balanced clauses), colons (unveiling sensory detail), and em-dashes (rhythmic emphasis) lift Style into 13–15/15.',
        pakistaniMarkLossTrap:
          'Joining every pair of full sentences with a bare comma ("The kiln cooled slowly, ash drifted across the bricks") — creating chronic comma splices (EG-OB-07) that drag down W5 accuracy.',
        aStarShiftRule:
          'Master the Band 5 Punctuation Trio: (1) Semicolon `;` between closely linked full sentences, (2) Colon `:` before a sharp reveal or sensory list, (3) Em-dash `—` for dramatic pause — while ruthlessly hunting every comma splice.',
        urduSummary:
          'Band 5 اسلوب کے لیے دو مکمل جملوں کے درمیان غلط کوما (comma splice) ختم کریں اور سیمی کولن (;)، کولن (:) اور ایم ڈیش (—) کا بامقصد استعمال سیکھیں۔',
        timeAllocationRows: [
          {
            section: 'Draft Scene With Conscious Rhythm Variance',
            marks: 'W3 Range',
            timeBudget: '36 min',
            targetPace: 'Mix 5-word beats + complex clauses',
          },
          {
            section: 'Dedicated Punctuation & Splice Audit',
            marks: 'W5 Accuracy',
            timeBudget: '10 min',
            targetPace: 'Check every comma before he/it/however',
          },
        ],
        microCheck: {
          questionText:
            'Which sentence repairs the comma splice ("The bridge fog thickened, nobody crossed the iron tracks") with Band 5 control?',
          options: [
            'The bridge fog thickened, it was very foggy.',
            'The bridge fog thickened; still, nobody stepped onto the iron tracks.',
            'The bridge fog thickened, however nobody crossed the iron tracks.',
          ],
          correctAnswer:
            'The bridge fog thickened; still, nobody stepped onto the iron tracks.',
          examinerExplanation:
            'Semicolon joins two balanced full clauses cleanly while sharpening suspense.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'See how replacing comma splices with purposeful colons, semicolons, and em-dashes transforms prose rhythm.',
        pairs: [
          {
            id: 'ob5-l5-c1',
            label: 'Semicolon Repair of Comma Splice',
            weakBandLabel: 'Band 2 — Comma Splice (EG-OB-07)',
            weakScript:
              'Evening smoke curled from the brick chimney, potters stacked raw clay jars along the damp ledge.',
            targetBandLabel: 'Band 5 — Balanced Semicolon Pairing',
            targetScript:
              'Evening smoke curled steadily from the brick chimney; along the damp ledge, potters aligned rows of pale, unfired clay jars.',
            examinerAnnotation:
              'Eliminates splice while inverting the second clause for rhythmic elegance.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-c2',
            label: 'Colon Sensory Reveal',
            weakBandLabel: 'Band 2 — Flat Choppy Sentences',
            weakScript:
              'The workshop had three distinct smells. They were wet river clay, woodsmoke, and bitter cardamom tea.',
            targetBandLabel: 'Band 5 — Dramatic Colon Reveal',
            targetScript:
              'Three unmistakable scents defined the pottery yard: cold river clay, sharp eucalyptus woodsmoke, and bitter cardamom tea simmering over coals.',
            examinerAnnotation:
              'Colon builds anticipation and delivers crisp parallel cadence.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-c3',
            label: 'Em-Dash Rhythmic Emphasis',
            weakBandLabel: 'Band 2 — Monotonous Flow',
            weakScript:
              'He spun the heavy stone wheel slowly and carefully because even one tiny tremble would ruin the rim.',
            targetBandLabel: 'Band 5 — Controlled Em-Dash Pause',
            targetScript:
              'He nudged the heavy stone wheel into a calm orbit—one careless tremble of the thumb would buckle the thin wet rim—until the pitcher rose smooth and symmetrical.',
            examinerAnnotation:
              'Parenthetical em-dashes spotlight high-wire tension mid-sentence.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Diagnose four punctuation mechanics accurately.',
        items: [
          {
            id: 'ob5-l5-t1',
            stimulusLine:
              'Sentence: "The lantern dimmed, shadows stretched across the workshop floor."',
            questionText: 'What error weakens this sentence?',
            options: [
              'Erratic past-to-present verb tense sliding across two independent descriptive clauses without an anchor verb.',
              'Missing quotation marks.',
              'Comma splice — two complete sentences joined only by a comma (replace comma with `;` or `.`).',
            ],
            correctAnswer:
              'Comma splice — two complete sentences joined only by a comma (replace comma with `;` or `.`).',
            explanation:
              'Never let a bare comma hold two main subject-verb clauses together (EG-OB-07).',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-t2',
            stimulusLine:
              'Correct colon rule: "The kiln required patience: ___"',
            questionText: 'What must ALWAYS precede a colon `:` in formal prose?',
            options: [
              'A grammatically complete independent clause.',
              'A preposition like "such as:" or "including:".',
              'A single conjunction like "and:".',
            ],
            correctAnswer: 'A grammatically complete independent clause.',
            explanation:
              'Never write "such as: clay, ash, fire" — complete the clause before the colon.',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-t3',
            stimulusLine:
              'Using "however" between two full sentences.',
            questionText: 'Which punctuation pattern is 100% spotless?',
            options: [
              '"The kiln cooled slowly however red embers still burned inside the ash pit."',
              '"The kiln cooled slowly; however, red embers still glowed beneath the grate."',
              '"The kiln cooled slowly, however, red embers still pulsed under the iron mesh."',
            ],
            correctAnswer:
              '"The kiln cooled slowly; however, red embers still glowed beneath the grate."',
            explanation:
              'Semicolon before "however", comma after "however".',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-t4',
            stimulusLine:
              'Moderation rule for advanced punctuation.',
            questionText: 'Should you put a semicolon or em-dash inside every single sentence?',
            options: [
              'Yes — placing at least twenty semicolons and colons across every paragraph guarantees full W5 punctuation marks automatically.',
              'Avoid them completely.',
              'No — deploy 3–5 purposeful semicolons, colons, or em-dashes across a 400-word essay for natural rhythm.',
            ],
            correctAnswer:
              'No — deploy 3–5 purposeful semicolons, colons, or em-dashes across a 400-word essay for natural rhythm.',
            explanation:
              'Restrained variety feels effortless and authentic.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Sentence Variety & Punctuation Control (W3 / W5)',
        examConditionLabel: '25 Marks · Semicolon, Colon & Em-Dash Craft',
        compositionSpec: {
          primaryGenre: 'descriptive',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Write a 350–450 word atmospheric description of a traditional pottery yard at twilight. Showcase deliberate sentence-length contrast (short crisp beats + flowing clauses) alongside purposeful semicolons, colons, and em-dashes — with ZERO comma splices.',
          titleOptions: [
            {
              id: 't-pottery-yard',
              genre: 'descriptive',
              label: 'Descriptive Title 1 (Featured)',
              titleText:
                'Describe a traditional brick pottery yard at twilight as the kilns cool.',
            },
            {
              id: 't-iron-bridge',
              genre: 'descriptive',
              label: 'Descriptive Title 2',
              titleText:
                'Describe an old steel river bridge as mist settles over evening commuters.',
            },
          ],
          plannerBoxes: [
            {
              id: 's1',
              zoneLabel: 'Zone 1 · Twilight Yard & Smoke (Colon Reveal)',
              guidance: 'Use a clean colon to unveil 3 distinct twilight scents or colours.',
              placeholder: 'Three scents ruled the yard: wet river clay, woodsmoke, cardamom...',
            },
            {
              id: 's2',
              zoneLabel: 'Zone 2 · The Spinning Wheel (Em-Dash Pause)',
              guidance: 'Highlight precise craftsman focus with an em-dash interruption.',
              placeholder: 'Heavy stone wheel—one slip ruins the neck—rising wet terracotta...',
            },
            {
              id: 's3',
              zoneLabel: 'Zone 3 · Cooling Kiln Embers (Semicolon Balance)',
              guidance: 'Link two balanced twilight impressions cleanly using a semicolon.',
              placeholder: 'White ash hushed the dome; beneath the grate, stubborn embers pulsed...',
            },
            {
              id: 's4',
              zoneLabel: 'Zone 4 · Nightfall Stillness (Short Rhythmic Beat)',
              guidance: 'Anchor the ending with a crisp 4–7 word sentence beside a calm closing line.',
              placeholder: 'The wheel stopped. Quiet clay shelves gleaming under cool lantern light...',
            },
          ],
          formatChecklist: [
            'Deploy at least 2 purposeful semicolons, colons, or em-dashes cleanly',
            'Zero comma splices (scan every comma before "however", "he", "it", "they")',
            'Deliberate sentence-length contrast (std dev >= 4.5 words across sentences)',
            '350–450 words of rich sensory description with zero plot drift',
          ],
          modelBand5Title:
            'Describe a traditional brick pottery yard at twilight as the kilns cool.',
          modelBand5Script:
            'At dusk, three unmistakable scents ruled the brick pottery yard behind the canal embankment: cold river clay, sharp eucalyptus woodsmoke, and sweet cardamom tea simmering beside the outer wall. Overhead, bruised violet twilight settled gently across rows of upturned earthen pitchers drying along wooden racks. No machinery rattled inside the compound; only the soft rhythmic hiss of cooling brick chimneys marked the slow retreat of daytime heat.\n\nBeneath a low thatched awning, master potter Ustad Latif sat hunched over a sunken flywheel buried flush with the packed mud floor. His bare heel kicked the lower stone disc into a steady, whispering orbit. Wet ochre clay rose smoothly between his palms—one careless tremble of the thumb would buckle the paper-thin neck—until a slender water carafe emerged clean and symmetrical against the gloom. Every few seconds he dipped his knuckles into a tin bowl of milky slip, smoothing faint spiral grooves that caught the pale sheen of the hanging workshop bulb.\n\nAcross the narrow courtyard stood the beehive firing kiln, sealed since morning with plastered mud and dry straw. White ash drifted quietly off its sloped dome; beneath the iron vent grate, stubborn crimson embers still pulsed like slow breathing in the gathering dark. Stacked neatly beside the warm brick apron lay yesterday’s finished jars, still releasing faint metallic ticks as their glazed surfaces contracted against the cool evening breeze. Even the stray yard dogs curled respectfully along the outer warmth, noses tucked beneath dusty paws.\n\nGradually, the flywheel slowed. A final sighing scrape trailed across the timber rim, and stillness returned to the shed. Latif wiped chalky clay along his cotton apron, lifted a tin lantern onto its rusted nail, and stepped quietly back to inspect the wet shelves standing straight in single file. Outside the mud archway, crickets began threading their silver notes through the willow reeds; inside, rows of pale unbaked vessels waited patiently in amber shadow for tomorrow’s fire.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l5',
          title: 'Eliminate 4 Comma Splices & Flat Syntax in a Band 3 Script',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Fix all 4 comma splices using semicolons, colons, or full stops, and vary sentence length deliberately.',
          flawedBand3Script:
            'Twilight settled over the brick pottery yard, smoke curled gently from the low chimneys. Latif kicked the heavy stone wheel, it spun smoothly beneath his wet palms. The kiln cooled slowly, however red embers still glowed beneath the iron grate. Night arrived quietly, crickets started singing along the willow embankment.',
          defects: [
            {
              id: 'd-splice-1',
              genomeId: 'EG-OB-07',
              label: 'Comma splice #1 ("pottery yard, smoke curled")',
              flawedSnippetPattern: 'pottery\\s+yard,\\s+smoke\\s+curled',
              fixHint: 'Replace with a semicolon or crisp full stop.',
            },
            {
              id: 'd-splice-2',
              genomeId: 'EG-OB-07',
              label: 'Comma splice #2 ("stone wheel, it spun")',
              flawedSnippetPattern: 'stone\\s+wheel,\\s+it\\s+spun',
              fixHint: 'Use a semicolon, em-dash, or relative clause ("which spun").',
            },
            {
              id: 'd-splice-3',
              genomeId: 'EG-OB-07',
              label: 'Comma splice #3 ("cooled slowly, however")',
              flawedSnippetPattern: 'cooled\\s+slowly,\\s+however',
              fixHint: 'Use "; however," cleanly between independent clauses.',
            },
            {
              id: 'd-splice-4',
              genomeId: 'EG-OB-07',
              label: 'Comma splice #4 ("arrived quietly, crickets started")',
              flawedSnippetPattern: 'arrived\\s+quietly,\\s+crickets\\s+started',
              fixHint: 'Split into a crisp short sentence + flowing sensory close.',
            },
          ],
          upgradedBand5Reference:
            'Twilight settled gently over the brick pottery yard; thin ribbons of eucalyptus smoke curled steadily from the low chimneys. Beneath the awning, Latif kicked the heavy stone flywheel—one steady turn after another—until wet ochre clay rose smoothly between his palms into a slender carafe.\n\nAcross the courtyard, the beehive kiln cooled slowly; however, stubborn crimson embers still pulsed beneath the iron grate. Night arrived cleanly. Inside amber lantern light, rows of damp clay jars waited in calm silence while crickets began singing along the willow embankment.',
        },
        recommendedCalibrationIds: ['cal-comp-astar', 'cal-comp-b', 'cal-comp-d'],
        spokenPitchQuestion:
          'Read aloud one semicolon sentence and one short rhythmic sentence from your draft to hear the contrast.',
      },
      timedScriptStudio: {
        taskKind: 'descriptive_composition',
        taskTitle: 'Semicolon, Colon & Em-Dash Mastery',
        examConditionLabel: '25 Marks · Zero Comma Splices',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Twilight Brick Pottery Yard',
        stimulusText:
          'Describe the cooling kilns and spinning wheel using semicolons, colons, em-dashes, and zero comma splices.',
        taskInstruction:
          'Write an atmospheric twilight description with varied punctuation and zero comma splices.',
        requiredContentAnchors: ['clay', 'embers', 'lantern'],
        modelResponseTitle: 'Band 5 Punctuation Reference',
        modelResponseText:
          'Three scents filled the pottery yard: wet river clay, woodsmoke, and cardamom tea. The stone wheel spun smoothly—one careless slip would buckle the rim—while beneath the cooling kiln grate, stubborn embers still pulsed in twilight.',
        spokenDefenseQuestion:
          'Explain aloud how you audited every comma before "however" and pronouns.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l5-r1',
            questionText:
              'Which punctuation pattern accurately links two full sentences using "however"?',
            options: [
              'Opening clause A: however; closing sentence B.',
              'Clause A; however, Clause B.',
              'Main clause one, however, contrasting clause two.',
              'Independent clause A however subordinate clause B.',
            ],
            correctAnswer: 'Clause A; however, Clause B.',
            explanation:
              'A comma before "however" between two independent clauses creates a comma splice (EG-OB-07).',
            errorGenomeId: 'EG-OB-07',
          },
          {
            id: 'ob5-l5-r2',
            questionText:
              'What is the golden grammatical check before placing a colon `:`?',
            options: [
              'Only use colons inside dialogue.',
              'Place a comma right after the colon.',
              'Ensure the words before the colon form a complete standalone sentence.',
              'Always place a formal colon directly after "such as:" or "including:" before listing descriptive nouns.',
            ],
            correctAnswer:
              'Ensure the words before the colon form a complete standalone sentence.',
            explanation:
              'Complete clause -> colon -> crisp reveal earns Band 5 W5.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L6: Narrative & Essay Tense Consistency & Subject-Verb Proofreading
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[5]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'When exam clocks hit 10 minutes remaining, even bright candidates accidentally slide from past-tense narration ("walked", "checked", "glanced") into present-tense narration ("runs", "opens", "whispers") — a glaring Band-capping accuracy slip (EG-OB-10) alongside subject-verb agreement errors ("The stack of files were...").',
        pakistaniMarkLossTrap:
          'Proofreading only for spelling mistakes while missing finite-verb tense switches across Paragraphs 2 and 3, or letting plural nouns inside prepositional phrases hijack singular verbs ("One of the lanterns were flickering").',
        aStarShiftRule:
          'Run a dedicated 4-Minute Finite-Verb Sweep before handing in Paper 2: scan ONLY the main verb of every non-dialogue sentence to verify 100% locked anchor tense + exact subject-verb head noun match.',
        urduSummary:
          'پرچہ جمع کرانے سے پہلے آخری 4 منٹ صرف افعال (verbs) کی جانچ کے لیے رکھیں تاکہ کہانی ماضی سے حال کے ٹینس میں نہ پھسلے اور واحد/جمع فاعل کی مطابقت درست رہے۔',
        timeAllocationRows: [
          {
            section: 'Draft Focused Narrative Scene (Locked Past)',
            marks: 'W1/W2',
            timeBudget: '38 min',
            targetPace: 'Dialogue may use present; narration stays past',
          },
          {
            section: '4-Min Finite-Verb & SVA Proofread Sweep',
            marks: 'W5 / EG-OB-10',
            timeBudget: '4 min',
            targetPace: 'Circle every narration main verb',
          },
        ],
        microCheck: {
          questionText:
            'Spot the dual verb error: "Each of the backup batteries were dead, so Nurse Amina checks the kerosene wick and whispered quietly."',
          options: [
            'Change "whispered" to "whispering" only.',
            'Both finite verbs match plural "batteries" and maintain vivid immediate narrative pacing cleanly without any error.',
            '"Each ... was dead" (singular head noun) AND "checked" (locked past tense matching "whispered").',
          ],
          correctAnswer:
            '"Each ... was dead" (singular head noun) AND "checked" (locked past tense matching "whispered").',
          examinerExplanation:
            'Fixes both singular SVA ("Each ... was") and tense consistency ("checked / whispered").',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Watch a 4-minute verb audit lock tense and subject-verb agreement cleanly.',
        pairs: [
          {
            id: 'ob5-l6-c1',
            label: 'Past Narration With Present Dialogue (Legal vs. Illegal Shift)',
            weakBandLabel: 'Band 2 — Narration Slides Into Present',
            weakScript:
              'I climbed the clinic steps and open the wooden door while the rain pours loudly behind me.',
            targetBandLabel: 'Band 5 — Locked Past Narration + Natural Dialogue',
            targetScript:
              'I climbed the clinic steps and pushed the heavy wooden door open while rain hammered behind me. “The cold-chain freezer drops two degrees every hour,” Nurse Amina warned softly.',
            examinerAnnotation:
              'Present tense stays strictly inside speech marks; narration remains 100% past tense.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-c2',
            label: 'Head-Noun Subject-Verb Agreement',
            weakBandLabel: 'Band 2 — Prepositional Phrase SVA Trap',
            weakScript:
              'The row of glass vaccine vials were rattling inside the insulated steel box.',
            targetBandLabel: 'Band 5 — Exact Singular Agreement',
            targetScript:
              'The row of glass vaccine vials was rattling gently inside the insulated steel box.',
            examinerAnnotation:
              'Head noun is singular "row", not plural "vials".',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-c3',
            label: 'Past Perfect for Earlier Action',
            weakBandLabel: 'Band 2 — Confused Timeline',
            weakScript:
              'When the mechanic arrives at midnight, the clinic generator already stopped two hours earlier.',
            targetBandLabel: 'Band 5 — Clean Past Simple + Past Perfect',
            targetScript:
              'When the mechanic arrived at midnight, the clinic generator had already stalled two hours earlier.',
            examinerAnnotation:
              '"Had stalled" cleanly marks the earlier event before "arrived".',
            errorGenomeId: 'EG-OB-10',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Run a rapid finite-verb and agreement audit on four exam sentences.',
        items: [
          {
            id: 'ob5-l6-t1',
            stimulusLine:
              'Sentence: "Neither of the spare fuse cartridges ___ intact."',
            questionText: 'Which verb satisfies strict formal agreement?',
            options: [
              'was',
              'were (plural agreeing with "lanterns")',
              'are being',
            ],
            correctAnswer: 'was',
            explanation:
              '"Neither of + plural noun" takes singular "was" in formal Cambridge writing.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-t2',
            stimulusLine:
              'Narration excerpt: "He checked the voltage dial, sighs quietly, and tightened the brass clamp."',
            questionText: 'Which word breaks tense consistency?',
            options: [
              '"tightened"',
              '"sighs" -> must be past simple "sighed".',
              '"checked" -> must be present "checks"',
            ],
            correctAnswer: '"sighs" -> must be past simple "sighed".',
            explanation:
              'Keep parallel finite verbs strictly matched in past simple (EG-OB-10).',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-t3',
            stimulusLine:
              'Dialogue rule inside a past-tense story.',
            questionText: 'Is present tense allowed INSIDE quotation marks ("‘The engine needs oil,’ he said") in a past-tense story?',
            options: [
              'No — spoken words inside quotation marks must always shift into past perfect to match outside narrative tense.',
              'Only questions may use present tense.',
              'Yes — characters speak in their own present moment inside quotes, while all outside narration stays locked in past tense.',
            ],
            correctAnswer:
              'Yes — characters speak in their own present moment inside quotes, while all outside narration stays locked in past tense.',
            explanation:
              'Separating spoken present from narrated past keeps timelines spotless.',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-t4',
            stimulusLine:
              'Sentence: "The cluster of storm clouds over the foothills ___ blocking the moonlight."',
            questionText: 'Which verb agrees with the true head subject?',
            options: [
              'was (head subject = singular "cluster")',
              'were (plural agreeing with "lanterns")',
              'have been',
            ],
            correctAnswer: 'was (head subject = singular "cluster")',
            explanation:
              'Ignore intervening prepositional phrases ("of storm clouds over the foothills").',
            errorGenomeId: 'EG-OB-10',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'Paper 2 Section B · Tense Lock & Verb Proofreading (W5)',
        examConditionLabel: '25 Marks · 100% Locked Past Tense & Clean SVA',
        compositionSpec: {
          primaryGenre: 'narrative',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Write a 350–450 word narrative set during a midnight power outage at a small town dispensary as a nurse and a young electrician race to restart the vaccine-fridge generator. Maintain 100% locked past-tense narration and exact subject-verb agreement.',
          titleOptions: [
            {
              id: 't-dispensary',
              genre: 'narrative',
              label: 'Narrative Title 1 (Featured)',
              titleText:
                'Write a story about keeping calm during an urgent midnight repair.',
            },
            {
              id: 't-blackout-lab',
              genre: 'narrative',
              label: 'Narrative Title 2',
              titleText:
                'Write a story about a quiet team effort nobody outside ever heard about.',
            },
          ],
          plannerBoxes: [
            {
              id: 'v1',
              zoneLabel: 'Beat 1 · Generator Stalls (Past + Past Perfect)',
              guidance: 'Establish the dispensary blackout and the warming vaccine box.',
              placeholder: 'Generator had stalled at 11 p.m.; temperature gauge blinking...',
            },
            {
              id: 'v2',
              zoneLabel: 'Beat 2 · Inspecting the Relay Box (Locked Past)',
              guidance: 'Use crisp past-tense verbs and exact singular/plural SVA.',
              placeholder: 'Row of fuses was intact; charred copper wire discovered under torchlight...',
            },
            {
              id: 'v3',
              zoneLabel: 'Beat 3 · Steady Rewiring Climax',
              guidance: 'Show calm focus with 2 lines of present-tense dialogue inside quotes.',
              placeholder: '"Hold the torch steady." Stripped wire, tightened brass terminal...',
            },
            {
              id: 'v4',
              zoneLabel: 'Beat 4 · Cooling Hum Restored',
              guidance: 'Close cleanly with the steady green LED and calm dawn relief.',
              placeholder: 'Engine coughed alive; green thermostat steady; quiet cup of tea...',
            },
          ],
          formatChecklist: [
            '100% locked past-tense narration outside quotation marks (zero tense sliding EG-OB-10)',
            'Accurate past perfect ("had stalled") for events before the scene began',
            'Clean subject-verb agreement on collective/prepositional subjects ("Each of the...", "The row of...")',
            '350–450 words with zero clichés or comma splices',
          ],
          modelBand5Title:
            'Write a story about keeping calm during an urgent midnight repair.',
          modelBand5Script:
            'By half past eleven, the digital thermometer taped to the steel vaccine cabinet had crept upward by two silent degrees. Inside the shuttered dispensary on the edge of Bahawalpur, the backup diesel generator had stalled nearly ninety minutes earlier when a storm branch tore down the feeder line along the canal road. Only a single rechargeable lantern cast pale rings across the tiled counter while Nurse Rubina checked the ice-pack log with quiet steadiness.\n\nWhen teenage apprentice electrician Bilal hurried through the side doorway shaking rain from his cap, neither of them wasted breath on panic. “We have roughly forty minutes before the cold chain crosses eight degrees,” Rubina explained calmly, holding the torch steady beside the damp outer verandah. Every one of the main ceramic fuses was intact; the fault lay deeper inside the metal starter box mounted above the oil tank.\n\nKneeling on a folded rubber mat, Bilal unscrewed the rusted faceplate and traced each colour-coded lead with careful fingertips. Outside, gusts rattled the tin awning while fat drops splashed against his boots. Beneath the secondary relay switch, a thin strand of scorched copper had snapped cleanly away from its brass terminal, blackened by afternoon dampness. Reaching into his canvas pouch, Bilal drew out insulated pliers, stripped back half an inch of fresh wire, and guided the bright copper core neatly beneath the tiny washer.\n\n“Ready to test the choke?” he murmured without looking up.\n\nRubina nodded once and pressed the red ignition switch. For three tense seconds the flywheel coughed dryly and faltered. Bilal held his breath, tightening the earth clamp a quarter-turn further before signalling her to try once more. On the second turn, the stubborn diesel engine caught with a deep, reassuring rattle; inside the treatment room, the small green compressor lamp above the vaccine cabinet blinked smoothly back to life.\n\nTen minutes later, the thermometer display settled steadily back to four degrees. Rubina poured two tin mugs of lukewarm tea from her flask and handed one across the damp doorstep. No headline would ever mention the midnight repair, yet as rain eased into soft drizzle across the dark courtyard, both of them listened contentedly to the even mechanical hum keeping three hundred morning doses safe.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l6',
          title: 'Audit & Repair Past/Present Tense Slides & SVA Traps',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Fix every past/present tense slide, repair the two subject-verb agreement errors ("Each of the fuses were", "The row of vials were"), and fix the comma splice.',
          flawedBand3Script:
            'Nurse Rubina checked the vaccine cabinet and notices the temperature rising fast. Each of the backup fuses were intact, however the row of glass vials were growing warm inside the steel locker. Bilal opens the starter box, strips the burnt copper wire, and tightened the brass screw until the generator finally started.',
          defects: [
            {
              id: 'd-tense-1',
              genomeId: 'EG-OB-10',
              label: 'Present tense slide ("notices... opens... strips") inside past narration',
              flawedSnippetPattern: '\\bnotices\\b|\\bopens\\b|\\bstrips\\b',
              fixHint: 'Lock all narration verbs into past tense ("noticed", "opened", "stripped").',
            },
            {
              id: 'd-sva-1',
              genomeId: 'EG-OB-10',
              label: 'Subject-verb error #1 ("Each of the backup fuses were")',
              flawedSnippetPattern: 'each\\s+of\\s+the\\s+backup\\s+fuses\\s+were',
              fixHint: '"Each" is singular -> "Each of the backup fuses was".',
            },
            {
              id: 'd-sva-2',
              genomeId: 'EG-OB-10',
              label: 'Subject-verb error #2 ("row of glass vials were")',
              flawedSnippetPattern: 'row\\s+of\\s+glass\\s+vials\\s+were',
              fixHint: 'Head noun "row" is singular -> "row of glass vials was".',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice before "however"',
              flawedSnippetPattern: ',\\s*however\\b',
              fixHint: 'Use "; however," cleanly between two independent clauses.',
            },
          ],
          upgradedBand5Reference:
            'Nurse Rubina checked the vaccine cabinet under pale lantern light and noticed the digital temperature creeping upward. Each of the backup fuses was completely intact; however, the row of glass vials was growing dangerously warm inside the steel locker while rain lashed the tin verandah.\n\nKneeling calmly on a dry rubber mat, young electrician Bilal opened the rusted starter box, traced the scorched terminal, and stripped half an inch of clean copper wire. He tightened the brass screw firmly until the diesel engine coughed alive, restoring the steady green compressor light before morning.',
        },
        recommendedCalibrationIds: ['cal-comp-b', 'cal-comp-astar', 'cal-comp-d'],
        spokenPitchQuestion:
          'In 20 seconds, explain aloud how you distinguish legal present-tense dialogue from illegal narration tense sliding.',
      },
      timedScriptStudio: {
        taskKind: 'narrative_composition',
        taskTitle: 'Locked-Tense Midnight Repair Narrative',
        examConditionLabel: '25 Marks · Zero Tense Sliding',
        targetMinWords: 120,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Dispensary Generator Rescue',
        stimulusText:
          'Maintain 100% locked past tense and exact singular/plural SVA throughout the repair scene.',
        taskInstruction:
          'Write a crisp narrative scene with spotless tense consistency and subject-verb agreement.',
        requiredContentAnchors: ['dispensary', 'generator', 'copper'],
        modelResponseTitle: 'Band 5 Tense-Lock Reference',
        modelResponseText:
          'Each of the ceramic fuses was intact; however, the row of glass vials was warming rapidly. Bilal opened the starter box, stripped fresh copper wire, and tightened the brass clamp until the diesel generator hummed steadily back to life.',
        spokenDefenseQuestion:
          'Explain aloud which subject-verb trap you caught during proofreading.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l6-r1',
            questionText:
              'Which verb correctly completes: "The row of porcelain switches along the damp wall ___ corroded"?',
            options: [
              'was (agrees with singular head subject "row")',
              'were (plural agreeing with nearest noun "switches")',
              'are being',
              'have been',
            ],
            correctAnswer: 'was (agrees with singular head subject "row")',
            explanation:
              'Always match the verb to the head noun before "of..." (EG-OB-10).',
            errorGenomeId: 'EG-OB-10',
          },
          {
            id: 'ob5-l6-r2',
            questionText:
              'How should you proofread for EG-OB-10 tense sliding in the final 4 minutes of Paper 2?',
            options: [
              'Check only the title.',
              'Scan every finite narration verb outside quotation marks to verify 100% alignment with your chosen anchor tense.',
              'Convert every spoken present-tense line inside character dialogue into past perfect during your final proofread.',
              'Delete every verb ending in -ed.',
            ],
            correctAnswer:
              'Scan every finite narration verb outside quotation marks to verify 100% alignment with your chosen anchor tense.',
            explanation:
              'A targeted finite-verb scan catches slips in seconds.',
            errorGenomeId: 'EG-OB-10',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L7: FBISE / BISE 250-300 Word Discursive & Analytical Essays
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[6]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'Under Pakistan’s revamped FBISE SLO (Student Learning Outcomes) and progressive BISE marking keys, rote-memorized guide-book essays stuffed with irrelevant Shakespeare quotes and "Since time immemorial..." openers no longer win A1 (90%+). Board examiners now reward crisp 250–300 word thesis-driven analytical essays with concrete Pakistani civic evidence, a candid counter-argument + rebuttal, and spotless modern English.',
        pakistaniMarkLossTrap:
          'Cramming generic quotes ("Knowledge is power", "Water is life"), opening with "In the modern era of science and technology", writing L1 calques ("cope up with", "discuss about"), and rambling to 500 repetitive words.',
        aStarShiftRule:
          'Follow the 4-Box SLO Essay Frame inside 250–300 words: (1) Crisp Thesis Statement -> (2) Concrete Evidence Pillar -> (3) Counter-Argument & Rebuttal ("Although critics cite upfront cost...") -> (4) Practical Civic Policy Conclusion.',
        urduSummary:
          'FBISE SLO کے 250 تا 300 الفاظ والے مضمون میں رٹے ہوئے اقتباسات کے بجائے واضح تھیسس، پاکستانی شہری شواہد، مخالف نکتے کا مدلل جواب اور سادہ درست انگریزی A1 گریڈ دلاتی ہے۔',
        timeAllocationRows: [
          {
            section: '4-Box Thesis & Rebuttal Outline',
            marks: 'Plan',
            timeBudget: '4 min',
            targetPace: '1 clear claim + 1 rebuttal',
          },
          {
            section: 'Draft 250–300w Analytical Essay',
            marks: '15–20 Board',
            timeBudget: '22 min',
            targetPace: '4 crisp paragraphs (~70w each)',
          },
          {
            section: 'Calque & Cliché Sweep',
            marks: 'Accuracy',
            timeBudget: '4 min',
            targetPace: 'Zero "cope up with" / clichés',
          },
        ],
        microCheck: {
          questionText:
            'Which opening paragraph earns top FBISE SLO discursive essay marks on urban water conservation and rooftop solar?',
          options: [
            'As groundwater tables sink beneath Lahore and Karachi while summer grid tariffs soar, pairing rooftop rainwater harvesting with domestic solar panels is no longer a luxury—it is the most practical safeguard for urban resilience.',
            'I beg to state that Pakistan has water problems and we should all be very good citizens.',
            'Since time immemorial, clean water has been an invaluable blessing for humanity and solar power is truly a remarkable double-edged sword in the modern globalized world where every citizen must awaken and work together.',
          ],
          correctAnswer:
            'As groundwater tables sink beneath Lahore and Karachi while summer grid tariffs soar, pairing rooftop rainwater harvesting with domestic solar panels is no longer a luxury—it is the most practical safeguard for urban resilience.',
          examinerExplanation:
            'Immediate local civic grounding + clear arguable thesis with zero memorized filler.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Contrast guide-book rote essays against crisp, A1-grade FBISE SLO analytical prose.',
        pairs: [
          {
            id: 'ob5-l7-c1',
            label: 'Specific Civic Evidence vs. Crammed Slogans',
            weakBandLabel: 'Band 2 — Guide-Book Slogan Padding',
            weakScript:
              'As a famous poet said, "Water is life." We should save every drop because without water nobody can live on earth.',
            targetBandLabel: 'Band 5 (A1) — Concrete Civic Mechanism',
            targetScript:
              'Retrofitting municipal schools and apartment roofs with simple gravel recharge wells channels July monsoon runoff directly back into depleted urban aquifers instead of flooding arterial roads.',
            examinerAnnotation:
              'Replaces empty platitudes with a real, concrete Pakistani civic solution.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l7-c2',
            label: 'Balanced Counter-Argument & Rebuttal',
            weakBandLabel: 'Band 2 — One-Sided Preaching',
            weakScript:
              'Everyone should immediately install solar panels and nobody has any excuse.',
            targetBandLabel: 'Band 5 (A1) — Realistic Cost Rebuttal',
            targetScript:
              'Admittedly, steep upfront inverter and panel prices place standalone solar systems beyond modest salaried households; however, shared neighbourhood micro-grids and low-interest green utility billing spread installation costs across affordable monthly instalments.',
            examinerAnnotation:
              'Acknowledges affordability fairly and answers it with a realistic financing model.',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob5-l7-c3',
            label: 'Clean Academic English vs. Board Calques',
            weakBandLabel: 'Band 2 — L1 Calques (EG-OB-08)',
            weakScript:
              'Cities cannot cope up with heatwaves unless planners discuss about clean energy soon.',
            targetBandLabel: 'Band 5 (A1) — Natural Idiomatic Prose',
            targetScript:
              'Cities cannot withstand worsening heatwaves unless municipal planners prioritize decentralized clean energy and aquifer recharge.',
            examinerAnnotation:
              'Eliminates "cope up with" and "discuss about" effortlessly.',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Check four FBISE / BISE SLO essay standards.',
        items: [
          {
            id: 'ob5-l7-t1',
            stimulusLine:
              'FBISE SLO unseen essay word window.',
            questionText: 'What length balances analytical depth and zero error fatigue?',
            options: [
              '700 sprawling words padded with memorized Urdu-translated couplets and broad slogans.',
              '250–300 tightly structured words across 4 cohesive paragraphs.',
              '90 words in one block.',
            ],
            correctAnswer:
              '250–300 tightly structured words across 4 cohesive paragraphs.',
            explanation:
              'Matches FBISE/BISE analytical essay rubric exactly.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob5-l7-t2',
            stimulusLine:
              'Role of Paragraph 3 in a 4-paragraph discursive essay.',
            questionText: 'Why does Paragraph 3 include a brief counter-argument before rebutting it?',
            options: [
              'It cancels out your thesis.',
              'FBISE and BISE examiners deduct cohesion marks whenever a discursive essay mentions practical financial or installation drawbacks.',
              'Weighing a real practical objection (like upfront solar cost) proves independent critical thinking rather than rote repetition.',
            ],
            correctAnswer:
              'Weighing a real practical objection (like upfront solar cost) proves independent critical thinking rather than rote repetition.',
            explanation:
              'Counter-argument + rebuttal is the fastest separator for A1 (90%+).',
            errorGenomeId: 'EG-OB-05',
          },
          {
            id: 'ob5-l7-t3',
            stimulusLine:
              'Sentence: "We must discuss about how cities cope up with groundwater loss."',
            questionText: 'Which two L1 calques must be deleted immediately?',
            options: [
              'Delete "about" after "discuss" and delete "up" inside "cope up with".',
              'Delete the modal verb "must" and pluralize "drought" while leaving both prepositions intact.',
              'No fixes needed.',
            ],
            correctAnswer:
              'Delete "about" after "discuss" and delete "up" inside "cope up with".',
            explanation:
              'Clean collocations protect full language marks (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
          {
            id: 'ob5-l7-t4',
            stimulusLine:
              'Using real Pakistani civic examples in SLO essays.',
            questionText: 'Why do concrete examples (monsoon recharge wells, net-metered rooftop panels) beat vague global clichés?',
            options: [
              'Slogans are too short.',
              'Specific, verifiable local mechanisms demonstrate genuine SLO comprehension instead of guide-book cramming.',
              'Board SLO rubrics prohibit referencing regional city examples unless you quote textbook definitions word for word.',
            ],
            correctAnswer:
              'Specific, verifiable local mechanisms demonstrate genuine SLO comprehension instead of guide-book cramming.',
            explanation:
              'Real-world civic grounding earns top content credit.',
            errorGenomeId: 'EG-OB-06',
          },
        ],
      },
      paper2Studio: {
        mode: 'composition_and_essay',
        defaultTab: 'timed_studio',
        paperLabel: 'FBISE / BISE Section C · Discursive Analytical Essay (250–300w)',
        examConditionLabel: '25 Marks · Thesis + Civic Evidence + Rebuttal (250–300w)',
        compositionSpec: {
          primaryGenre: 'fbise_discursive_essay',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 250,
          maxWords: 300,
          taskInstruction:
            'Plan 4 analytical pillars and write a 250–300 word FBISE / BISE discursive essay examining why urban water conservation and rooftop solar transitions must go hand in hand across Pakistani cities. Zero memorized clichés or L1 calques.',
          titleOptions: [
            {
              id: 't-water-solar',
              genre: 'fbise_discursive_essay',
              label: 'FBISE SLO Essay Title 1 (Featured)',
              titleText:
                'Urban Water Conservation and Rooftop Solar: Practical Foundations for Resilient Pakistani Cities',
            },
            {
              id: 't-public-libraries',
              genre: 'fbise_discursive_essay',
              label: 'FBISE SLO Essay Title 2',
              titleText:
                'Why Neighbourhood Public Libraries Still Matter in a Smartphone Era',
            },
          ],
          plannerBoxes: [
            {
              id: 'e1',
              zoneLabel: 'Pillar 1 · Crisp Thesis Statement',
              guidance: 'Frame sinking aquifers + soaring grid costs in 1 clear arguable thesis.',
              placeholder: 'Sinking water tables & summer grid tariffs require paired local resilience...',
            },
            {
              id: 'e2',
              zoneLabel: 'Pillar 2 · Civic Evidence (Water & Solar)',
              guidance: 'Cite monsoon recharge wells, metered taps, and daytime rooftop solar.',
              placeholder: 'Gravel recharge wells cut monsoon flooding; rooftop panels curb noon blackouts...',
            },
            {
              id: 'e3',
              zoneLabel: 'Pillar 3 · Counter-Argument & Rebuttal',
              guidance: 'Address upfront installation costs fairly and propose shared/utility financing.',
              placeholder: 'Although panels cost more upfront, green utility instalments & shared block arrays...',
            },
            {
              id: 'e4',
              zoneLabel: 'Pillar 4 · Actionable Policy Conclusion',
              guidance: 'Close with concrete municipal building codes—zero empty slogans.',
              placeholder: 'Mandate rainwater wells & solar-ready roofs in new permits...',
            },
          ],
          formatChecklist: [
            'Stay tightly inside 250–300 words across 4 cohesive paragraphs',
            'Open with a direct thesis — zero "Since time immemorial" guide-book clichés',
            'Include at least 1 explicit counter-argument + practical rebuttal ("Although critics cite...")',
            'Zero L1 calques ("cope up with", "discuss about") and zero comma splices',
          ],
          modelBand5Title:
            'Urban Water Conservation and Rooftop Solar: Practical Foundations for Resilient Pakistani Cities',
          modelBand5Script:
            'Rapidly expanding Pakistani cities confront two interlocking pressures every summer: plummeting urban groundwater tables and unsustainable peak electricity tariffs. Treating clean energy and water security as separate national emergencies is shortsighted; pairing rooftop solar adoption with neighbourhood rainwater conservation offers the most practical path toward lasting civic resilience.\n\nConcrete local measures already demonstrate what decentralized engineering can achieve. Installing shaded rooftop solar arrays across schools, clinics, and apartment blocks generates peak power precisely during midday heatwaves, easing strain on imported fossil fuels and reducing afternoon load-shedding. Simultaneously, diverting July monsoon runoff from flat concrete roofs into simple gravel-lined recharge wells replenishes depleted aquifers beneath Lahore, Rawalpindi, and Karachi while preventing costly street flooding. Neither solution waits on billion-dollar megaprojects; both convert wasted urban surfaces into productive civic assets.\n\nAdmittedly, critics rightly note that high upfront inverter costs and uncoordinated net-metering rules currently place solar equipment beyond low-income tenants, while poorly maintained recharge pits can collect street silt if neglected. However, dismissing decentralization on financial grounds overlooks workable municipal models: on-bill utility financing allows households to repay equipment gradually through lower monthly charges, while shared apartment-block micro-grids and routine monsoon filter inspections protect poorer districts equitably.\n\nUltimately, durable urban progress requires embedding these habits into everyday municipal governance rather than relying on seasonal awareness slogans. By updating city building permits to require rainwater-capture pipes, solar-ready roof conduits, and transparent water metering on every new development, Pakistan’s cities can cut household bills, protect scarce aquifers, and confront hotter decades with genuine self-reliance.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l7',
          title: 'Upgrade a Guide-Book Crammed Essay Into an A1 SLO Discursive Essay',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A1)',
          minWords: 80,
          maxWords: 250,
          stimulusContext:
            'Cut the memorized cliché, remove "cope up with" & "discuss about" L1 calques, fix the comma splice, and include a clear cost counter-argument + rebuttal.',
          flawedBand3Script:
            'Climate heatwaves hit Pakistani cities like a bolt from the blue. Today we will discuss about why cities cannot cope up with water and electricity shortages, government should build solar panels everywhere. In conclusion water is very precious and everyone must save it nicely.',
          defects: [
            {
              id: 'd-cliche',
              genomeId: 'EG-OB-06',
              label: 'Memorized cliché ("bolt from the blue")',
              flawedSnippetPattern: 'bolt\\s+from\\s+the\\s+blue',
              fixHint: 'Replace with grounded urban evidence (falling groundwater tables and peak summer tariffs).',
            },
            {
              id: 'd-calques',
              genomeId: 'EG-OB-08',
              label: 'Board L1 calques ("discuss about", "cope up with")',
              flawedSnippetPattern: 'discuss\\s+about|cope\\s+up\\s+with',
              fixHint: 'Replace with "examine" and "withstand / manage".',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("shortages, government should")',
              flawedSnippetPattern: 'shortages,\\s+government\\s+should',
              fixHint: 'Separate with a semicolon or full stop and add a realistic cost rebuttal.',
            },
          ],
          upgradedBand5Reference:
            'Plummeting urban groundwater tables and steep summer electricity tariffs demand paired civic solutions across Pakistani cities. Installing rooftop solar arrays eases midday grid strain during intense heatwaves, while simple gravel recharge wells channel July monsoon runoff safely back into depleted aquifers rather than flooding residential lanes.\n\nAdmittedly, upfront panel prices remain steep for modest households; however, on-bill utility instalments and shared apartment micro-grids make decentralized power affordable without draining family budgets. Updating municipal building codes to require rainwater capture and solar-ready roofs turns fragile urban blocks into resilient, self-reliant communities.',
        },
        recommendedCalibrationIds: ['cal-dw-astar', 'cal-comp-astar', 'cal-dw-b'],
        spokenPitchQuestion:
          'State aloud in 25 seconds your thesis claim and the exact cost counter-argument you rebutted.',
      },
      timedScriptStudio: {
        taskKind: 'directed_writing',
        taskTitle: 'FBISE / BISE Discursive Essay (250–300w)',
        examConditionLabel: '25 Marks · Thesis + Civic Evidence + Rebuttal',
        targetMinWords: 120,
        targetMaxWords: 300,
        hardWordCeiling: null,
        stimulusTitle: 'Urban Water & Rooftop Solar Resilience',
        stimulusText:
          'Pair rooftop solar and monsoon recharge wells with an upfront-cost counter-argument and rebuttal.',
        taskInstruction:
          'Write a 250–300 word thesis-driven FBISE SLO analytical essay.',
        requiredContentAnchors: ['aquifer', 'solar', 'however'],
        modelResponseTitle: 'A1 FBISE SLO Essay Reference',
        modelResponseText:
          'Pairing rooftop solar arrays with rainwater recharge wells addresses both summer grid strain and falling aquifers. Although upfront panel costs challenge modest households, on-bill utility financing and updated municipal building codes make urban resilience genuinely achievable.',
        spokenDefenseQuestion:
          'Explain aloud why concrete local examples beat crammed quotations.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l7-r1',
            questionText:
              'What separates an A1 (90%+) FBISE SLO discursive essay from an average guide-book essay?',
            options: [
              'Opening with "Since time immemorial..." followed by five loosely linked memorized proverbs and repeated sweeping slogans across 500 words.',
              'Writing 650 words repeating the title.',
              'Starting with "Respected Examiner, I beg to state...".',
              'A crisp thesis, concrete local civic evidence, an honest counter-argument + rebuttal, and clean calque-free English inside 250–300 words.',
            ],
            correctAnswer:
              'A crisp thesis, concrete local civic evidence, an honest counter-argument + rebuttal, and clean calque-free English inside 250–300 words.',
            explanation:
              'Modern SLO rubrics reward analytical reasoning over rote memory.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l7-r2',
            questionText:
              'Which pair of calques frequently costs marks in Pakistani Board essays?',
            options: [
              '"discuss about" and "cope up with".',
              '"although", "however", and "consequently" in formal prose.',
              '"aquifer" and "municipal".',
              'Semicolons and colons.',
            ],
            correctAnswer: '"discuss about" and "cope up with".',
            explanation:
              'Purging L1 calques sharpens W3/W5 immediately (EG-OB-08).',
            errorGenomeId: 'EG-OB-08',
          },
        ],
      },
    },
  },

  /* ==========================================================================
   * OB5-L8: Composition Redline Surgery: Band 3 Cliché Script -> Band 5 A* Capstone
   * ======================================================================== */
  {
    slot: OB5_LESSON_SLOTS[7]!,
    content: {
      examinerBriefing: {
        principalExaminerTruth:
          'This OB5 Capstone trains you to spot and surgically repair every major Paper 2 Section B mark-killer at once: Descriptive-to-Narrative Plot Drift (EG-OB-04), Melodrama & Dream Clichés (EG-OB-06), Comma Splices (EG-OB-07), and Tense Sliding (EG-OB-10) — followed by Blind Calibration across anonymized 11/25, 16/25, and 23/25 benchmark scripts.',
        pakistaniMarkLossTrap:
          'Assuming a dramatic plot twist ("a robber appeared!" or "it was all a dream!") makes an essay impressive when Cambridge Principal Examiners actually mark those down as Band 2–3 clichés.',
        aStarShiftRule:
          'Audit every Section B draft through the 4-Gate Examiner Lens: (1) Pure Genre Fidelity, (2) Concrete Sensory Precision (zero clichés), (3) 100% Locked Anchor Tense, and (4) Purposeful Punctuation (zero comma splices).',
        urduSummary:
          'اس کیپسٹون میں Band 3 تحریر سے plot drift، فرسودہ جملے، غلط کوما اور ٹینس کی غلطیاں نکال کر اسے Band 5 بنائیں اور Blind Examiner Calibration میں ±2 نمبروں کی درستگی حاصل کریں۔',
        timeAllocationRows: [
          {
            section: 'Tab 2 · 5-Defect Composition Redline Surgery',
            marks: '25 Marks',
            timeBudget: '15 min',
            targetPace: 'Upgrade 13/25 -> 23/25 A*',
          },
          {
            section: 'Tab 3 · Blind Calibration (11m / 16m / 23m)',
            marks: '+-2 Tolerance',
            timeBudget: '12 min',
            targetPace: 'Verify score + examiner rationale',
          },
          {
            section: 'Tab 1 · Full Band 5 Composition Polish',
            marks: '25 Marks',
            timeBudget: '15 min',
            targetPace: 'Apply all 4 gates live',
          },
        ],
        microCheck: {
          questionText:
            'Why did the anonymized Narrative script in Blind Calibration ("bolt from the blue... I run toward... it was all a dream") land at 16/25 instead of 23/25?',
          options: [
            'Because Cambridge O-Level 1123 narratives require at least 800 continuous words across eight fully developed chapters.',
            'Stacked academy clichés, an unearned dream ending, and past-to-present tense sliding capped both Content and Style.',
            'Because it took place at a train station.',
          ],
          correctAnswer:
            'Stacked academy clichés, an unearned dream ending, and past-to-present tense sliding capped both Content and Style.',
          examinerExplanation:
            'Recognizing these exact band ceilings transforms your own self-editing.',
        },
      },
      markSchemeContrast: {
        framingNote:
          'Review the exact structural traits separating 11/25, 16/25, and 23/25 Composition scripts.',
        pairs: [
          {
            id: 'ob5-l8-c1',
            label: '11/25 Grade D Signature (Plot Drift)',
            weakBandLabel: '11/25 — Descriptive Turns Into Thief Chase',
            weakScript:
              'First I woke up early and went to the bazaar. Suddenly a thief grabbed a purse and police chased him until finally we went home.',
            targetBandLabel: 'Examiner Diagnosis',
            targetScript:
              'Severe EG-OB-04 genre failure + flat vocabulary + comma splices cap Content at 4/10 and Style at 7/15.',
            examinerAnnotation:
              'Never write sequential action plots on a Descriptive prompt.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l8-c2',
            label: '16/25 Grade B Signature (Clichés + Tense Slide)',
            weakBandLabel: '16/25 — Readable Premise, Cliché Sabotage',
            weakScript:
              'Like a bolt from the blue the whistle blew and I run to the gate before realizing it was all a dream.',
            targetBandLabel: 'Examiner Diagnosis',
            targetScript:
              'Clear storyline held down in Band 3 by stock clichés (EG-OB-06) and erratic narration tense sliding (EG-OB-10).',
            examinerAnnotation:
              'Repairing tense + clichés lifts a 16/25 script straight above 21/25.',
            errorGenomeId: 'EG-OB-06',
          },
          {
            id: 'ob5-l8-c3',
            label: '23/25 Grade A* Signature (Restrained Sensory Precision)',
            weakBandLabel: 'Band 5 Target Standard',
            weakScript:
              'Zero plot drift, zero clichés, spotless punctuation, layered senses.',
            targetBandLabel: '23/25 — 4-Zone Spatial Control + Semicolon Rhythm',
            targetScript:
              'Slate clouds sagged above the terracotta parapet; fat raindrops drummed brass trays, raising wet lime scent until a single struck match anchored the shadowed veranda in amber calm.',
            examinerAnnotation:
              '9/10 Content + 14/15 Style = authentic Band 5 A*.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      commandWordTriage: {
        sprintNote:
          'Confirm four Composition Capstone calibration instincts.',
        items: [
          {
            id: 'ob5-l8-t1',
            stimulusLine:
              'Anonymized Descriptive Script: 4 sensory zones, varied short & complex sentences, semicolons/em-dashes, zero plot drift, quiet light-shift ending.',
            questionText: 'Which mark band fits best?',
            options: [
              '11/25 (Grade D — Uncontrolled Tense)',
              '15/25 (Grade B)',
              '22–24/25 (Grade A* / Band 5)',
            ],
            correctAnswer: '22–24/25 (Grade A* / Band 5)',
            explanation:
              'Meets every top-band Cambridge descriptor.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l8-t2',
            stimulusLine:
              'Descriptive script starts "First we woke up at five... suddenly a robber ran... finally we returned home."',
            questionText: 'Which mark band fits best?',
            options: [
              '10–12/25 (Grade D — Plot Drift)',
              '23/25 (Grade A* — Band 5)',
              '20/25 (Grade A)',
            ],
            correctAnswer: '10–12/25 (Grade D — Plot Drift)',
            explanation:
              'Severe EG-OB-04 genre collapse.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l8-t3',
            stimulusLine:
              'During Redline Surgery, you cut all clichés and plot drift, leaving 75 words total.',
            questionText: 'Why will that still fail the Redline Mastery Gate?',
            options: [
              'Redline surgery strictly forbids adding fresh sensory detail and requires only deleting flawed phrases until every warning disappears.',
              'Excising defects must replace weak lines with rich sensory Band 5 prose keeping word count inside the target window.',
              '75 words is too long.',
            ],
            correctAnswer:
              'Excising defects must replace weak lines with rich sensory Band 5 prose keeping word count inside the target window.',
            explanation:
              'True editing elevates quality, not just deletion.',
            errorGenomeId: 'EG-OB-02',
          },
          {
            id: 'ob5-l8-t4',
            stimulusLine:
              'Final 4-minute Paper 2 Section B checklist.',
            questionText: 'Which four checks recover the most marks right before pens-down?',
            options: [
              'Adding "bolt from the blue" twice.',
              'Highlighting memorized idioms in bold capital letters and signing "The End" neatly below the final paragraph.',
              'Genre Lock -> Zero Clichés -> Locked Anchor Tense -> Zero Comma Splices.',
            ],
            correctAnswer:
              'Genre Lock -> Zero Clichés -> Locked Anchor Tense -> Zero Comma Splices.',
            explanation:
              'Those four sweeps guard all four high-loss composition Error-Genomes.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
      paper2Studio: {
        mode: 'redline_and_calibration',
        defaultTab: 'redline_surgery',
        paperLabel: 'Paper 2 Section B · OB5 Composition Redline & Calibration Capstone',
        examConditionLabel: 'Band 3 (13/25) -> Band 5 (23/25 A*) + +-2 Mark Calibration',
        compositionSpec: {
          primaryGenre: 'descriptive',
          maxContentMarks: 10,
          maxStyleMarks: 15,
          minWords: 350,
          maxWords: 450,
          taskInstruction:
            'Draft a polished 350–450 word Band 5 description of an old hillside bookshop during an autumn downpour—applying zero plot drift, zero clichés, locked tense, and intentional punctuation variety.',
          titleOptions: [
            {
              id: 't-bookshop',
              genre: 'descriptive',
              label: 'Capstone Descriptive Title',
              titleText:
                'Describe a narrow, crowded secondhand bookshop while an autumn rainstorm sweeps past the window.',
            },
            {
              id: 't-station-capstone',
              genre: 'narrative',
              label: 'Capstone Narrative Title',
              titleText:
                'Write a story about returning a forgotten object before it is too late.',
            },
          ],
          plannerBoxes: [
            {
              id: 'c1',
              zoneLabel: 'Zone 1 · Storm-Streaked Shop Window',
              guidance: 'Contrast wet street glare outside against hushed timber warmth inside.',
              placeholder: 'Rain beading foggy glass, streetlamp halos, chiming brass bell...',
            },
            {
              id: 'c2',
              zoneLabel: 'Zone 2 · Towering Shelves & Paper Scent',
              guidance: 'Layer tactile cloth bindings, vanilla dust, and floorboard creaks.',
              placeholder: 'Leaning cloth-bound stacks, dry cedar scent, narrow sunlit aisles...',
            },
            {
              id: 'c3',
              zoneLabel: 'Zone 3 · Bookseller’s Desk Close-Up',
              guidance: 'Focus on brass spectacles, fountain ink, and quiet repair work.',
              placeholder: 'Linen tape mending torn spines, green desk lamp, cooling tea...',
            },
            {
              id: 'c4',
              zoneLabel: 'Zone 4 · Rain Clearing Into Quiet Dusk',
              guidance: 'Close cleanly with shifting gutter sound and amber window reflection.',
              placeholder: 'Dripping awning eaves, pale sunset gleam across damp pavement...',
            },
          ],
          formatChecklist: [
            '4 spatial sensory zones with zero plot drift or clichés',
            'Deliberate punctuation variety (semicolons, colons, em-dashes) + zero comma splices',
            'Locked anchor tense throughout (EG-OB-10)',
            '350–450 words with quiet atmospheric resolution',
          ],
          modelBand5Title:
            'Describe a narrow, crowded secondhand bookshop while an autumn rainstorm sweeps past the window.',
          modelBand5Script:
            'Outside the bowed display window, October rain slanted briskly down the hillside lane, turning passing umbrellas into glossy dark beetles bobbing beneath amber streetlamps. Yet the instant the brass door-bell chimed and fell still, the storm dimmed into a soft, distant murmur against misted glass. Inside the secondhand bookshop, warmth gathered like an old woollen coat—thick with three unmistakable scents: dry cedar shelving, faint vanilla from ageing paper, and roasted cloves steeping beside a battered copper kettle.\n\nNarrow aisles twisted between floor-to-ceiling timber bookcases that leaned slightly inward under decades of cloth-bound weight. Hardcovers in faded burgundy, moss green, and frayed navy stood shoulder to shoulder with stacked paperbacks wedged sideways wherever an inch of space remained. Moving slowly between the bays required turning sideways; floorboards answered every step with low, familiar creaks while pale rainwater dripped steadily from a single tin bucket tucked beneath the front skylight.\n\nNear the back counter, a green-shaded desk lamp threw a focused pool of light across the proprietor’s tidy workspace. Beside a jar of bone folders and linen mending tape lay an atlas opened to yellowing coastal maps, its torn seam pressed flat under two smooth river stones. The elderly bookseller leaned gently forward, adjusting wire spectacles along his nose as he pencilled neat prices inside flyleaves—unhurried, absorbed, utterly untroubled by the frantic traffic splashing along the wet curb ten paces away.\n\nSlowly, the heavy drumming across the tin awning thinned into an irregular scatter of silver drops. A pale gold seam broke along the western cloud edge, sending wet reflections shimmering across the rain-slick cobblestones outside while the glass pane gradually cleared of fog. Inside the narrow aisles, dust motes floated calmly through the lamp’s steady amber glow; no customer hurried toward the exit, reluctant to trade this quiet paper sanctuary for the damp chill of the evening street.',
        },
        redlineChallenge: {
          id: 'redline-ob5-l8',
          title: 'Capstone Redline: Upgrade a 13/25 Band 3 Composition to 23/25 A*',
          category: 'composition',
          startingBandLabel: 'Band 3 (13/25)',
          targetBandLabel: 'Band 5 (23/25 A*)',
          minWords: 80,
          maxWords: 260,
          stimulusContext:
            'Excise all 5 embedded composition defects: plot-drift diary opener, "dark and stormy night" & "bolt from the blue" clichés, comma splice, tense slide ("watches / checks"), and the "all a dream" ending.',
          flawedBand3Script:
            'First I woke up early on a dark and stormy night and drove to an old bookshop. Thunder struck like a bolt from the blue, the glass window rattled loudly. Inside, the old bookseller watches the rain and checks his ledger while sudden thieves ran outside. Finally my alarm rang and I woke up realizing it was all a dream.',
          defects: [
            {
              id: 'd-plot-open',
              genomeId: 'EG-OB-04',
              label: 'Diary plot opener ("First I woke up early... drove")',
              flawedSnippetPattern: 'first\\s+i\\s+woke\\s+up',
              fixHint: 'Drop straight into rain slanting against the bowed shop window.',
            },
            {
              id: 'd-cliches',
              genomeId: 'EG-OB-06',
              label: 'Stacked clichés ("dark and stormy night", "bolt from the blue")',
              flawedSnippetPattern: 'dark\\s+and\\s+stormy\\s+night|bolt\\s+from\\s+the\\s+blue',
              fixHint: 'Replace with fresh concrete scents (cedar shelves, ageing paper, cloves).',
            },
            {
              id: 'd-splice',
              genomeId: 'EG-OB-07',
              label: 'Comma splice ("blue, the glass window rattled")',
              flawedSnippetPattern: 'blue,\\s+the\\s+glass\\s+window',
              fixHint: 'Use a semicolon, colon, or clean full stop.',
            },
            {
              id: 'd-tense-drift',
              genomeId: 'EG-OB-10',
              label: 'Tense sliding ("watches... checks") + thief plot drift',
              flawedSnippetPattern: '\\bwatches\\b|\\bchecks\\b|thieves\\s+ran',
              fixHint: 'Lock past tense ("leaned", "pencilled") and keep focus purely atmospheric.',
            },
            {
              id: 'd-dream',
              genomeId: 'EG-OB-06',
              label: 'Unearned dream ending ("alarm rang... all a dream")',
              flawedSnippetPattern: 'alarm\\s+rang|all\\s+a\\s+dream',
              fixHint: 'Close with rain thinning into pale evening light across damp cobblestones.',
            },
          ],
          upgradedBand5Reference:
            'Outside the bowed display window, October rain slanted across dark cobblestones, turning passing umbrellas into gleaming shells beneath amber streetlamps. Inside the narrow secondhand bookshop, the storm softened to a distant hush; three unmistakable scents anchored the warm aisles: dry cedar shelves, ageing vanilla paper, and cloves steeping beside a copper kettle.\n\nBeneath a green-shaded desk lamp, the elderly bookseller leaned over a yellowing coastal atlas—pressing a mended seam flat under two smooth river stones—while floorboards creaked gently along leaning cloth-bound stacks. Gradually, the heavy drumming on the tin awning thinned to slow silver drops as pale evening light broke across the rain-washed lane.',
        },
        recommendedCalibrationIds: ['cal-comp-d', 'cal-comp-b', 'cal-comp-astar'],
        spokenPitchQuestion:
          'In 25 seconds, explain aloud which defect caused the biggest mark jump when you upgraded the 13/25 script to 23/25.',
      },
      timedScriptStudio: {
        taskKind: 'descriptive_composition',
        taskTitle: 'OB5 Composition Capstone',
        examConditionLabel: '25 Marks · Redline & Calibration Capstone',
        targetMinWords: 125,
        targetMaxWords: 450,
        hardWordCeiling: null,
        stimulusTitle: 'Autumn Rainstorm Secondhand Bookshop',
        stimulusText:
          'Hold pure atmospheric focus across 4 sensory zones with spotless punctuation and zero clichés.',
        taskInstruction:
          'Write a Band 5 description of an old secondhand bookshop during an autumn downpour.',
        requiredContentAnchors: ['cedar', 'amber', 'cobblestone'],
        modelResponseTitle: 'Band 5 Capstone Reference',
        modelResponseText:
          'Rain slanted across dark cobblestones outside the misted bookshop window; inside, dry cedar shelves and ageing paper warmed the narrow aisles as an elderly bookseller mended torn spines beneath an amber desk lamp.',
        spokenDefenseQuestion:
          'Explain aloud how you calibrated your score within +-2 marks on the 3 blind scripts.',
        supportsSpokenDefense: true,
      },
      genomeRecall: {
        targetSeconds: 90,
        items: [
          {
            id: 'ob5-l8-r1',
            questionText:
              'Why does an atmospheric 4-zone description with zero action plot beat a robbery chase on a Descriptive title?',
            options: [
              'Examiners dislike reading verbs.',
              'Plot chases are only for summaries.',
              'Cambridge rewards sustained genre fidelity, sensory precision, and controlled pacing; action plots trigger Band-capping Plot Drift (EG-OB-04).',
              'Action vocabulary involving pickpockets or street chases is strictly disallowed across all Cambridge 1123 Paper 2 genres.',
            ],
            correctAnswer:
              'Cambridge rewards sustained genre fidelity, sensory precision, and controlled pacing; action plots trigger Band-capping Plot Drift (EG-OB-04).',
            explanation:
              'Genre fidelity unlocks Band 5 W1/W2.',
            errorGenomeId: 'EG-OB-04',
          },
          {
            id: 'ob5-l8-r2',
            questionText:
              'What happens when you eliminate all embedded clichés, tense slides, and comma splices in Redline Surgery?',
            options: [
              'Stripping away memorized idioms typically lowers a Band 3 script by five marks for sounding overly plain.',
              'Only spelling changes.',
              'Word count disappears.',
              'A flat Band 3 (13/25) draft immediately rises into Band 5 (22–24/25 A*) territory.',
            ],
            correctAnswer:
              'A flat Band 3 (13/25) draft immediately rises into Band 5 (22–24/25 A*) territory.',
            explanation:
              'Surgical self-editing is the #1 skill separating Grade B from Grade A*.',
            errorGenomeId: 'EG-OB-07',
          },
        ],
      },
    },
  },
];
