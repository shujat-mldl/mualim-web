import type {
  OetColloquialIdiomDrillCard,
  OetColloquialPatientIdiom,
  OetCommonwealthRegion,
  OetIdiomSystemCategory,
} from '../../types/oet.ts';

/**
 * Pure, client-safe, zero-DB 80-Idiom Bidirectional Commonwealth Patient Ear
 * & Lay Register Decoder (Wave OET-D1).
 *
 * Covers 10 high-yield patient idioms across each of the 8 clinical body-system
 * categories (= 80 distinct idioms total), spanning UK British, Australian/NZ,
 * Irish, and North American/International consultations for Listening Part A
 * and Speaking Role-Play register mastery.
 */

export const OET_IDIOM_SYSTEM_LABELS: Readonly<
  Record<OetIdiomSystemCategory, string>
> = {
  cardiorespiratory: 'Cardiorespiratory',
  gastrointestinal: 'Gastrointestinal',
  neurological_sensory: 'Neurological & Sensory',
  urogenital_renal: 'Urogenital & Renal',
  musculoskeletal_pain: 'Musculoskeletal & Pain',
  dermatological_allergy: 'Dermatological & Allergy',
  endocrine_systemic: 'Endocrine & Systemic',
  mental_sleep_fatigue: 'Mental Health, Sleep & Fatigue',
};

export const OET_COMMONWEALTH_REGION_LABELS: Readonly<
  Record<OetCommonwealthRegion, string>
> = {
  uk_british: 'UK / British',
  australian_nz: 'Australian / NZ',
  irish: 'Irish',
  north_american_intl: 'North American / Intl',
};

