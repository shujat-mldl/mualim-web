import type {
  OetBlindCalibrationAnchorScript,
  OetRedlineSurgeryChallenge,
} from '../../types/oet.ts';

/**
 * Wave OET-D2 Clinical Writing Rigor Corpus:
 * 1. 10 Redline Surgery Challenges (310 C+ -> 450 A) across o5-l1..o5-l10
 *    (5 Medicine + 5 Nursing), each embedding 4–5 authentic CBLA C+ defects.
 * 2. 6 Blind OET Assessor Rubric Calibration Anchors (JOS-c) spanning
 *    310 (C+), 340 (C+), 330 (C+), 360 (B), 400 (B), and 470 (A).
 */

export const OET_REDLINE_SURGERY_BY_LESSON_ID: Record<
  string,
  OetRedlineSurgeryChallenge
> = {
  'o5-l1': {
    id: 'redline-o5-l1-medicine',
    lessonId: 'o5-l1',
    profession: 'medicine',
    title: 'Redline Surgery · Unstable Angina Urgent Referral (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'unstable angina',
      '154/92',
      'V4 to V6|V4–V6',
      'aspirin 300 mg',
      'ramipril 5 mg',
      'troponin',
      'angiography',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant gentleman',
        surgicalFixInstruction:
          'Delete the subjective personality label ("pleasant gentleman"); state objective patient demographics only when relevant.',
      },
      {
        tag: 'buried_purpose',
        offendingSubstring: 'Respected Sir',
        surgicalFixInstruction:
          'Replace archaic "Respected Sir" with "Dear Dr. Henderson," and move the urgent referral purpose to Sentence 1 of Paragraph 1.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'childhood tonsillectomy aged 9',
        surgicalFixInstruction:
          'Excise remote surgical and social trivia (childhood tonsillectomy, inguinal hernia, chartered accountant, son in Dubai, flu vaccine, dental check-up).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'ramipril 5.0 mg q.d.',
        surgicalFixInstruction:
          'Eliminate trailing-zero dosage and unsafe Latin abbreviation ("ramipril 5.0 mg q.d.") -> write "ramipril 5 mg once daily".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Kindly do the needful for the same',
        surgicalFixInstruction:
          'Remove bureaucratic calques ("Kindly do the needful for the same") and close with crisp modern clinical phrasing.',
      },
    ],
    flawedDraftText: `Dr. Claire Henderson
Consultant Cardiologist
Rapid Access Chest Pain Clinic
St. Jude Teaching Hospital
140 Victoria Road

14 May 2026

Respected Sir,

Re: Mr. Tariq Mahmood, DOB: 14/05/1968

Mr. Tariq Mahmood is a 58-year-old pleasant gentleman who works as a senior chartered accountant in the city centre and has been happily married for 31 years, with his eldest son recently relocating to Dubai for work. He had an uncomplicated childhood tonsillectomy aged 9 and a right inguinal hernia repair in 2006, and he is fully up to date with his seasonal influenza vaccination and completed a normal routine dental check-up last month.

Mr. Mahmood is having central crushing chest pain since three weeks radiating to his left jaw. Initially the chest pain came on brisk walking, but over the past 48 hours he experienced two resting episodes lasting 10 to 15 minutes with mild diaphoresis and exertional shortness of breath. Sublingual glyceryl trinitrate spray relieved his discomfort only partially.

He has hypertension, type 2 diabetes mellitus (HbA1c 66 mmol/mol), elevated LDL cholesterol (3.4 mmol/L), a 25 pack-year smoking history, and his father died of myocardial infarction aged 61. His regular medications are ramipril 5.0 mg q.d., metformin 1000 mg twice daily, and atorvastatin 40 mg nightly with no known drug allergies.

On examination today, his blood pressure was 154/92 mmHg and heart rate 88 bpm, with 1 mm ST-segment depression in leads V4 to V6 on 12-lead ECG. He received aspirin 300 mg orally today and emergency safety-netting advice.

Therefore, I am referring him for urgent cardiology review, serial troponin testing, and coronary angiography for suspected unstable angina. Kindly do the needful for the same and revert back soon.

Yours sincerely,

Dr. Bilal Qureshi
General Practitioner`,
  },

  'o5-l2': {
    id: 'redline-o5-l2-nursing',
    lessonId: 'o5-l2',
    profession: 'nursing',
    title: 'Redline Surgery · Post-Stroke Dysphagia Referral (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'swallowing|swallow',
      'stroke',
      'wet voice',
      '3 kg',
      '600 mL',
      'clopidogrel 75 mg',
      'IDDSI',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant gentleman',
        surgicalFixInstruction:
          'Remove subjective personality description ("pleasant gentleman") and open Paragraph 1 with the urgent dysphagia referral action.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'classical poetry and watching test cricket',
        surgicalFixInstruction:
          'Delete non-clinical hobbies and remote history (appendicectomy, lipoma, classical poetry, test cricket, dry elbows).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'clopidogrel 75.0 mg q.d.',
        surgicalFixInstruction:
          'Replace trailing-zero and Latin frequency ("clopidogrel 75.0 mg q.d.") with "clopidogrel 75 mg".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'humbly request you to kindly do the needful',
        surgicalFixInstruction:
          'Replace servile bureaucratic calque with direct, collegial nursing handover language.',
      },
      {
        tag: 'bloated_word_count',
        offendingSubstring: 'benign lipoma excision from his left shoulder',
        surgicalFixInstruction:
          'Trim remote surgical filler so total body length lands cleanly inside 175–205 words.',
      },
    ],
    flawedDraftText: `Ms. Rachel Evans
Senior Speech and Language Therapist
Community Stroke Rehabilitation Service
Westbrook Clinic
45 Meadow Way

16 May 2026

Dear Ms. Evans,

Re: Mr. Iqbal Hussain, DOB: 11/02/1955

Mr. Iqbal Hussain is a 71-year-old pleasant gentleman who retired several years ago and thoroughly enjoys listening to classical poetry and watching test cricket on weekend mornings at home with his wife. In his distant past medical history, he had an uncomplicated appendicectomy aged 22 and a benign lipoma excision from his left shoulder in 2015, alongside mild seasonal dry skin on his elbows managed occasionally with emollient cream.

He was discharged ten days ago following a left middle cerebral artery ischaemic stroke that caused mild right-sided weakness and dysarthria. Although he passed an initial ward bedside swallow screen, during today’s home visit he repeatedly coughed and developed a wet voice immediately after sipping thin fluids, with food pocketing in his right cheek.

Because he fears choking, he has lost 3 kg over two weeks and drinks only 600 mL daily. His observations remain stable, as he is afebrile (36.8°C) with oxygen saturation 96% and a clear chest. He struggles to swallow clopidogrel 75.0 mg q.d. and atorvastatin 80 mg tablets whole; his GP will adjust formulations once safe consistencies are agreed.

In the meantime, I advised his wife, who prepares all meals and wants to learn fluid thickener techniques, to keep him upright at 90 degrees for 30 minutes after meals, provide soft moist food, and watch for fever.

For the same reason, I humbly request you to kindly do the needful by arranging an urgent home swallowing assessment, formal IDDSI recommendations, and safe-feeding carer training.

Yours sincerely,

Nurse Sana Farooq
Community Stroke Nurse`,
  },

  'o5-l3': {
    id: 'redline-o5-l3-medicine',
    lessonId: 'o5-l3',
    profession: 'medicine',
    title: 'Redline Surgery · Suspected Ruptured Ectopic ED Transfer (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'ectopic pregnancy',
      '88/54',
      '118 bpm',
      '500 mL',
      'Rhesus negative',
      'penicillin',
      'ultrasound',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'lovely lady',
        surgicalFixInstruction:
          'Remove subjective social descriptor ("lovely lady") and open Sentence 1 with urgent emergency transfer for suspected ruptured ectopic pregnancy.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'baking sourdough bread on quiet weekends',
        surgicalFixInstruction:
          'Excise irrelevant background details (mathematics teacher, sourdough bread, spring hay fever, childhood chickenpox, cervical smear).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: '500mL of 0.9% sodium chloride',
        surgicalFixInstruction:
          'Fix cramped SI unit spacing ("500mL") -> write "500 mL" and replace continuous tense slip ("is having ... since").',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Kindly do the needful immediately for the same',
        surgicalFixInstruction:
          'Replace archaic calque with concise urgent resuscitation and surgical handover phrasing.',
      },
    ],
    flawedDraftText: `The Admitting Doctor
Emergency Department
Mercy Women’s & Acute Hospital
210 Harbour Street

18 May 2026

Dear Doctor,

Re: Mrs. Zainab Ali, DOB: 19/07/1996

Mrs. Zainab Ali is a 29-year-old lovely lady who works full time as a secondary school mathematics teacher and thoroughly enjoys baking sourdough bread on quiet weekends with her family. She experiences mild seasonal hay fever during spring requiring occasional antihistamines, had uncomplicated childhood chickenpox aged 6, is a lifelong non-smoker, drinks minimal alcohol, and completed a completely normal routine cervical screening smear 18 months ago with no gynaecological concerns reported at that time.

Today she is having sudden severe right iliac fossa pain since three hours radiating to her right shoulder tip, with dizziness on standing and mild vaginal spotting after seven weeks of amenorrhoea. A bedside urine beta-hCG test returned strongly positive.

She is haemodynamically unstable, pale, and clammy with blood pressure 88/54 mmHg, heart rate 118 bpm, and respiratory rate 22/min. Abdominal palpation showed marked right lower quadrant guarding and rebound tenderness, so bimanual examination was appropriately deferred.

Prior to ambulance transfer, I inserted two 16-gauge intravenous cannulae, commenced 500mL of 0.9% sodium chloride stat, and kept her strictly nil by mouth. Her relevant background includes one uncomplicated vaginal delivery, pelvic inflammatory disease in 2022, blood group O Rhesus negative status, and a documented penicillin allergy causing rash. Her spouse is accompanying her by ambulance.

In view of these findings, I am transferring her urgently for resuscitation, group and cross-match, urgent pelvic ultrasound, anti-D prophylaxis consideration, and emergency gynaecological surgical assessment of suspected ruptured ectopic pregnancy. Kindly do the needful immediately for the same.

Yours faithfully,

Dr. Hamza Tariq
General Practitioner`,
  },

  'o5-l4': {
    id: 'redline-o5-l4-nursing',
    lessonId: 'o5-l4',
    profession: 'nursing',
    title: 'Redline Surgery · Total Hip Arthroplasty Handover (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'hip arthroplasty',
      '18 surgical staples|18 staples',
      'Day 14',
      'enoxaparin 40 mg',
      'tramadol',
      '90 degrees',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant lady',
        surgicalFixInstruction:
          'Remove subjective descriptor ("pleasant lady") and front-load the post-operative district nursing handover in Sentence 1.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'enjoyed warm hospital porridge each morning',
        surgicalFixInstruction:
          'Cut ward trivia and irrelevant distractors (hospital porridge, 7 hours sleep, crossword puzzles, garden robins, Theatre 3 duration, normal pre-op CXR).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'enoxaparin 40.0 mg q.d.',
        surgicalFixInstruction:
          'Replace unsafe trailing-zero and Latin frequency ("enoxaparin 40.0 mg q.d.") with "subcutaneous enoxaparin 40 mg" daily.',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'kindly revert back to us for the same',
        surgicalFixInstruction:
          'Delete "kindly revert back to us for the same" and close cleanly with structured discharge continuity.',
      },
    ],
    flawedDraftText: `The Team Leader
District Nursing Service
Northbridge Community Health Hub
14 Elm Tree Close

20 May 2026

Dear Team Leader,

Re: Mrs. Margaret Collins, DOB: 16/06/1948

Mrs. Margaret Collins is a 77-year-old pleasant lady who loves completing daily crossword puzzles and feeds garden robins from her patio at home each morning. Her pre-operative ECG, routine blood tests, and chest X-ray three weeks ago were completely normal. Her hip operation took 85 minutes in Theatre 3 under spinal anaesthetic without complication, and throughout her ward stay she slept 7 hours nightly and enjoyed warm hospital porridge each morning.

Four days ago she underwent an uncomplicated right total hip arthroplasty via a posterior approach for osteoarthritis. Her right lateral hip wound is closed with 18 surgical staples and remains clean, dry, and intact under a waterproof dressing. She needs wound inspection within 48 hours and surgical staple removal on Day 14 (30 May 2026), with monitoring for erythema, discharge, or calf swelling.

For venous thromboembolism prophylaxis, she must wear anti-embolism stockings for six weeks and receive 24 remaining daily doses of subcutaneous enoxaparin 40.0 mg q.d.; mild hand arthritis prevents safe self-injection so daily nursing administration is needed. She takes paracetamol 1 g four times daily as required and has a tramadol allergy.

She lives alone in a ground-floor flat with key-safe access, gets daily neighbour support, and walks indoors with a wheeled Zimmer frame while observing posterior hip precautions (no flexion beyond 90 degrees or leg crossing) until her six-week orthopaedic review.

Therefore, I am handing over her post-operative care today; please kindly revert back to us for the same if any complication arises.

Yours faithfully,

Nurse Maria Javed
Orthopaedic Ward Nurse`,
  },

  'o5-l5': {
    id: 'redline-o5-l5-medicine',
    lessonId: 'o5-l5',
    profession: 'medicine',
    title: 'Redline Surgery · Methotrexate Known-GP Update (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'methotrexate',
      '142 U/L',
      '116 U/L',
      'ibuprofen',
      'folic acid 5 mg',
      'prednisolone 10 mg',
      'sulfasalazine',
    ],
    embeddedDefects: [
      {
        tag: 'buried_purpose',
        offendingSubstring: 'her GP started methotrexate',
        surgicalFixInstruction:
          'Fix the Third-Person GP Awareness Trap ("her GP started methotrexate") — Dr. Patel IS her GP! Open Paragraph 1 directly updating Dr. Patel that methotrexate has been withheld.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'works part-time as a florist',
        surgicalFixInstruction:
          'Omit baseline facts Dr. Patel already knows (2018 RF 180, anti-CCP, 2018 X-ray, 2019 hydroxychloroquine rash, DEXA scan) and social trivia (florist, drives own car).',
      },
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant woman',
        surgicalFixInstruction:
          'Delete the subjective personality label ("pleasant woman").',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'prednisolone 10.0 mg q.d.',
        surgicalFixInstruction:
          'Correct trailing-zero dosage and unsafe Latin abbreviation ("prednisolone 10.0 mg q.d.") to "prednisolone 10 mg once daily".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Kindly do the needful and revert back',
        surgicalFixInstruction:
          'Replace archaic calque with concise shared-care action items (pause repeat methotrexate, repeat LFTs in two weeks).',
      },
    ],
    flawedDraftText: `Dr. Vikram Patel
General Practitioner
Greenfield Surgery
29 Manor Road

22 May 2026

Dear Dr. Patel,

Re: Mrs. Shazia Latif, DOB: 08/01/1973

Mrs. Shazia Latif is a 53-year-old pleasant woman who lives locally in a terraced house with her supportive husband, works part-time as a florist at the local market, and drives her own car to clinic visits. As recorded in her original clinic file, she was diagnosed with seropositive rheumatoid arthritis back in 2018 with RF 180 IU/mL, positive anti-CCP antibodies, and bilateral MCP erosions on her 2018 X-ray. She discontinued hydroxychloroquine in 2019 due to a mild rash before her GP started methotrexate in 2020, and a recent bone density DEXA scan performed last year showed completely normal T-scores.

During routine monitoring today, her ALT rose sharply to 142 U/L from 34 U/L three months ago and AST increased to 116 U/L, while bilirubin, albumin, INR, and full blood count remain normal. She is asymptomatic without jaundice and denies alcohol use, although she recently took over-the-counter ibuprofen 400 mg three times daily for ten days for a shoulder strain.

Today I suspended oral methotrexate 15 mg weekly while continuing folic acid 5 mg weekly, advised complete cessation of ibuprofen, and supplied optional bridging oral prednisolone 10.0 mg q.d. for ten days if joint stiffness flares. I requested viral hepatitis serology and a liver ultrasound.

Therefore, I am updating you so that you can pause automated repeat methotrexate prescriptions, arrange repeat liver function tests in two weeks, and review her if jaundice develops prior to my four-week review regarding sulfasalazine. Kindly do the needful and revert back.

Yours sincerely,

Dr. Tariq Aziz
Rheumatology Registrar`,
  },

  'o5-l6': {
    id: 'redline-o5-l6-nursing',
    lessonId: 'o5-l6',
    profession: 'nursing',
    title: 'Redline Surgery · Lay Carer Asthma Discharge Plan (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'spacer',
      'brown preventer',
      'blue reliever',
      'five slow breaths|5 slow breaths',
      'smoke-free',
      '48 hours',
    ],
    embeddedDefects: [
      {
        tag: 'buried_purpose',
        offendingSubstring: 'capillary pH 7.41 and admission PEFR 68% predicted',
        surgicalFixInstruction:
          'Open Paragraph 1 warmly for Mrs. Raza with Daniyal’s home-care plan; strip raw ward lab/ED cubicle numbers (capillary pH, PEFR 68%, cubicle 5, Ward 4B).',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'drawing dinosaurs and playing football in Year 3',
        surgicalFixInstruction:
          'Remove non-essential biographical/distractor details (dinosaurs, Year 3, hand-foot-and-mouth at age 3).',
      },
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'you must never fail to administer',
        surgicalFixInstruction:
          'Soften authoritarian imperative phrasing ("you must never fail to administer") and translate biomedical jargon (bronchospasm, dyspnoea, prn) into warm lay English.',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'kindly do the needful for the same',
        surgicalFixInstruction:
          'Replace formal bureaucratic calque with clear, reassuring parent-friendly red-flag instructions.',
      },
    ],
    flawedDraftText: `Mrs. Samina Raza
54 Birchwood Lane
Oakridge

24 May 2026

Dear Mrs. Raza,

Daniyal was admitted via Paediatric ED cubicle 5 on Tuesday evening with capillary pH 7.41 and admission PEFR 68% predicted rising steadily to 92% predicted before discharge by our Ward 4B evening shift team. During his stay on the children’s ward, he told the nurses he loves drawing dinosaurs and playing football in Year 3 at primary school, and his historical medical notes also mention a mild hand-foot-and-mouth viral rash at age 3 that resolved spontaneously.

Because he suffered acute bronchospasm and dyspnoea, you must never fail to administer one puff of his brown preventer inhaler through the clear spacer every morning and evening, even when he feels well, and make him rinse and spit afterwards to prevent throat soreness. Please also finish the final two morning doses of his steroid liquid.

Whenever coughing, wheezing, or chest tightness occurs, give his blue reliever inhaler prn through the spacer by shaking the puffer, releasing one puff at a time, and having him take five slow breaths. Wash the spacer monthly in warm soapy water and air-dry it. Keeping your home smoke-free and giving a spare blue inhaler to his school will protect him further.

In conclusion, I am writing to provide Daniyal’s home asthma spacer action plan following discharge today. Please book a family doctor review within 48 hours and kindly do the needful for the same, calling an ambulance immediately if Daniyal cannot finish sentences, his ribs pull in hard, or his blue inhaler fails to last four hours.

Yours sincerely,

Nurse Farah Naz
Paediatric Respiratory Nurse`,
  },

  'o5-l7': {
    id: 'redline-o5-l7-medicine',
    lessonId: 'o5-l7',
    profession: 'medicine',
    title: 'Redline Surgery · Relapsed Graves’ Hyperthyroidism Referral (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'Graves',
      '112 bpm',
      '0.01',
      '44 pmol/L',
      'carbimazole 20 mg',
      'propranolol 40 mg',
      '18 months',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'charming patient',
        surgicalFixInstruction:
          'Remove subjective personality label ("charming patient") and open Sentence 1 with the endocrinology referral purpose.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'landscape photography and weekend cycling',
        surgicalFixInstruction:
          'Delete non-clinical hobbies and remote distractions (graphic designer, photography, netball ankle sprain, civil engineer brother, old vitamin D check).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'carbimazole 20.0 mg q.d.',
        surgicalFixInstruction:
          'Fix trailing-zero and unsafe Latin frequency ("carbimazole 20.0 mg q.d.") -> write "carbimazole 20 mg once daily" and fix "is having ... since".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Kindly do the needful and revert back',
        surgicalFixInstruction:
          'Replace archaic calque with concise specialist guidance request (thyroidectomy vs. radioiodine given pregnancy timeline).',
      },
    ],
    flawedDraftText: `Dr. Eleanor Grant
Consultant Endocrinologist
Department of Endocrinology
Central University Hospital
77 College Road

26 May 2026

Dear Dr. Grant,

Re: Ms. Rabia Qureshi, DOB: 11/04/1991

Ms. Rabia Qureshi is a 35-year-old charming patient who works remotely as a freelance graphic designer and thoroughly enjoys landscape photography and weekend cycling around the countryside, while her younger brother currently works abroad as a civil engineer. In her distant past medical history, she sprained her left ankle playing netball in 2019 which resolved completely with outpatient physiotherapy, and her routine serum vitamin D, folate, and iron studies checked 9 months ago were all completely normal.

She was originally diagnosed with Graves’ disease in 2022, completed an 18-month carbimazole course ending in March 2024, and remained euthyroid for two years. Over the past 6 weeks, however, she is having recurrent palpitations since six weeks alongside heat intolerance, fine hand tremor, and 4 kg of unintentional weight loss.

Today her heart rate was 112 bpm with a smooth diffuse goitre and mild bilateral lid lag without visual disturbance. Blood tests confirmed relapse with suppressed TSH (< 0.01 mIU/L), elevated free T4 (44 pmol/L), and positive TSH-receptor antibodies, with normal full blood count and liver function.

After a negative pregnancy test today, I restarted carbimazole 20.0 mg q.d. and propranolol 40 mg twice daily and gave agranulocytosis warnings regarding sore throat or fever. She is a non-smoker with no drug allergies who hopes to conceive within 18 months.

Therefore, I am now referring her urgently for specialist endocrinology clinic review and definitive long-term therapy advice regarding thyroidectomy versus radioiodine. Kindly do the needful and revert back soon.

Yours sincerely,

Dr. Zeeshan Malik
General Practitioner`,
  },

  'o5-l8': {
    id: 'redline-o5-l8-nursing',
    lessonId: 'o5-l8',
    profession: 'nursing',
    title: 'Redline Surgery · Post-Surgical Insulin Handover (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'cholecystectomy',
      '18.4 mmol/L',
      'glargine 18 units',
      'aspart 6 units',
      'metformin 1000 mg',
      '48 hours',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant lady',
        surgicalFixInstruction:
          'Delete subjective personality label ("pleasant lady") and front-load the community diabetes nursing handover in Sentence 1.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'popular online spice-blend blog from home',
        surgicalFixInstruction:
          'Excise social and administrative distractors (spice-blend blog, morning yoga, wisdom tooth 2010, Ward 2C discharge before lunch, routine mammogram).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'glargine 18 u nightly',
        surgicalFixInstruction:
          'Replace hazardous insulin abbreviation ("18 u") and cramped SI ("1000mg") -> write "insulin glargine 18 units" and "metformin 1000 mg".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'humbly request you to do the needful for the same',
        surgicalFixInstruction:
          'Replace archaic calque with concise 48-hour capillary glucose review and driving-notification request.',
      },
    ],
    flawedDraftText: `Ms. Joanne Mitchell
Diabetes Specialist Nurse
Community Diabetes Support Unit
Westminster Health Hub
50 Park Lane

28 May 2026

Dear Ms. Mitchell,

Re: Mrs. Kavita Sharma, DOB: 15/08/1969

Mrs. Kavita Sharma is a 56-year-old pleasant lady who runs a popular online spice-blend blog from home and enjoys gentle morning yoga sessions most days of the week with her local community group. Her distant surgical history includes an uncomplicated wisdom tooth extraction under local anaesthetic back in 2010, and she completed a completely normal routine screening mammogram 14 months ago. She stayed comfortably on Surgical Ward 2C throughout her inpatient admission and was discharged just before lunch by the duty house officer five days after an uncomplicated laparoscopic cholecystectomy.

During admission, peri-operative hyperglycaemia peaked at 18.4 mmol/L (baseline HbA1c 82 mmol/mol; eGFR 74 mL/min), requiring a temporary intravenous insulin infusion. She transitioned smoothly onto subcutaneous insulin glargine 18 u nightly at 22:00 and insulin aspart 6 u three times daily before meals, alongside oral metformin 1000mg twice daily, with no known drug allergies.

Over the past 48 hours, capillary blood glucose ranged safely between 6.4 mmol/L fasting and 9.8 mmol/L post-prandially without hypoglycaemia, and her laparoscopic wounds remain clean and dry.

Mrs. Sharma independently demonstrated pen-needle dialling, abdominal site rotation, and four-times-daily testing, and received a sharps bin, glucose tablets, and written hypoglycaemia (< 4.0 mmol/L) and sick-day rules with her supportive husband present, though she remains mildly anxious about home dose adjustments.

I am therefore formally handing over her post-surgical diabetes care today and humbly request you to do the needful for the same by reviewing her glucose diary within 48 hours and reinforcing driving-authority guidance.

Yours sincerely,

Nurse Nadia Iqbal
Surgical Ward Nurse`,
  },

  'o5-l9': {
    id: 'redline-o5-l9-medicine',
    lessonId: 'o5-l9',
    profession: 'medicine',
    title: 'Redline Surgery · 5-Visit Multimorbid CKD 3b Referral (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'CKD stage 3b',
      '34 mL/min',
      '48 mg/mmol',
      'allopurinol 100 mg',
      '156/92',
      '5.2 mmol/L',
      'SGLT2',
    ],
    embeddedDefects: [
      {
        tag: 'buried_purpose',
        offendingSubstring: 'On 05/01/2026 he returned from his two-week family holiday',
        surgicalFixInstruction:
          'Eliminate the chronological date-diary structure and front-load the specialist nephrology referral for progressive CKD stage 3b in Sentence 1.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'hatchback car',
        surgicalFixInstruction:
          'Delete non-clinical distractors (Turkey holiday, ear wax olive-oil drops, daughter’s hatchback car, 2003 cholecystectomy).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'allopurinol 100.0 mg q.d.',
        surgicalFixInstruction:
          'Fix trailing-zero dosage and unsafe Latin abbreviation ("allopurinol 100.0 mg q.d.") -> write "allopurinol 100 mg once daily".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Kindly do the needful for the same',
        surgicalFixInstruction:
          'Remove bureaucratic calques and end with focused nephrology priorities (antihypertensive optimization, SGLT2 eligibility, gout/potassium safety).',
      },
    ],
    flawedDraftText: `Dr. Catherine Shaw
Consultant Nephrologist
Renal Medicine Outpatient Department
Northern Teaching Hospital
90 Hospital Way

29 May 2026

Dear Dr. Shaw,

Re: Mr. Rashid Malik, DOB: 04/09/1960

Mr. Rashid Malik is a 65-year-old pleasant man who underwent an uncomplicated cholecystectomy back in 2003 with no ongoing gastrointestinal issues, attends clinic regularly on time with his wife, and kindly mentioned that his daughter living 40 miles away recently bought a brand-new hatchback car for her daily work commute.

On 05/01/2026 he returned from his two-week family holiday in Turkey with mild wax build-up in his left ear that resolved rapidly with olive-oil drops, and his routine eGFR measured 54 mL/min. On 12/02/2026 he attended with an acute gout flare (serum urate 540 micromol/L) and reported taking over-the-counter ibuprofen tablets for pain. On 18/03/2026 he experienced a second painful gout flare accompanied by worsening kidney function markers. On 24/04/2026 renal ultrasound excluded urinary obstruction, showing mild bilateral cortical thinning; he is non-diabetic with haemoglobin 12.1 g/dL and no known drug allergies.

By today, his eGFR declined to 34 mL/min (creatinine 176 micromol/L) with proteinuria (urine ACR 48 mg/mmol) and no haematuria. He has permanently stopped NSAIDs, reduced salt and alcohol, and started renal-adjusted allopurinol 100.0 mg q.d.

His blood pressure remains elevated at 156/92 mmHg despite amlodipine 10 mg daily, irbesartan 150 mg daily, and indapamide 2.5 mg daily, while potassium 5.2 mmol/L restricted further irbesartan uptitration.

In view of all these recent clinic visits, I am now referring him for specialist outpatient nephrology review of progressive CKD stage 3b, antihypertensive optimization, SGLT2 inhibitor eligibility, and gout management. Kindly do the needful for the same.

Yours sincerely,

Dr. Tariq Mehmood
General Practitioner`,
  },

  'o5-l10': {
    id: 'redline-o5-l10-nursing',
    lessonId: 'o5-l10',
    profession: 'nursing',
    title: 'Redline Surgery · Multi-Trauma Step-Down Rehab Handover (310 C+ -> 450 A)',
    baselineFlawedScore: 310,
    targetMinBodyWords: 175,
    targetMaxBodyWords: 205,
    mustPreserveClinicalFacts: [
      'tibial',
      'non-weight-bearing',
      'Waterlow 15',
      'enoxaparin 40 mg',
      'codeine',
      'psychology',
    ],
    embeddedDefects: [
      {
        tag: 'subjective_or_judgmental',
        offendingSubstring: 'pleasant gentleman',
        surgicalFixInstruction:
          'Remove subjective personality descriptor ("pleasant gentleman") and open Sentence 1 with the step-down rehabilitation nursing handover.',
      },
      {
        tag: 'dumped_distractors',
        offendingSubstring: 'playing acoustic guitar',
        surgicalFixInstruction:
          'Strip ward bed logistics and irrelevant background (HDU Bed 2, Ward 5A, childhood eczema, mumps, rugby team, acoustic guitar, normal liver panel).',
      },
      {
        tag: 'unsafe_abbrev_or_timeline',
        offendingSubstring: 'enoxaparin 40.0 mg q.d.',
        surgicalFixInstruction:
          'Replace trailing-zero and unsafe Latin frequency ("enoxaparin 40.0 mg q.d.") with "subcutaneous enoxaparin 40 mg once daily".',
      },
      {
        tag: 'bureaucratic_calque',
        offendingSubstring: 'Respected Madam',
        surgicalFixInstruction:
          'Replace "Respected Madam" with "Dear Charge Nurse," and delete "kindly do the needful for the same".',
      },
    ],
    flawedDraftText: `The Charge Nurse
Inpatient Neuro-Orthopaedic Rehabilitation Unit
St. Andrew’s Rehabilitation Hospital
25 Recovery Drive

30 May 2026

Respected Madam,

Re: Mr. Daniel Osei, DOB: 14/11/1987

Mr. Daniel Osei is a 38-year-old pleasant gentleman who keenly supports his local rugby team on weekends and enjoys playing acoustic guitar in his free time. In his childhood history, he had mild childhood eczema that resolved completely by age 10 and uncomplicated childhood mumps. After his motorcycle collision 14 days ago, he spent his initial 48 hours in Major Trauma HDU Bed 2 before moving smoothly to Orthopaedic Ward 5A, and his pre-transfer renal function, liver panel, and serum electrolytes are all completely within normal limits.

He sustained an open right tibial shaft fracture treated with intramedullary nailing, two undisplaced left rib fractures, and a mild concussion; repeat brain CT is normal with GCS 15/15. He remains strictly non-weight-bearing on his right leg for four more weeks, transferring bed-to-chair with two-assist and a sliding board while progressing toward elbow crutches.

His right tibial wound is healing cleanly with dissolving sutures under a dry dressing changed every three days. Sacral skin is intact, though his Waterlow 15 score requires a pressure-relieving mattress and four-hourly turns.

Medications are paracetamol 1 g four times daily, ibuprofen 400 mg three times daily with omeprazole 20 mg once daily, weaning pre-physio oxycodone 5 mg as required, and subcutaneous enoxaparin 40.0 mg q.d. He has a severe vomiting allergy to codeine.

He has experienced accident flashbacks and low mood and consented to psychology review, supported by his sister. I am handing over his step-down nursing care today; kindly do the needful for the same.

Yours faithfully,

Nurse Bilal Ahmed
Major Trauma Ward Nurse`,
  },
};