export const OET_COLLOQUIAL_PATIENT_IDIOMS: readonly OetColloquialPatientIdiom[] =
  [
    /* ----------------------------------------------------------------------
     * 1. CARDIORESPIRATORY (10 idioms: id-cr-01 .. id-cr-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-cr-01',
      patientColloquialPhrase: 'winded on a single flight of stairs',
      examplePatientSentence:
        'I used to hike every weekend, yet lately I get completely winded on a single flight of stairs.',
      regionTag: 'uk_british',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Exertional dyspnoea',
      listeningPartAGapTarget: 'flight of stairs',
      clinicianEmpatheticMirrorLine:
        'Getting short of breath after just one flight of stairs must feel quite limiting for someone so active.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Gastric bloating or trapped abdominal wind',
    },
    {
      id: 'id-cr-02',
      patientColloquialPhrase: 'chest feels tight like a band',
      examplePatientSentence:
        'Whenever I walk briskly into a cold wind, my chest feels tight like a band squeezing right across the front.',
      regionTag: 'uk_british',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Constricting exertional angina pectoris',
      listeningPartAGapTarget: 'tight like a band',
      clinicianEmpatheticMirrorLine:
        'That squeezing band-like tightness across your chest in cold air is definitely something we should assess carefully today.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Superficial skin bruising from tight clothing',
    },
    {
      id: 'id-cr-03',
      patientColloquialPhrase: 'heart skipping a beat / fluttering',
      examplePatientSentence:
        'Sitting quietly after dinner, I suddenly feel my heart fluttering like a trapped bird and skipping a beat.',
      regionTag: 'australian_nz',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Intermittent paroxysmal palpitations / ectopics',
      listeningPartAGapTarget: 'skipping a beat',
      clinicianEmpatheticMirrorLine:
        'Feeling your heart flutter or skip like that at rest can be really unsettling — how long does each spell usually last?',
      speakerGender: 'female',
      distractorClinicalMisread: 'Complete cardiac arrest requiring defibrillation',
    },
    {
      id: 'id-cr-04',
      patientColloquialPhrase: 'bringing up rusty phlegm',
      examplePatientSentence:
        'Since Tuesday my chesty cough has worsened and I have been bringing up thick rusty phlegm every morning.',
      regionTag: 'uk_british',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Productive cough with blood-tinged / pneumococcal sputum',
      listeningPartAGapTarget: 'rusty phlegm',
      clinicianEmpatheticMirrorLine:
        'Coughing up brownish or rusty-coloured phlegm tells us there may be a deeper chest infection that needs targeted treatment.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Harmless post-nasal clear mucus',
    },
    {
      id: 'id-cr-05',
      patientColloquialPhrase: 'ankles puffed up like balloons',
      examplePatientSentence:
        'By six in the evening my ankles are puffed up like balloons and leave deep sock marks when I sit down.',
      regionTag: 'australian_nz',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Bilateral peripheral pitting oedema',
      listeningPartAGapTarget: 'ankles puffed up',
      clinicianEmpatheticMirrorLine:
        'Noticing your ankles swelling up by evening and holding sock dents helps us see that extra fluid is pooling there.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Acute bilateral ankle sprain from jogging',
    },
    {
      id: 'id-cr-06',
      patientColloquialPhrase: 'feeling completely bunged up',
      examplePatientSentence:
        'I have had a lingering head cold for ten days and still wake up feeling completely bunged up in my nose and sinuses.',
      regionTag: 'uk_british',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Persistent nasal and sinus congestion',
      listeningPartAGapTarget: 'bunged up',
      clinicianEmpatheticMirrorLine:
        'Having your nose and sinuses constantly blocked like that makes sleeping and breathing comfortably exhausting.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Acute lower-bowel constipation (note nasal context vs. GI context)',
    },
    {
      id: 'id-cr-07',
      patientColloquialPhrase: 'gasping for air when lying flat',
      examplePatientSentence:
        'Last week I had to stack three cushions behind my back because I end up gasping for air when lying flat.',
      regionTag: 'north_american_intl',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Orthopnoea (three-pillow requirement)',
      listeningPartAGapTarget: 'lying flat',
      clinicianEmpatheticMirrorLine:
        'Needing to prop yourself upright on extra pillows just to catch your breath at night is an important sign we should check closely.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple pillow discomfort from neck arthritis',
    },
    {
      id: 'id-cr-08',
      patientColloquialPhrase: 'barking tickly cough that keeps me up',
      examplePatientSentence:
        'Ever since starting that blood pressure pill, I have had a dry barking tickly cough that keeps me up half the night.',
      regionTag: 'irish',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'ACE-inhibitor-induced dry non-productive cough',
      listeningPartAGapTarget: 'tickly cough',
      clinicianEmpatheticMirrorLine:
        'A persistent dry tickly cough starting after a new blood-pressure tablet is a recognised side effect we can easily switch away from.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Childhood viral croup stridor',
    },
    {
      id: 'id-cr-09',
      patientColloquialPhrase: 'whistling chest at night',
      examplePatientSentence:
        'My partner says she can hear a whistling chest at night whenever pollen counts rise in spring.',
      regionTag: 'australian_nz',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Nocturnal expiratory wheeze / bronchospasm',
      listeningPartAGapTarget: 'whistling chest',
      clinicianEmpatheticMirrorLine:
        'That high-pitched whistling sound at night happens when your breathing tubes narrow slightly, and a daily preventer can calm it right down.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Harmless nasal snoring',
    },
    {
      id: 'id-cr-10',
      patientColloquialPhrase: 'sharp catch in my ribs when breathing in',
      examplePatientSentence:
        'After my long-haul flight home, I developed a sharp catch in my ribs every time I try to take a deep breath in.',
      regionTag: 'irish',
      systemCategory: 'cardiorespiratory',
      clinicalDocumentationTerm: 'Pleuritic chest pain (PE red flag post-flight)',
      listeningPartAGapTarget: 'sharp catch',
      clinicianEmpatheticMirrorLine:
        'Because that sharp catching pain worsens on a deep breath right after a long flight, it would be safest to rule out a small lung clot today.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Benign hiccups',
    },

    /* ----------------------------------------------------------------------
     * 2. GASTROINTESTINAL (10 idioms: id-gi-01 .. id-gi-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-gi-01',
      patientColloquialPhrase: 'dodgy tummy / tummy doing somersaults',
      examplePatientSentence:
        'Ever since that takeaway curry on Sunday, I have had a dodgy tummy with cramps and my stomach doing somersaults.',
      regionTag: 'uk_british',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Acute gastroenteritis with nausea and abdominal cramping',
      listeningPartAGapTarget: 'dodgy tummy',
      clinicianEmpatheticMirrorLine:
        'An unsettled churning stomach with cramps after eating out can really knock you sideways — have you managed to keep small sips of water down?',
      speakerGender: 'female',
      distractorClinicalMisread: 'Abdominal aortic aneurysm pulsation',
    },
    {
      id: 'id-gi-02',
      patientColloquialPhrase: 'crook in the guts',
      examplePatientSentence:
        'Mate, I have felt crook in the guts since Wednesday morning and cannot face anything heavier than dry toast.',
      regionTag: 'australian_nz',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Gastrointestinal malaise, nausea, and anorexia',
      listeningPartAGapTarget: 'crook in the guts',
      clinicianEmpatheticMirrorLine:
        'Feeling sick in your stomach and off your food for several days is miserable — let us check you for any fever or tenderness today.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Curved spinal scoliosis deformity',
    },
    {
      id: 'id-gi-03',
      patientColloquialPhrase: 'throwing up bile',
      examplePatientSentence:
        'By midnight nothing was left in my stomach and I kept retching and throwing up bitter yellow-green bile.',
      regionTag: 'north_american_intl',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Bilious vomiting (obstructive/severe emesis red flag)',
      listeningPartAGapTarget: 'throwing up bile',
      clinicianEmpatheticMirrorLine:
        'Vomiting bitter greenish-yellow fluid repeatedly is exhausting and a sign we must check your hydration and tummy urgently.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Mild acid burping after spicy meals',
    },
    {
      id: 'id-gi-04',
      patientColloquialPhrase: 'black tarry motions',
      examplePatientSentence:
        'I noticed my bowel movements turned sticky black tarry motions over the last two days after taking ibuprofen for my back.',
      regionTag: 'uk_british',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Melaena (upper gastrointestinal haemorrhage)',
      listeningPartAGapTarget: 'black tarry motions',
      clinicianEmpatheticMirrorLine:
        'Passing very dark, sticky, tar-like stools while taking ibuprofen can signal stomach bleeding, so coming in straight away was the right step.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Routine constipation from low fibre',
    },
    {
      id: 'id-gi-05',
      patientColloquialPhrase: 'heartburn creeping up my throat',
      examplePatientSentence:
        'Whenever I bend over to tie my boots or lie down after supper, I get sour heartburn creeping right up my throat.',
      regionTag: 'uk_british',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Gastro-oesophageal reflux with acid regurgitation',
      listeningPartAGapTarget: 'creeping up',
      clinicianEmpatheticMirrorLine:
        'Stomach acid washing back up into your food pipe when bending or lying down is classic reflux, and simple meal-timing tweaks can help.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Acute myocardial infarction',
    },
    {
      id: 'id-gi-06',
      patientColloquialPhrase: 'stopped up / haven’t been in five days',
      examplePatientSentence:
        'Since my knee operation and those codeine pills, I feel completely stopped up and haven’t been to the toilet in five days.',
      regionTag: 'north_american_intl',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Opioid-induced constipation',
      listeningPartAGapTarget: 'five days',
      clinicianEmpatheticMirrorLine:
        'Strong painkillers like codeine very commonly slow the bowel right down, so pairing them with a gentle stool softener will bring relief.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Urinary retention exclusively',
    },
    {
      id: 'id-gi-07',
      patientColloquialPhrase: 'running to the loo straight after meals',
      examplePatientSentence:
        'For the last two months I have been running to the loo with watery motions straight after almost every meal.',
      regionTag: 'uk_british',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Chronic post-prandial diarrhoea / urgency',
      listeningPartAGapTarget: 'straight after meals',
      clinicianEmpatheticMirrorLine:
        'Having to rush to the toilet right after eating for two months must make leaving the house stressful — let us run stool and coeliac checks.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Normal increased daily exercise',
    },
    {
      id: 'id-gi-08',
      patientColloquialPhrase: 'food sticking halfway down my chest',
      examplePatientSentence:
        'Dry bread and chicken keep feeling like food sticking halfway down my chest unless I wash every bite down with water.',
      regionTag: 'irish',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Progressive solid-food dysphagia (upper GI red flag)',
      listeningPartAGapTarget: 'sticking halfway down',
      clinicianEmpatheticMirrorLine:
        'Feeling solid food catch halfway down your food pipe is an important symptom that merits an urgent camera test to inspect the lining.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple poor chewing habit',
    },
    {
      id: 'id-gi-09',
      patientColloquialPhrase: 'gnawing ache in the pit of my stomach',
      examplePatientSentence:
        'Between meals I get a dull gnawing ache right in the pit of my stomach that strangely eases for an hour after a glass of milk.',
      regionTag: 'australian_nz',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Epigastric ulcer-pattern dyspepsia',
      listeningPartAGapTarget: 'pit of my stomach',
      clinicianEmpatheticMirrorLine:
        'A gnawing upper-tummy ache that eases briefly with milk often points to stomach-lining irritation or an ulcer, which we can test cleanly.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Lower pelvic appendicitis pain',
    },
    {
      id: 'id-gi-10',
      patientColloquialPhrase: 'belly blown up like a drum',
      examplePatientSentence:
        'Even after a light soup, my belly feels blown up like a drum by afternoon and my waistband feels unbearably tight.',
      regionTag: 'irish',
      systemCategory: 'gastrointestinal',
      clinicalDocumentationTerm: 'Marked abdominal distension / bloating',
      listeningPartAGapTarget: 'blown up',
      clinicianEmpatheticMirrorLine:
        'Persistent tight bloating even after light meals is uncomfortable and definitely worth examining carefully today.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Normal weight gain over winter',
    },

    /* ----------------------------------------------------------------------
     * 3. NEUROLOGICAL & SENSORY (10 idioms: id-ns-01 .. id-ns-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-ns-01',
      patientColloquialPhrase: 'pins and needles',
      examplePatientSentence:
        'I keep waking up at three in the morning with pins and needles tingling across my right thumb and index finger.',
      regionTag: 'uk_british',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Paraesthesia (median-nerve distribution)',
      listeningPartAGapTarget: 'pins and needles',
      clinicianEmpatheticMirrorLine:
        'Waking up with tingling pins and needles in those specific fingers often happens when the wrist nerve gets gently pinched overnight.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Self-inflicted puncture wounds from sewing needles',
    },
    {
      id: 'id-ns-02',
      patientColloquialPhrase: 'a funny turn when standing',
      examplePatientSentence:
        'Yesterday morning I had a funny turn when standing up from the armchair — everything greyed out for five seconds and I had to grab the wall.',
      regionTag: 'uk_british',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Orthostatic presyncope / postural light-headedness',
      listeningPartAGapTarget: 'funny turn',
      clinicianEmpatheticMirrorLine:
        'Feeling light-headed and having your vision grey out briefly on standing is unsettling — let us check your sitting and standing blood pressure.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Confirmed generalised tonic-clonic epileptic seizure',
    },
    {
      id: 'id-ns-03',
      patientColloquialPhrase: 'room spinning round',
      examplePatientSentence:
        'Every time I roll over onto my left side in bed, the whole room starts spinning round like a carousel for twenty seconds.',
      regionTag: 'uk_british',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Rotational positional vertigo (BPPV)',
      listeningPartAGapTarget: 'room spinning round',
      clinicianEmpatheticMirrorLine:
        'Brief intense spinning triggered by rolling over in bed feels frightening, though it commonly comes from tiny displaced inner-ear crystals.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Alcohol intoxication or panic attack',
    },
    {
      id: 'id-ns-04',
      patientColloquialPhrase: 'seeing zig-zag flashes',
      examplePatientSentence:
        'Half an hour before my headache hits, I start seeing shimmering zig-zag flashes drifting across the corner of my vision.',
      regionTag: 'australian_nz',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Visual migraine aura (scintillating scotoma)',
      listeningPartAGapTarget: 'zig-zag flashes',
      clinicianEmpatheticMirrorLine:
        'Seeing shimmering zig-zag lines right before a headache is a classic visual warning aura that helps confirm migraine.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Primary psychiatric visual hallucination',
    },
    {
      id: 'id-ns-05',
      patientColloquialPhrase: 'splitting thumping headache',
      examplePatientSentence:
        'By mid-afternoon it builds into a splitting thumping headache behind one eye and I cannot bear bright office lights.',
      regionTag: 'irish',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Severe unilateral throbbing cephalalgia with photophobia',
      listeningPartAGapTarget: 'splitting thumping headache',
      clinicianEmpatheticMirrorLine:
        'A severe throbbing headache that forces you away from bright lights really disrupts work — let us explore both fast relief and prevention.',
      speakerGender: 'male',
      distractorClinicalMisread: 'External skull laceration',
    },
    {
      id: 'id-ns-06',
      patientColloquialPhrase: 'fuzzy-headed / brain fog',
      examplePatientSentence:
        'Since increasing that allergy tablet, I have walked around feeling fuzzy-headed with thick brain fog all morning.',
      regionTag: 'north_american_intl',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Cognitive clouding / anticholinergic sedation',
      listeningPartAGapTarget: 'brain fog',
      clinicianEmpatheticMirrorLine:
        'Feeling cloudy and slow to think after a tablet change is a very real side effect — switching to a non-drowsy option should clear it.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Irreversible advanced dementia',
    },
    {
      id: 'id-ns-07',
      patientColloquialPhrase: 'words coming out jumbled',
      examplePatientSentence:
        'At breakfast my husband knew exactly what he wanted to ask for, yet his words came out jumbled for ten minutes before clearing.',
      regionTag: 'australian_nz',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Transient expressive dysphasia (TIA red flag)',
      listeningPartAGapTarget: 'words coming out jumbled',
      clinicianEmpatheticMirrorLine:
        'Even though his speech cleared after ten minutes, sudden jumbled words are a vital mini-stroke warning sign we treat urgently today.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Simple morning sleepiness',
    },
    {
      id: 'id-ns-08',
      patientColloquialPhrase: 'ringing / buzzing in my ears',
      examplePatientSentence:
        'Ever since that loud concert and a week on high-dose aspirin, I have had constant high-pitched buzzing in my ears.',
      regionTag: 'north_american_intl',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Bilateral tinnitus (potential salicylate ototoxicity)',
      listeningPartAGapTarget: 'buzzing in my ears',
      clinicianEmpatheticMirrorLine:
        'Constant ringing or buzzing in the ears is frustrating — let us review both your hearing and your aspirin dose together.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Auditory command hallucinations',
    },
    {
      id: 'id-ns-09',
      patientColloquialPhrase: 'curtain coming down over one eye',
      examplePatientSentence:
        'While driving yesterday, it felt like a dark grey curtain coming down over my left eye for three minutes before lifting completely.',
      regionTag: 'uk_british',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Amaurosis fugax (transient monocular blindness — urgent TIA)',
      listeningPartAGapTarget: 'curtain coming down',
      clinicianEmpatheticMirrorLine:
        'Brief painless darkening over one eye like a curtain dropping signals a temporary blood-flow dip that requires urgent same-day stroke clinic review.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple refractive error needing new spectacles',
    },
    {
      id: 'id-ns-10',
      patientColloquialPhrase: 'legs feeling like jelly',
      examplePatientSentence:
        'Over the past fortnight both legs started feeling like jelly when climbing off the bus, and my feet feel slightly numb.',
      regionTag: 'irish',
      systemCategory: 'neurological_sensory',
      clinicalDocumentationTerm: 'Progressive bilateral lower-limb weakness / neuropathy',
      listeningPartAGapTarget: 'feeling like jelly',
      clinicianEmpatheticMirrorLine:
        'Feeling sudden weakness and numbness in both legs is something we must examine carefully today, including testing your reflexes and nerve strength.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Routine post-gym muscle soreness',
    },

    /* ----------------------------------------------------------------------
     * 4. UROGENITAL & RENAL (10 idioms: id-ur-01 .. id-ur-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-ur-01',
      patientColloquialPhrase: 'waterworks playing up / stinging',
      examplePatientSentence:
        'Doctor, my waterworks have been playing up since Friday — it feels like stinging razor blades every time I pass water.',
      regionTag: 'uk_british',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Dysuria (acute lower urinary tract infection)',
      listeningPartAGapTarget: 'waterworks',
      clinicianEmpatheticMirrorLine:
        'Painful stinging every time you pass urine is really uncomfortable — let us test a fresh urine sample straight away.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Home plumbing leak or excessive tearfulness',
    },
    {
      id: 'id-ur-02',
      patientColloquialPhrase: 'up four times a night to spend a penny',
      examplePatientSentence:
        'Lately I am up four times a night to spend a penny, and it takes ages before the flow actually gets going.',
      regionTag: 'uk_british',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Nocturia with urinary hesitancy (LUTS / BPH)',
      listeningPartAGapTarget: 'four times a night',
      clinicianEmpatheticMirrorLine:
        'Waking four times overnight and waiting for your urine stream to start really fragments sleep — we can check your prostate and bladder health gently.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Night-time financial anxiety',
    },
    {
      id: 'id-ur-03',
      patientColloquialPhrase: 'leaking a drop when I laugh or cough',
      examplePatientSentence:
        'Since having my second baby, I keep leaking a drop whenever I laugh, sneeze, or run after the pram.',
      regionTag: 'australian_nz',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Stress urinary incontinence',
      listeningPartAGapTarget: 'laugh or cough',
      clinicianEmpatheticMirrorLine:
        'Thank you for mentioning that — small leaks on coughing or laughing are very common after childbirth and respond really well to guided pelvic-floor physiotherapy.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Complete bladder paralysis',
    },
    {
      id: 'id-ur-04',
      patientColloquialPhrase: 'caught short before reaching the bathroom',
      examplePatientSentence:
        'When the urge strikes I get barely thirty seconds’ warning and occasionally get caught short right outside the bathroom door.',
      regionTag: 'uk_british',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Urge urinary incontinence / overactive bladder',
      listeningPartAGapTarget: 'caught short',
      clinicianEmpatheticMirrorLine:
        'Sudden urgent bladder signals with barely enough time to reach the toilet can make outings stressful — bladder retraining and gentle medicines can really help.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Shortness of breath walking to the toilet',
    },
    {
      id: 'id-ur-05',
      patientColloquialPhrase: 'passing rose-pink water',
      examplePatientSentence:
        'I have no stinging at all, yet twice this week I looked down and saw painless rose-pink water in the bowl.',
      regionTag: 'irish',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Painless visible haematuria (urgent urology red flag)',
      listeningPartAGapTarget: 'rose-pink water',
      clinicianEmpatheticMirrorLine:
        'Painless pink or blood-tinged urine always deserves an urgent kidney and bladder check to be completely safe.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Harmless beetroot pigment without further investigation',
    },
    {
      id: 'id-ur-06',
      patientColloquialPhrase: 'tea-coloured urine',
      examplePatientSentence:
        'My eyes looked slightly yellow in the mirror and I noticed dark tea-coloured urine even though I drank plenty of water.',
      regionTag: 'north_american_intl',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Bilirubinuria (obstructive jaundice / dark urine)',
      listeningPartAGapTarget: 'tea-coloured urine',
      clinicianEmpatheticMirrorLine:
        'Dark tea-coloured urine alongside yellowing eyes suggests bile pigment building up, so we should run liver blood tests and a scan promptly.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Excessive consumption of black tea',
    },
    {
      id: 'id-ur-07',
      patientColloquialPhrase: 'frothy bubbly pee',
      examplePatientSentence:
        'Over the past month I have spotted thick frothy bubbly pee in the toilet that does not clear even after flushing once.',
      regionTag: 'australian_nz',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Heavy proteinuria / nephrotic indicator',
      listeningPartAGapTarget: 'frothy bubbly pee',
      clinicianEmpatheticMirrorLine:
        'Persistent foam in the urine can sometimes signal protein leaking through the kidney filters, so a quick urine protein ratio check is a smart next step.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Normal forceful urinary stream',
    },
    {
      id: 'id-ur-08',
      patientColloquialPhrase: 'loin-to-groin waves of agony',
      examplePatientSentence:
        'At two a.m. I woke writhing with loin-to-groin waves of agony on my right flank that would not let me lie still.',
      regionTag: 'uk_british',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Acute renal colic (ureteric calculus)',
      listeningPartAGapTarget: 'loin-to-groin',
      clinicianEmpatheticMirrorLine:
        'Intense wave-like side pain sweeping toward the groin where you cannot get comfortable strongly suggests a kidney stone — let us get your pain settled first.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple lower-back muscle pull',
    },
    {
      id: 'id-ur-09',
      patientColloquialPhrase: 'flooding through pads every hour',
      examplePatientSentence:
        'For three periods running I have been passing big clots and flooding through heavy pads every single hour.',
      regionTag: 'uk_british',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Severe menorrhagia (heavy menstrual bleeding / anaemia risk)',
      listeningPartAGapTarget: 'flooding through pads',
      clinicianEmpatheticMirrorLine:
        'Soaking through pads every hour with clots must leave you completely drained — we should check your iron levels and discuss options to lighten your flow.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Normal regular menstrual cycle',
    },
    {
      id: 'id-ur-10',
      patientColloquialPhrase: 'dribbling after I think I’ve finished',
      examplePatientSentence:
        'Even after I zip up and walk away from the urinal, I keep experiencing embarrassing dribbling after I think I have finished.',
      regionTag: 'australian_nz',
      systemCategory: 'urogenital_renal',
      clinicalDocumentationTerm: 'Post-micturition dribble (prostatic/urethral LUTS)',
      listeningPartAGapTarget: 'dribbling',
      clinicianEmpatheticMirrorLine:
        'Post-urination dribbling is much more common than men realise and can often be improved with simple pelvic exercises and prostate review.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Excessive salivary drooling',
    },

    /* ----------------------------------------------------------------------
     * 5. MUSCULOSKELETAL & PAIN (10 idioms: id-ms-01 .. id-ms-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-ms-01',
      patientColloquialPhrase: 'knee giving way on stairs',
      examplePatientSentence:
        'Twice this week while carrying groceries down the steps, my right knee suddenly felt like it was giving way on stairs.',
      regionTag: 'uk_british',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Mechanical knee instability / ligamentous buckling',
      listeningPartAGapTarget: 'giving way',
      clinicianEmpatheticMirrorLine:
        'Having your knee buckle unexpectedly on stairs can knock your confidence badly — let us test its stability and look at joint support.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Voluntary kneeling during gardening',
    },
    {
      id: 'id-ms-02',
      patientColloquialPhrase: 'shooting pain down the back of my leg',
      examplePatientSentence:
        'Ever since lifting a heavy toolbox, I have had an electric shooting pain down the back of my leg right into my outer heel.',
      regionTag: 'north_american_intl',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Lumbar radiculopathy / sciatica',
      listeningPartAGapTarget: 'back of my leg',
      clinicianEmpatheticMirrorLine:
        'That sharp electric pain travelling down the back of your leg happens when a lower-back nerve root is irritated — let us also check for any numbness.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Isolated hamstring bruise',
    },
    {
      id: 'id-ms-03',
      patientColloquialPhrase: 'stiff as a board first thing',
      examplePatientSentence:
        'My fingers and wrists are swollen and stiff as a board first thing every morning for well over ninety minutes.',
      regionTag: 'uk_british',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Prolonged early-morning inflammatory joint stiffness (> 60 min)',
      listeningPartAGapTarget: 'stiff as a board',
      clinicianEmpatheticMirrorLine:
        'Morning hand stiffness lasting over an hour points toward joint inflammation rather than simple wear-and-tear, so inflammatory blood tests are helpful.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Transient ten-minute mechanical stiffness',
    },
    {
      id: 'id-ms-04',
      patientColloquialPhrase: 'put my back out',
      examplePatientSentence:
        'I bent down awkwardly to pick up my toddler and felt a sudden twinge — I think I have properly put my back out.',
      regionTag: 'australian_nz',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Acute mechanical low back strain / spasm',
      listeningPartAGapTarget: 'put my back out',
      clinicianEmpatheticMirrorLine:
        'Sudden sharp back spasm after bending can feel completely immobilising, yet gentle movement and layered pain relief usually speed recovery.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Complete traumatic spinal cord transection',
    },
    {
      id: 'id-ms-05',
      patientColloquialPhrase: 'crunching / grating in my hip',
      examplePatientSentence:
        'Every time I stand up from a low sofa I hear and feel a rough crunching and grating deep inside my left hip.',
      regionTag: 'uk_british',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Articular crepitus (degenerative osteoarthritis)',
      listeningPartAGapTarget: 'crunching',
      clinicianEmpatheticMirrorLine:
        'That rough grating feeling inside the joint often happens when the smooth cartilage cushion thins gradually over time.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Acute displaced femur fracture',
    },
    {
      id: 'id-ms-06',
      patientColloquialPhrase: 'flare-up in my big toe',
      examplePatientSentence:
        'At dawn I had a sudden angry flare-up in my big toe so tender that even the weight of a cotton bedsheet felt unbearable.',
      regionTag: 'australian_nz',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Acute gouty podagra (first MTP arthritis)',
      listeningPartAGapTarget: 'big toe',
      clinicianEmpatheticMirrorLine:
        'Sudden throbbing big-toe pain where even a bedsheet hurts is a textbook crystal flare — once it settles we can look at preventing future attacks.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Minor ingrown toenail',
    },
    {
      id: 'id-ms-07',
      patientColloquialPhrase: 'seized-up shoulder',
      examplePatientSentence:
        'Over three months my left arm has gradually turned into a seized-up shoulder — I can no longer reach behind to fasten my coat.',
      regionTag: 'irish',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Adhesive capsulitis (frozen shoulder)',
      listeningPartAGapTarget: 'seized-up shoulder',
      clinicianEmpatheticMirrorLine:
        'Losing reach behind your back over months sounds like a frozen shoulder sleeve tightening up — gentle physiotherapy and pain control help thaw it steadily.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Acute shoulder dislocation',
    },
    {
      id: 'id-ms-08',
      patientColloquialPhrase: 'dead leg / cramp in my calf walking uphill',
      examplePatientSentence:
        'After walking two hundred metres uphill, I get a tight cramp in my calf that eases within two minutes as soon as I pause.',
      regionTag: 'uk_british',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Intermittent vascular claudication (PAD)',
      listeningPartAGapTarget: 'cramp in my calf',
      clinicianEmpatheticMirrorLine:
        'Predictable calf cramping that hits at a set distance uphill and eases with brief rest tells us we should check blood circulation in your legs.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple nocturnal dehydration cramp',
    },
    {
      id: 'id-ms-09',
      patientColloquialPhrase: 'aching all over like I’ve been hit by a bus',
      examplePatientSentence:
        'Since starting the new cholesterol tablet, my thighs and shoulders have been aching all over like I have been hit by a bus.',
      regionTag: 'north_american_intl',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Statin-associated myalgia / myopathy screen',
      listeningPartAGapTarget: 'aching all over',
      clinicianEmpatheticMirrorLine:
        'Widespread muscle aching starting right after a cholesterol tablet is important to check with a simple muscle-enzyme blood test so we can adjust safely.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Actual road-traffic collision trauma',
    },
    {
      id: 'id-ms-10',
      patientColloquialPhrase: 'gone over on my ankle',
      examplePatientSentence:
        'I missed the kerb outside the chemist and really went over on my ankle — I cannot put more than two steps of weight on it.',
      regionTag: 'irish',
      systemCategory: 'musculoskeletal_pain',
      clinicalDocumentationTerm: 'Acute inversion ankle injury (Ottawa ankle X-ray criteria)',
      listeningPartAGapTarget: 'went over on my ankle',
      clinicianEmpatheticMirrorLine:
        'Rolling over sharply on your ankle and being unable to walk four steps means we should examine the ankle bones carefully and decide if an X-ray is needed.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Chronic venous ulceration',
    },

    /* ----------------------------------------------------------------------
     * 6. DERMATOLOGICAL & ALLERGY (10 idioms: id-da-01 .. id-da-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-da-01',
      patientColloquialPhrase: 'came out in angry hives',
      examplePatientSentence:
        'Twenty minutes after my first amoxicillin capsule, I came out in angry raised hives across my chest and forearms.',
      regionTag: 'uk_british',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Acute drug-induced urticaria (penicillin allergy alert)',
      listeningPartAGapTarget: 'angry hives',
      clinicianEmpatheticMirrorLine:
        'Developing itchy raised welts right after amoxicillin signals a penicillin allergy, so we will stop it immediately and record that allergy clearly.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Chronic non-allergic dry skin',
    },
    {
      id: 'id-da-02',
      patientColloquialPhrase: 'skin weeping clear fluid',
      examplePatientSentence:
        'My eczema patches behind both knees have cracked open and started weeping clear yellowish fluid onto my trousers.',
      regionTag: 'uk_british',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Exudative / secondarily infected eczematous dermatitis',
      listeningPartAGapTarget: 'weeping clear fluid',
      clinicianEmpatheticMirrorLine:
        'Cracked skin oozing fluid is sore and can easily pick up a surface infection, so let us treat both the flare and any infection gently.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Emotional crying or tearfulness',
    },
    {
      id: 'id-da-03',
      patientColloquialPhrase: 'itch driving me up the wall',
      examplePatientSentence:
        'Every night once I warm up under the duvet, this rash between my fingers has an itch driving me completely up the wall.',
      regionTag: 'australian_nz',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Severe nocturnal pruritus (scabies / dermatitis cue)',
      listeningPartAGapTarget: 'between my fingers',
      clinicianEmpatheticMirrorLine:
        'Intense night-time itching in the finger webs can ruin your sleep — let us examine the skin closely so we give the exact right cream.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Primary psychiatric agitation',
    },
    {
      id: 'id-da-04',
      patientColloquialPhrase: 'angry red streak tracking up my calf',
      examplePatientSentence:
        'I scratched a mosquito bite on Monday, and today my shin feels hot with an angry red streak tracking up my calf.',
      regionTag: 'north_american_intl',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Spreading cellulitis with lymphangitis',
      listeningPartAGapTarget: 'red streak',
      clinicianEmpatheticMirrorLine:
        'Spreading warmth and a red line moving up your leg mean the skin infection is advancing, so starting targeted antibiotics today is vital.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Normal insect-bite healing',
    },
    {
      id: 'id-da-05',
      patientColloquialPhrase: 'lips puffing up / throat feeling scratchy',
      examplePatientSentence:
        'After tasting that satay sauce, my lips started puffing up and the back of my throat felt tight and scratchy.',
      regionTag: 'australian_nz',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Angioedema with early airway anaphylaxis red flag',
      listeningPartAGapTarget: 'lips puffing up',
      clinicianEmpatheticMirrorLine:
        'Lip swelling paired with throat tightness after eating nuts is an urgent allergic reaction — we will treat it right away and plan an adrenaline pen.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Mild sunburn on the lips',
    },
    {
      id: 'id-da-06',
      patientColloquialPhrase: 'mole changing shape and crusting over',
      examplePatientSentence:
        'My wife noticed a dark mole on my upper back changing shape with jagged edges and crusting over slightly.',
      regionTag: 'uk_british',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Suspicious pigmented lesion (ABCDE melanoma referral)',
      listeningPartAGapTarget: 'changing shape',
      clinicianEmpatheticMirrorLine:
        'Your wife did the right thing spotting those edge changes and crusting — we will inspect it with a skin magnifier and arrange a fast dermatology check.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Benign static freckle',
    },
    {
      id: 'id-da-07',
      patientColloquialPhrase: 'blisters wrapping round one side of my ribs',
      examplePatientSentence:
        'After three days of burning skin on my right back, painful clustered blisters popped out wrapping round one side of my ribs.',
      regionTag: 'irish',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Dermatomal herpes zoster (shingles)',
      listeningPartAGapTarget: 'one side of my ribs',
      clinicianEmpatheticMirrorLine:
        'Burning tenderness followed by blisters on just one side of your ribs is classic shingles, and starting antiviral tablets within 72 hours speeds healing.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Bilateral contact dermatitis from soap',
    },
    {
      id: 'id-da-08',
      patientColloquialPhrase: 'bruising if I so much as bump a doorframe',
      examplePatientSentence:
        'Since my warfarin dose went up, I seem to be bruising blue-black if I so much as brush past a doorframe.',
      regionTag: 'uk_british',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Easy ecchymosis / potential supratherapeutic INR',
      listeningPartAGapTarget: 'bruising',
      clinicianEmpatheticMirrorLine:
        'New easy bruising after a warfarin adjustment suggests your blood may be a little too thin right now, so checking your INR today is the safest move.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Severe domestic trauma exclusively',
    },
    {
      id: 'id-da-09',
      patientColloquialPhrase: 'scalp flaking off in thick silvery scales',
      examplePatientSentence:
        'Every winter my elbows and hairline start flaking off in thick silvery scales that leave pink sore skin underneath.',
      regionTag: 'north_american_intl',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Plaque psoriasis flare',
      listeningPartAGapTarget: 'silvery scales',
      clinicianEmpatheticMirrorLine:
        'Thick silvery flaking around your elbows and scalp is very typical of psoriasis, and soothing medicated ointments can calm it down comfortably.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple poor hair-washing hygiene',
    },
    {
      id: 'id-da-10',
      patientColloquialPhrase: 'rash that doesn’t fade under a glass',
      examplePatientSentence:
        'My toddler has a high fever and just developed tiny purple spots on her tummy — a rash that doesn’t fade when I press a glass on it.',
      regionTag: 'uk_british',
      systemCategory: 'dermatological_allergy',
      clinicalDocumentationTerm: 'Non-blanching petechial rash (meningococcal sepsis emergency)',
      listeningPartAGapTarget: 'doesn’t fade',
      clinicianEmpatheticMirrorLine:
        'You checked the exact right sign — spots that do not fade under a glass alongside fever need emergency hospital antibiotics right this minute.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Harmless heat rash',
    },

    /* ----------------------------------------------------------------------
     * 7. ENDOCRINE & SYSTEMIC (10 idioms: id-es-01 .. id-es-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-es-01',
      patientColloquialPhrase: 'waking up drenched',
      examplePatientSentence:
        'For the past month I have been waking up drenched at night so badly I have to change my sheets before dawn.',
      regionTag: 'uk_british',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Drenching night sweats (B-symptom / thyrotoxic / TB screen)',
      listeningPartAGapTarget: 'waking up drenched',
      clinicianEmpatheticMirrorLine:
        'Soaking through your nightclothes and sheets for a month is a symptom we take seriously — let us check your temperature, weight, and blood tests.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Ordinary warm bedroom bedding',
    },
    {
      id: 'id-es-02',
      patientColloquialPhrase: 'going shaky and clammy before lunch',
      examplePatientSentence:
        'Around eleven o’clock every morning I start going shaky, sweaty, and clammy until I drink a carton of orange juice.',
      regionTag: 'australian_nz',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Symptomatic hypoglycaemic episode (insulin/sulfonylurea excess)',
      listeningPartAGapTarget: 'shaky and clammy',
      clinicianEmpatheticMirrorLine:
        'Feeling shaky and clammy mid-morning until sweet juice rescues you is a classic low blood-sugar dip — let us review your morning tablet or insulin dose.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Stage fright or caffeine jitteriness',
    },
    {
      id: 'id-es-03',
      patientColloquialPhrase: 'always parched / drinking gallons',
      examplePatientSentence:
        'Over the last six weeks I feel always parched like my mouth is stuffed with cotton wool, and I am drinking gallons of water.',
      regionTag: 'north_american_intl',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Polydipsia (new-onset hyperglycaemia / diabetes screen)',
      listeningPartAGapTarget: 'drinking gallons',
      clinicianEmpatheticMirrorLine:
        'Unquenchable thirst paired with frequent toilet trips is a key signal to check your blood glucose and HbA1c today.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Normal summer hydration',
    },
    {
      id: 'id-es-04',
      patientColloquialPhrase: 'under the weather',
      examplePatientSentence:
        'To be honest I have been feeling generally under the weather since my flu jab — a bit achy and flat for two days.',
      regionTag: 'uk_british',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Mild systemic malaise / post-immunisation reactogenicity',
      listeningPartAGapTarget: 'under the weather',
      clinicianEmpatheticMirrorLine:
        'Feeling achy and slightly flat for a couple of days after an immunisation is usually a mild immune response, though let us rule out fever.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Meteorological weather sensitivity',
    },
    {
      id: 'id-es-05',
      patientColloquialPhrase: 'feeling grand until Tuesday',
      examplePatientSentence:
        'I was feeling grand until Tuesday afternoon, Doctor, when sudden shivering chills hit me out of nowhere.',
      regionTag: 'irish',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Previously well baseline with abrupt-onset rigors',
      listeningPartAGapTarget: 'Tuesday',
      clinicianEmpatheticMirrorLine:
        'Knowing you felt completely well right up until Tuesday’s sudden shivering chills helps us pin down an acute infection.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Grandiose manic mood elevation',
    },
    {
      id: 'id-es-06',
      patientColloquialPhrase: 'coming off my tablets cold turkey',
      examplePatientSentence:
        'My mood felt brighter last week so I tried coming off my sertraline tablets cold turkey, and now I feel dizzy and sick.',
      regionTag: 'north_american_intl',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Abrupt medication cessation / SSRI discontinuation syndrome',
      listeningPartAGapTarget: 'cold turkey',
      clinicianEmpatheticMirrorLine:
        'Stopping mood tablets overnight very often triggers dizziness and nausea — let us work out a gentle step-down plan together so you stay comfortable.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Food poisoning from poultry',
    },
    {
      id: 'id-es-07',
      patientColloquialPhrase: 'weight dropping off me without trying',
      examplePatientSentence:
        'My trousers are hanging off my waist — six kilograms have just been dropping off me without trying over two months.',
      regionTag: 'uk_british',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Unintentional clinically significant weight loss (red flag)',
      listeningPartAGapTarget: 'six kilograms',
      clinicianEmpatheticMirrorLine:
        'Losing six kilograms without dieting over two months is an important red flag that deserves thorough blood tests and careful investigation.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Intentional successful fitness dieting',
    },
    {
      id: 'id-es-08',
      patientColloquialPhrase: 'feeling the cold terribly / sluggish',
      examplePatientSentence:
        'Even with two jumpers on I am feeling the cold terribly, my skin is dry, and I feel sluggish from the moment I wake.',
      regionTag: 'irish',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Cold intolerance and lethargy (hypothyroidism)',
      listeningPartAGapTarget: 'feeling the cold',
      clinicianEmpatheticMirrorLine:
        'Feeling chilled even in warm layers alongside dry skin and tiredness points strongly toward an underactive thyroid, which a quick blood test checks.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Mild seasonal head cold virus',
    },
    {
      id: 'id-es-09',
      patientColloquialPhrase: 'hot flushes out of the blue',
      examplePatientSentence:
        'I keep getting waves of intense heat and hot flushes out of the blue during work meetings, leaving my collar damp.',
      regionTag: 'australian_nz',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Vasomotor perimenopausal flushes',
      listeningPartAGapTarget: 'hot flushes',
      clinicianEmpatheticMirrorLine:
        'Sudden hot flushes during busy meetings can feel really disruptive — there are several safe hormonal and non-hormonal options we can explore together.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Acute bacterial fever spike',
    },
    {
      id: 'id-es-10',
      patientColloquialPhrase: 'teeth chattering with chills',
      examplePatientSentence:
        'Last night I could not stop my teeth chattering with violent chills for twenty minutes even wrapped under two blankets.',
      regionTag: 'north_american_intl',
      systemCategory: 'endocrine_systemic',
      clinicalDocumentationTerm: 'Frank rigors (bacteraemia / sepsis alert)',
      listeningPartAGapTarget: 'teeth chattering',
      clinicianEmpatheticMirrorLine:
        'Uncontrollable shaking chills where your teeth chatter suggest a strong fever response to infection, so let us check your observations straight away.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Dental jaw clenching (bruxism)',
    },

    /* ----------------------------------------------------------------------
     * 8. MENTAL HEALTH, SLEEP & FATIGUE (10 idioms: id-mf-01 .. id-mf-10)
     * -------------------------------------------------------------------- */
    {
      id: 'id-mf-01',
      patientColloquialPhrase: 'running on empty / wiped out',
      examplePatientSentence:
        'Even after nine hours in bed, I wake up completely wiped out and feel like I am running on empty by lunchtime.',
      regionTag: 'australian_nz',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Persistent unrefreshing fatigue / exhaustion',
      listeningPartAGapTarget: 'wiped out',
      clinicianEmpatheticMirrorLine:
        'Waking up exhausted even after a full night’s sleep wears you down quickly — let us check both physical causes like iron and how your sleep quality feels.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Skipping breakfast exclusively',
    },
    {
      id: 'id-mf-02',
      patientColloquialPhrase: 'nodding off at my desk',
      examplePatientSentence:
        'My colleagues teased me because I keep nodding off at my desk after lunch, and my wife says I snore and choke at night.',
      regionTag: 'uk_british',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Excessive daytime somnolence (obstructive sleep apnoea)',
      listeningPartAGapTarget: 'nodding off',
      clinicianEmpatheticMirrorLine:
        'Drifting off unexpectedly during the day alongside loud snoring and breathing pauses is a classic sign of sleep apnoea, and we should also discuss driving safety.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Simple boredom at work',
    },
    {
      id: 'id-mf-03',
      patientColloquialPhrase: 'feeling on edge / wound up',
      examplePatientSentence:
        'Since the company restructure, I walk around feeling constantly on edge and wound up like a coiled spring over tiny things.',
      regionTag: 'uk_british',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Persistent hyperarousal / generalised anxiety',
      listeningPartAGapTarget: 'on edge',
      clinicianEmpatheticMirrorLine:
        'Living in that tense, wound-up state every day is genuinely exhausting — thank you for coming in to talk about what has been weighing on you.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Physical balance vertigo near ledges',
    },
    {
      id: 'id-mf-04',
      patientColloquialPhrase: 'tossing and turning till three in the morning',
      examplePatientSentence:
        'My mind starts racing the moment my head hits the pillow, and I lie tossing and turning till three in the morning.',
      regionTag: 'north_american_intl',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Sleep-onset insomnia with cognitive rumination',
      listeningPartAGapTarget: 'tossing and turning',
      clinicianEmpatheticMirrorLine:
        'Lying awake with racing thoughts until the early hours night after night takes a real toll — could we look at gentle sleep routines and talking support?',
      speakerGender: 'female',
      distractorClinicalMisread: 'Restless leg nerve disease exclusively',
    },
    {
      id: 'id-mf-05',
      patientColloquialPhrase: 'at the end of my tether',
      examplePatientSentence:
        'Looking after Mum’s dementia all day and working part-time has left me completely at the end of my tether.',
      regionTag: 'uk_british',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Severe caregiver burnout / emotional overwhelm',
      listeningPartAGapTarget: 'end of my tether',
      clinicianEmpatheticMirrorLine:
        'Caring around the clock while juggling work would stretch anyone to breaking point — let us arrange practical respite support so you are not carrying this alone.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Literal rope restraint injury',
    },
    {
      id: 'id-mf-06',
      patientColloquialPhrase: 'not myself / lost my spark',
      examplePatientSentence:
        'For the past two months I just haven’t felt myself — I have lost my spark and even Sunday football feels like a chore.',
      regionTag: 'irish',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Anhedonia / persistent low mood (depressive screen)',
      listeningPartAGapTarget: 'lost my spark',
      clinicianEmpatheticMirrorLine:
        'When hobbies you normally love stop bringing any joy for months, it is a real signal that your mood deserves compassionate support.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Dissociative identity disorder',
    },
    {
      id: 'id-mf-07',
      patientColloquialPhrase: 'snapping at everyone over nothing',
      examplePatientSentence:
        'I feel awful afterwards, yet lately I have been snapping at my kids and spouse over nothing because my patience is zero.',
      regionTag: 'australian_nz',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Heightened irritability (stress, sleep debt, or thyroid/mood cue)',
      listeningPartAGapTarget: 'snapping at everyone',
      clinicianEmpatheticMirrorLine:
        'Short-fused irritability when you are stretched thin often comes with guilt too — exploring your stress and sleep together can help ease that pressure.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Premeditated violent intent',
    },
    {
      id: 'id-mf-08',
      patientColloquialPhrase: 'heart pounding out of my chest in crowds',
      examplePatientSentence:
        'Standing in a packed supermarket queue, I suddenly felt dizzy with my heart pounding out of my chest and had to rush outside.',
      regionTag: 'north_american_intl',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Acute situational panic attack (differentiate from arrhythmia)',
      listeningPartAGapTarget: 'supermarket queue',
      clinicianEmpatheticMirrorLine:
        'A sudden rush of pounding heart and dizziness in a crowded shop feels terrifying — we will check your heart safely while also looking at calming breathing tools.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Confirmed structural heart-valve rupture',
    },
    {
      id: 'id-mf-09',
      patientColloquialPhrase: 'having a few too many to take the edge off',
      examplePatientSentence:
        'Honestly, after stressful shifts I have been having a few too many whiskies most evenings just to take the edge off.',
      regionTag: 'irish',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Stress-coping alcohol misuse (AUDIT-C screen)',
      listeningPartAGapTarget: 'take the edge off',
      clinicianEmpatheticMirrorLine:
        'Thank you for being so candid about using evening drinks to unwind — many people fall into that habit under pressure, and we can look at safer ways to decompress.',
      speakerGender: 'male',
      distractorClinicalMisread: 'Mild recreational social toast once a year',
    },
    {
      id: 'id-mf-10',
      patientColloquialPhrase: 'burnt out and dreading Monday mornings',
      examplePatientSentence:
        'After six months of covering two jobs, I feel thoroughly burnt out and start feeling sick to my stomach dreading Monday mornings.',
      regionTag: 'australian_nz',
      systemCategory: 'mental_sleep_fatigue',
      clinicalDocumentationTerm: 'Occupational burnout with anticipatory somatic anxiety',
      listeningPartAGapTarget: 'burnt out',
      clinicianEmpatheticMirrorLine:
        'Carrying two workloads for six months until Sunday evenings make you physically unwell is classic burnout — let us discuss recovery space and workplace support.',
      speakerGender: 'female',
      distractorClinicalMisread: 'Thermal skin burn injury',
    },
  ] as const;

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function deterministicShuffle<T>(items: readonly T[], seed: string): T[] {
  const copy = [...items];
  let state = fnv1a32(seed || 'oet-idiom-seed');
  if (state === 0) state = 0x9e3779b9;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Generates deterministic 4-option active-retrieval drill cards in either:
 * - 'ear_to_clinical' (Listening Part A Ear Mode): plays spoken patient audio
 *   and tests accurate clinical meaning vs. distractorClinicalMisread + 2 peers.
 * - 'clinical_to_lay' (Speaking Role-Play Register Mode): maps clinical terms
 *   to warm, empathetic lay check-in phrasing.
 */
export function buildColloquialIdiomDrillBatch(params: {
  mode: 'ear_to_clinical' | 'clinical_to_lay';
  category?: OetIdiomSystemCategory | 'all';
  seed?: string;
  count?: number;
}): OetColloquialIdiomDrillCard[] {
  const {
    mode,
    category = 'all',
    seed = 'default-batch',
    count = 10,
  } = params;

  const pool =
    category === 'all'
      ? [...OET_COLLOQUIAL_PATIENT_IDIOMS]
      : OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
          (item) => item.systemCategory === category
        );

  const orderedPool = deterministicShuffle(pool, `${mode}:${category}:${seed}`);
  const selected = orderedPool.slice(
    0,
    Math.min(Math.max(1, count), orderedPool.length)
  );

  return selected.map((idiom, idx) => {
    const sameCategoryPeers = OET_COLLOQUIAL_PATIENT_IDIOMS.filter(
      (candidate) =>
        candidate.id !== idiom.id &&
        candidate.systemCategory === idiom.systemCategory
    );
    const shuffledPeers = deterministicShuffle(
      sameCategoryPeers,
      `peers:${idiom.id}:${seed}:${idx}`
    );

    if (mode === 'ear_to_clinical') {
      const correctAnswer = idiom.clinicalDocumentationTerm;
      const peerOptions = shuffledPeers
        .map((p) => p.clinicalDocumentationTerm)
        .filter(
          (val) =>
            val !== correctAnswer && val !== idiom.distractorClinicalMisread
        )
        .slice(0, 2);

      const rawOptions: [string, string, string, string] = [
        correctAnswer,
        idiom.distractorClinicalMisread,
        peerOptions[0] ?? 'Non-specific benign variation',
        peerOptions[1] ?? 'Unrelated routine finding',
      ];
      const permuted = deterministicShuffle(
        rawOptions,
        `opts:${idiom.id}:${mode}:${seed}`
      ) as [string, string, string, string];

      return {
        id: `drill-ear-${idiom.id}`,
        idiomId: idiom.id,
        mode,
        systemCategory: idiom.systemCategory,
        regionTag: idiom.regionTag,
        speakerGender: idiom.speakerGender,
        audioText: idiom.examplePatientSentence,
        questionStem: `Listen to the patient say "${idiom.patientColloquialPhrase}". Which clinical documentation meaning is accurate?`,
        options: permuted,
        correctAnswer,
        explanation: `In Listening Part A, capture the verbatim phrase "${idiom.listeningPartAGapTarget}" while recognising clinically that it indicates ${idiom.clinicalDocumentationTerm}.`,
        distractorWarning: `Common misread trap: "${idiom.distractorClinicalMisread}".`,
      };
    }

    // clinical_to_lay (Speaking Role-Play Register Mode)
    const correctAnswer = idiom.clinicianEmpatheticMirrorLine;
    const peerMirrors = shuffledPeers
      .map((p) => p.clinicianEmpatheticMirrorLine)
      .filter((val) => val !== correctAnswer)
      .slice(0, 2);
    const stiffJargonTrap = `You have ${idiom.clinicalDocumentationTerm.toLowerCase()}, so you must strictly obey the protocol without worrying.`;

    const rawOptions: [string, string, string, string] = [
      correctAnswer,
      stiffJargonTrap,
      peerMirrors[0] ??
        'Everything looks completely normal, so let us move straight on to your paperwork.',
      peerMirrors[1] ??
        'Please avoid using everyday expressions and list only clinical symptoms.',
    ];
    const permuted = deterministicShuffle(
      rawOptions,
      `opts:${idiom.id}:${mode}:${seed}`
    ) as [string, string, string, string];

    return {
      id: `drill-lay-${idiom.id}`,
      idiomId: idiom.id,
      mode,
      systemCategory: idiom.systemCategory,
      regionTag: idiom.regionTag,
      speakerGender: idiom.speakerGender,
      audioText: idiom.clinicianEmpatheticMirrorLine,
      questionStem: `A patient reports "${idiom.patientColloquialPhrase}" (${idiom.clinicalDocumentationTerm}). Which clinician response echoes warmly in Grade B+ lay register?`,
      options: permuted,
      correctAnswer,
      explanation: `Mirroring "${idiom.patientColloquialPhrase}" warmly avoids biomedical jargon leakage (EG-OET-01) and validates the patient’s perspective (B2).`,
      distractorWarning:
        'Avoid cold biomedical labels paired with bare imperatives ("must strictly obey") or off-topic replies.',
    };
  });
}