export const OET_BLIND_CALIBRATION_ANCHORS: readonly OetBlindCalibrationAnchorScript[] =
  [
    {
      id: 'oet-cal-01',
      title: 'Anchor 1 · Medicine Urgent Cardiology Referral (Buried Purpose & Calques)',
      profession: 'medicine',
      taskSummary:
        'Refer a 61-year-old man urgently to Cardiology for crescendo angina at rest, 1 mm ST-segment depression, and loading aspirin 300 mg.',
      essentialCaseFacts: [
        'Urgent cardiology referral for crescendo/unstable angina',
        'Two 15-minute resting episodes with diaphoresis and partial GTN response',
        'ECG 1 mm ST depression V4–V6; BP 156/94 mmHg; aspirin 300 mg given today',
        'Hypertension, T2DM, 30 pack-year smoking history; regular medications & NKDA',
      ],
      distractorCaseFacts: [
        'Childhood appendicectomy aged 11',
        'Retired bank clerk who enjoys gardening',
        'Normal routine dental check-up last month',
      ],
      candidateLetterText: `Dr. Helen Brooks
Consultant Cardiologist
City Heart Centre

12 November 2026

Respected Sir,

Re: Mr. Kamran Siddiqui, DOB: 03/04/1965

Mr. Kamran Siddiqui is a 61-year-old pleasant gentleman who retired as a bank clerk and enjoys gardening with his wife. He underwent an uncomplicated childhood appendicectomy aged 11 and had a normal routine dental check-up last month.

Over the last three weeks, he developed central chest tightness radiating to the left arm. Initially occurring on walking uphill, he suffered two resting episodes lasting 15 minutes over the past 48 hours with diaphoresis and partial relief from glyceryl trinitrate spray.

He has hypertension, type 2 diabetes, and a 30 pack-year smoking history. Current medications are amlodipine 5 mg once daily, metformin 1000 mg twice daily, and atorvastatin 40 mg nightly, with no drug allergies. On examination today, his blood pressure was 156/94 mmHg, heart rate 86 bpm, and ECG demonstrated 1 mm ST-segment depression in leads V4 to V6. I administered aspirin 300 mg orally today.

Therefore, I am referring him urgently for cardiology review, serial troponins, and angiography. Kindly do the needful for the same and revert back.

Yours sincerely,

Dr. Adeel Khan`,
      josPredictiveQuestion:
        'Before assigning sliders, which single defect imposes an automatic Grade C+ (<= 340) ceiling on this letter?',
      josPredictiveOptions: [
        'Purpose is buried until Paragraph 4, capping Purpose at 1/3 and triggering the non-compensatory 340 (C+) gate.',
        'The candidate included the exact aspirin 300 mg loading dose instead of writing "antiplatelet therapy".',
        'The candidate used four paragraphs instead of six paragraphs.',
      ],
      josCorrectOption:
        'Purpose is buried until Paragraph 4, capping Purpose at 1/3 and triggering the non-compensatory 340 (C+) gate.',
      officialScores: {
        purpose: 1,
        content: 5,
        conciseness_clarity: 4,
        genre_style: 4,
        organisation_layout: 4,
        language: 5,
      },
      officialScaledScore: 310,
      officialGrade: 'C+',
      assessorCommentaryByCriterion: {
        purpose:
          '1/3: The urgent referral reason is completely absent from Paragraph 1 and only appears at the end of Paragraph 4.',
        content:
          '5/7: Essential ECG, resting pain, and loading aspirin facts are present, though diluted by irrelevant biography.',
        conciseness_clarity:
          '4/7: Irrelevant childhood surgery, occupation, gardening hobby, and dental visit bloat the opening paragraph.',
        genre_style:
          '4/7: Archaic salutation ("Respected Sir"), subjective label ("pleasant gentleman"), and bureaucratic calques ("Kindly do the needful for the same", "revert back") clash with international clinical style.',
        organisation_layout:
          '4/7: Leads with social biography instead of urgent clinical problem, delaying critical triage information.',
        language:
          '5/7: Grammar and medication units are mostly accurate despite register lapses.',
      },
    },
    {
      id: 'oet-cal-02',
      title: 'Anchor 2 · Nursing Discharge Handover (262-Word Chronological Case Dump)',
      profession: 'nursing',
      taskSummary:
        'Hand over post-operative district nursing care for a 74-year-old woman after knee arthroplasty requiring staple removal on Day 14, daily enoxaparin, and falls monitoring.',
      essentialCaseFacts: [
        '4 days post right total knee arthroplasty; 20 surgical staples intact',
        'Needs wound check within 48 hours and staple removal Day 14',
        'Daily subcutaneous enoxaparin 40 mg for 10 remaining days (unable to self-inject)',
        'Mobilising with wheeled frame; lives alone with key-safe access',
      ],
      distractorCaseFacts: [
        'Pre-op ECG and chest X-ray normal',
        'Ward bed number, hospital porridge, childhood tonsillitis, pet canary',
      ],
      candidateLetterText: `The Team Leader
District Nursing Service
Oakwood Health Centre

15 November 2026

Dear Team Leader,

Re: Mrs. Dorothy Grant, DOB: 18/08/1952

I am writing to hand over the post-operative nursing care of Mrs. Dorothy Grant following her right total knee arthroplasty.

On 08/11/2026 she attended pre-assessment clinic where her 12-lead ECG, routine chest X-ray, full blood count, urea, electrolytes, and liver function tests were all completely normal. Her past notes also record mild childhood tonsillitis aged 8 and an uncomplicated appendicectomy in 1979. On 11/11/2026 she underwent a smooth 90-minute right total knee replacement in Theatre 2 under spinal anaesthesia and was transferred post-operatively to Orthopaedic Ward 4B Bed 6. On 12/11/2026 she slept comfortably for eight hours, ate warm hospital porridge and tea for breakfast, and chatted warmly with nursing staff about her pet canary and weekly knitting club. On 13/11/2026 ward physiotherapists began gentle bedside transfers and her routine four-hourly ward observations remained completely normal with temperature 36.7°C, blood pressure 128/76 mmHg, pulse 72 bpm, respiratory rate 16/min, and oxygen saturation 98% on room air. On 14/11/2026 she practised short supervised hallway walks using a wheeled Zimmer frame and her waterproof knee dressing remained completely clean and dry.

Today, 15/11/2026, her right knee wound is closed with 20 surgical staples under a waterproof dressing and requires inspection within 48 hours and staple removal on Day 14. Because mild hand tremor prevents self-injection, she requires daily nursing administration of subcutaneous enoxaparin 40 mg for 10 remaining days alongside regular paracetamol 1 g four times daily. She lives alone in a ground-floor bungalow with key-safe access and has no known drug allergies.

Please continue wound care, anticoagulation injections, and falls monitoring at home.

Yours faithfully,

Nurse Sarah Malik`,
      josPredictiveQuestion:
        'Why does this grammatically accurate 262-word script still get capped at 340 (Grade C+)?',
      josPredictiveOptions: [
        'Both Conciseness & Clarity (3/7) and Organisation & Layout (4/7) fall below 5/7 due to distractor dumping and chronological date-diary listing.',
        'Purpose is 0/3 because the letter does not mention osteoarthritis.',
        'Language is 3/7 because the nurse used passive voice.',
      ],
      josCorrectOption:
        'Both Conciseness & Clarity (3/7) and Organisation & Layout (4/7) fall below 5/7 due to distractor dumping and chronological date-diary listing.',
      officialScores: {
        purpose: 2,
        content: 6,
        conciseness_clarity: 3,
        genre_style: 6,
        organisation_layout: 4,
        language: 6,
      },
      officialScaledScore: 340,
      officialGrade: 'C+',
      assessorCommentaryByCriterion: {
        purpose:
          '2/3: Handover purpose appears in Paragraph 1, though specific requested actions (staple removal, injections) are delayed until Paragraph 3.',
        content:
          '6/7: All core post-operative nursing requirements are present.',
        conciseness_clarity:
          '3/7: Severely bloated at 262 body words; dumps normal pre-op scans, childhood illnesses, Theatre 2, Bed 6, porridge, pet canary, and routine normal vitals.',
        genre_style:
          '6/7: Polite, professional, objective nursing tone throughout.',
        organisation_layout:
          '4/7: Mechanical date-by-date chronological diary ("On 08/11...", "On 11/11...", "On 12/11...") buries actionable discharge tasks under a dense middle block.',
        language:
          '6/7: Accurate grammar, clear syntax, and safe medication formatting—proving grammar alone cannot overcome C+ selection/organization ceilings.',
      },
    },
    {
      id: 'oet-cal-03',
      title: 'Anchor 3 · Medicine Known-GP Update (Third-Person GP Awareness Trap)',
      profession: 'medicine',
      taskSummary:
        'Update the patient’s regular GP (Dr. Patel) after rheumatology review suspending methotrexate for elevated ALT 142 U/L.',
      essentialCaseFacts: [
        'Methotrexate 15 mg weekly suspended today due to ALT 142 U/L, AST 116 U/L',
        'Asymptomatic; recent 10-day OTC ibuprofen use; folic acid 5 mg continued',
        'Pause repeat methotrexate scripts; repeat LFTs in 2 weeks; review if jaundiced',
      ],
      distractorCaseFacts: [
        'Original 2018 rheumatoid arthritis diagnosis details already known to GP',
        'Normal DEXA scan last year; patient’s occupation as florist',
      ],
      candidateLetterText: `Dr. Vikram Patel
Greenfield Surgery

19 November 2026

Dear Dr. Patel,

Re: Mrs. Shazia Latif, DOB: 08/01/1973

I am writing to update you regarding Mrs. Shazia Latif following her rheumatology clinic review today.

Mrs. Latif was diagnosed with seropositive rheumatoid arthritis in 2018 with positive anti-CCP and bilateral MCP erosions, and her GP started methotrexate 15 mg weekly in 2020 after hydroxychloroquine caused a rash in 2019. Her DEXA bone scan last year was normal and she works part-time as a florist.

Today routine blood monitoring showed elevated ALT of 142 U/L and AST of 116 U/L with normal bilirubin and full blood count. She has no jaundice and denies alcohol, though she took over-the-counter ibuprofen for ten days for shoulder pain. I have temporarily withheld her methotrexate, continued folic acid 5 mg weekly, advised stopping ibuprofen, and requested viral hepatitis serology and liver ultrasound.

She should visit her family doctor in two weeks for repeat liver function tests and her GP should pause automated repeat methotrexate prescriptions until my review in four weeks.

Yours sincerely,

Dr. Tariq Aziz`,
      josPredictiveQuestion:
        'Which recipient-awareness mistake weakens both Genre & Style and Conciseness in this Known-GP update?',
      josPredictiveOptions: [
        'Referring to the recipient GP in the third person ("her GP started...", "visit her family doctor") while re-dumping 2018 baseline facts Dr. Patel already knows.',
        'Omitting the exact date of the patient’s wedding anniversary.',
        'Writing "temporarily withheld" instead of "discontinued indefinitely".',
      ],
      josCorrectOption:
        'Referring to the recipient GP in the third person ("her GP started...", "visit her family doctor") while re-dumping 2018 baseline facts Dr. Patel already knows.',
      officialScores: {
        purpose: 2,
        content: 5,
        conciseness_clarity: 4,
        genre_style: 4,
        organisation_layout: 5,
        language: 5,
      },
      officialScaledScore: 330,
      officialGrade: 'C+',
      assessorCommentaryByCriterion: {
        purpose:
          '2/3: States update purpose upfront, though omits the key headline (methotrexate suspension for hepatotoxicity) from Sentence 1.',
        content:
          '5/7: Covers LFT spike, ibuprofen trigger, and follow-up plan, but omits bridging prednisolone option and urgent jaundice review cue.',
        conciseness_clarity:
          '4/7: Re-narrates 2018 RA diagnostic serology, 2019 drug switch, normal DEXA, and florist occupation to a clinician who has co-managed her for years.',
        genre_style:
          '4/7: Fails recipient awareness repeatedly ("her GP started...", "visit her family doctor", "her GP should pause...") instead of directly addressing "you / your practice".',
        organisation_layout:
          '5/7: Clear four-paragraph structure despite redundant second paragraph.',
        language:
          '5/7: Generally accurate clinical phrasing with minor article omissions.',
      },
    },
    {
      id: 'oet-cal-04',
      title: 'Anchor 4 · Nursing Community Tissue Viability Referral (Solid Low Grade B)',
      profession: 'nursing',
      taskSummary:
        'Refer a 64-year-old woman with type 2 diabetes to Tissue Viability for a worsening plantar foot ulcer requiring specialist debridement and offloading boot.',
      essentialCaseFacts: [
        'Right plantar ulcer expanded 1.5 cm to 2.8 cm over 2 weeks, 40% yellow slough',
        '1.5 cm surrounding erythema, afebrile, absent monofilament sensation, palpable pedal pulse',
        'Swab sent; oral flucloxacillin 500 mg QDS started; silver dressing q48h',
        'T2DM HbA1c 74 mmol/mol; walks indoors in tight slippers; allergic to adhesive tape',
      ],
      distractorCaseFacts: [
        'Retired school librarian; enjoys baking; cataract surgery 2019',
      ],
      candidateLetterText: `Ms. Hannah Patel
Tissue Viability Nurse Specialist
Metro Foot Clinic

21 November 2026

Dear Ms. Patel,

Re: Mrs. Farida Begum, DOB: 22/09/1961

I am writing to refer Mrs. Farida Begum for specialist tissue viability assessment of a deteriorating right plantar diabetic foot ulcer.

Over the past two weeks, her right metatarsal head ulcer enlarged from 1.5 cm to 2.8 cm with 4 mm depth, 40% yellow slough, and moderate serous exudate. Today there is 1.5 cm surrounding erythema without fever (37.1°C). Bilateral monofilament sensation is absent, though dorsalis pedis pulses remain palpable. A wound swab was collected, her GP commenced oral flucloxacillin 500 mg four times daily for seven days, and a non-adherent silver dressing is changed every 48 hours.

Mrs. Begum has a 14-year history of type 2 diabetes (HbA1c 74 mmol/mol) managed with insulin glargine 24 units nightly and metformin 850 mg twice daily, with an allergy to adhesive tape. We discussed about avoiding tight slip-on slippers indoors while caring for grandchildren, as she currently lacks a pressure-relieving offloading boot.

Please arrange urgent assessment for specialist debridement and appropriate offloading footwear.

Yours sincerely,

Nurse Ayesha Siddiqa`,
      josPredictiveQuestion:
        'What keeps this clearly organised Grade B (360) letter from reaching 400+ (High B / A)?',
      josPredictiveOptions: [
        'Purpose is clear (2/3) and distractors are omitted cleanly, while minor valency slips ("discussed about") and slightly compressed opening specificity hold most criteria at 5/7.',
        'It fails the non-compensatory Purpose gate because the salutation uses Ms. Patel.',
        'It dumps five irrelevant social distractors.',
      ],
      josCorrectOption:
        'Purpose is clear (2/3) and distractors are omitted cleanly, while minor valency slips ("discussed about") and slightly compressed opening specificity hold most criteria at 5/7.',
      officialScores: {
        purpose: 2,
        content: 6,
        conciseness_clarity: 5,
        genre_style: 5,
        organisation_layout: 5,
        language: 5,
      },
      officialScaledScore: 360,
      officialGrade: 'B',
      assessorCommentaryByCriterion: {
        purpose:
          '2/3: Opening immediately identifies the referral for a deteriorating diabetic foot ulcer, though waiting until Paragraph 4 to mention offloading/debridement keeps it at 2 rather than 3.',
        content:
          '6/7: Captures wound progression, infection plan, neuropathy/vascular check, HbA1c, footwear hazard, and tape allergy accurately.',
        conciseness_clarity:
          '5/7: Appropriately concise (~176 body words) with zero distractors dumped.',
        genre_style:
          '5/7: Appropriate professional nursing tone calibrated to a specialist peer.',
        organisation_layout:
          '5/7: Logical thematic grouping across wound findings, diabetes/footwear factors, and action request.',
        language:
          '5/7: Clear clinical control overall with one noticeable preposition-valency slip ("discussed about") and slightly repetitive clause rhythm.',
      },
    },
    {
      id: 'oet-cal-05',
      title: 'Anchor 5 · Nursing Older-Persons Discharge Handover (400 High Grade B · AHPRA Safe)',
      profession: 'nursing',
      taskSummary:
        'Hand over an 81-year-old woman to the Community Matron after a 4-day admission linking urinary tract infection, acute confusion, and a night-time bathroom fall.',
      essentialCaseFacts: [
        '4-day admission for UTI causing acute delirium and night-time fall (no fracture)',
        'Completed 4/7 days oral nitrofurantoin 100 mg BD; delirium resolved (baseline AMT 9/10)',
        'Mild right hip bruising; mobilises safely with four-wheeled frame',
        'Lives alone; daughter visits weekly; needs OT home-safety/lighting review and repeat urine check if symptoms recur',
      ],
      distractorCaseFacts: [
        'Worked as seamstress; normal CXR; ward crossword puzzles',
      ],
      candidateLetterText: `Ms. Claire Donovan
Community Matron
Westbrook Frailty Hub
18 Birch Avenue

24 November 2026

Dear Ms. Donovan,

Re: Mrs. Joan Whittaker, DOB: 12/03/1945

I am writing to hand over the community frailty care of Mrs. Joan Whittaker, who is being discharged home today following a four-day admission for a urinary tract infection complicated by acute confusion and a night-time fall.

Mrs. Whittaker tripped while hurrying to the bathroom during an episode of infection-related delirium, sustaining minor right hip bruising with fracture excluded on X-ray. She has completed four days of a seven-day course of oral nitrofurantoin 100 mg twice daily; her acute confusion has resolved completely back to her baseline cognition (AMT 9/10), and she has no known drug allergies.

She currently mobilises safely indoors with a four-wheeled frame and manages her daily personal care independently, although dim upstairs hallway lighting and loose bedside rugs remain notable environmental fall hazards. Mrs. Whittaker is widowed and lives alone with reliable weekly visits and shopping support from her daughter, and she has consented to community nursing follow-up and an occupational therapy home-safety review.

Please arrange a home visit within 48 hours to confirm completion of her remaining oral antibiotics, ensure sustained cognitive recovery and adequate hydration, and coordinate an occupational therapy falls-hazard assessment.

Yours sincerely,

Nurse Fatima Zahra
Older Persons Assessment Ward`,
      josPredictiveQuestion:
        'Why does this 188-word Nursing discharge securely exceed the AHPRA 350–400 threshold?',
      josPredictiveOptions: [
        'It front-loads the causal chain (UTI -> acute confusion -> fall) in Paragraph 1, synthesizes relevant functional risks cleanly at 188 body words, and gives concrete 48-hour handover priorities.',
        'It lists every single hourly ward observation across all four hospital days.',
        'It avoids mentioning any medication doses to save word count.',
      ],
      josCorrectOption:
        'It front-loads the causal chain (UTI -> acute confusion -> fall) in Paragraph 1, synthesizes relevant functional risks cleanly at 188 body words, and gives concrete 48-hour handover priorities.',
      officialScores: {
        purpose: 3,
        content: 6,
        conciseness_clarity: 6,
        genre_style: 6,
        organisation_layout: 5,
        language: 5,
      },
      officialScaledScore: 400,
      officialGrade: 'B',
      assessorCommentaryByCriterion: {
        purpose:
          '3/3: Sentence 1 immediately conveys handover action, discharge timing, and the clinical causal chain (UTI, confusion, fall).',
        content:
          '6/7: Includes all high-priority antibiotic, cognitive baseline, mobility, social support, and OT home-safety details.',
        conciseness_clarity:
          '6/7: Crisp 188 body words with zero distractor leakage and strong clinical synthesis.',
        genre_style:
          '6/7: Polished, empathetic yet objective nursing discharge correspondence.',
        organisation_layout:
          '5/7: Clean 4-paragraph thematic structure with easy-to-scan handover actions.',
        language:
          '5/7: Accurate clinical English and safe medication notation throughout, with room for slightly richer nominalization for Grade A.',
      },
    },
    {
      id: 'oet-cal-06',
      title: 'Anchor 6 · Medicine Urgent Hepatology Transfer (470 Grade A Benchmark)',
      profession: 'medicine',
      taskSummary:
        'Arrange urgent tertiary hepatology transfer for a 54-year-old man with decompensated alcohol-related cirrhosis, spontaneous bacterial peritonitis, Grade 2 hepatic encephalopathy, and Stage 2 AKI.',
      essentialCaseFacts: [
        'Urgent hepatology transfer for decompensated cirrhosis with SBP, Grade 2 encephalopathy, and AKI',
        'Ascitic neutrophils 320/mm^3; bilirubin 94, INR 1.9, albumin 25, Na 129, Cr 148 (baseline 84)',
        'Diuretics withheld; IV cefotaxime 2 g TDS, IV 20% albumin 1.5 g/kg, oral lactulose 30 mL TDS started',
        'Stable BP 104/62, HR 96, T 37.9°C; no GI bleed; NKDA; 8 months alcohol abstinence',
      ],
      distractorCaseFacts: [
        'Childhood measles; former bus driver; routine dental check',
      ],
      candidateLetterText: `The On-Call Hepatology Registrar
Regional Liver Unit
St. Jude Tertiary Hospital
100 Transplant Way

26 November 2026

Dear Doctor,

Re: Mr. Haroon Qureshi, DOB: 09/06/1972

I am writing to arrange the urgent tertiary hepatology transfer of Mr. Haroon Qureshi for specialist management of acute-on-chronic liver decompensation complicated by spontaneous bacterial peritonitis, acute kidney injury, and Grade 2 hepatic encephalopathy.

Mr. Qureshi has Child-Pugh B alcohol-related cirrhosis with eight months of verified alcohol abstinence. Over the past week he developed tense ascites and scleral jaundice, progressing over 48 hours to sleep-wake reversal and mild asterixis without gastrointestinal bleeding.

Investigations confirmed spontaneous bacterial peritonitis (ascitic neutrophil count 320/mm^3) alongside worsening synthetic and renal markers: bilirubin 94 micromol/L, INR 1.9, albumin 25 g/L, sodium 129 mmol/L, platelets 78 x 10^9/L, and creatinine 148 micromol/L (baseline 84). Current observations are BP 104/62 mmHg, heart rate 96 bpm, and temperature 37.9°C, with no drug allergies.

We have withheld spironolactone and furosemide and initiated intravenous cefotaxime 2 g three times daily, intravenous 20% human albumin (1.5 g/kg), and oral lactulose 30 mL three times daily to target two soft stools daily. His wife has been updated regarding his serious clinical condition.

Please accept urgent tertiary transfer for ongoing sepsis, renal, and encephalopathy management, therapeutic paracentesis review, and long-term liver transplant evaluation.

Yours faithfully,

Dr. Omar Farooq
Internal Medicine Registrar`,
      josPredictiveQuestion:
        'What distinguishes this 190-word Grade A (470) transfer letter from a routine 360 Grade B draft?',
      josPredictiveOptions: [
        'Exact 3/3 clinical urgency upfront, seamless synthesis of multi-organ lab trends with baseline comparison, zero distractors, and high-precision specialist register at 190 body words.',
        'It uses dramatic emotional adjectives to persuade the receiving registrar.',
        'It exceeds 260 body words so no minor chart detail can possibly be missed.',
      ],
      josCorrectOption:
        'Exact 3/3 clinical urgency upfront, seamless synthesis of multi-organ lab trends with baseline comparison, zero distractors, and high-precision specialist register at 190 body words.',
      officialScores: {
        purpose: 3,
        content: 7,
        conciseness_clarity: 7,
        genre_style: 7,
        organisation_layout: 6,
        language: 6,
      },
      officialScaledScore: 470,
      officialGrade: 'A',
      assessorCommentaryByCriterion: {
        purpose:
          '3/3: Immediately names urgent tertiary transfer and all three acute decompensation complications in Sentence 1.',
        content:
          '7/7: Captures ascitic cell count, synthetic/renal panels with baseline creatinine, withheld diuretics, exact antimicrobial/albumin/lactulose doses, abstinence duration, and family update.',
        conciseness_clarity:
          '7/7: Dense multi-system clinical acuity distilled into 190 effortless body words with zero noise.',
        genre_style:
          '7/7: Authentic registrar-to-registrar tertiary transfer register with exact "Dear Doctor / Yours faithfully" pairing.',
        organisation_layout:
          '6/7: Crisp five-part clinical flow (purpose -> trajectory -> investigations/vitals -> interventions -> handover goals).',
        language:
          '6/7: Sophisticated clinical nominalization ("acute-on-chronic liver decompensation", "synthetic and renal markers") and patient-safe SI/dosage orthography throughout.',
      },
    },
  ];
