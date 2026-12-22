import type {
  OetArenaSimulationPaperSet,
  OetLayTranslationPair,
  OetListeningStudioStage,
  OetProfessionRolePlayCard,
  OetProfessionWritingCasePacket,
  OetReadingPartAStudioStage,
  OetReadingPartsBCStudioStage,
  OetRecallQueueItem,
  OetSpecialtyDossierSlot,
} from '../../types/oet.ts';

/**
 * Wave OET-5 Complete Authored Corpus:
 * 1. O7 — All 12 Clinical Specialty Lay-Register & Pharmacology Dossiers
 *    (12 biomedical-to-lay + graded-modal pairs each = 144 pairs total,
 *    preserving 4-pair previewPairs for Wave 1 backwards compatibility, plus
 *    specialty pharmacologySafetyRule and quickQuizCheck).
 * 2. O8-M1 — 12-Family Clinical Error-Genome Diagnostic Baseline Drills
 *    (1 high-yield active-recall item for each EG-OET-01..EG-OET-12 family).
 * 3. O8-M2..O8-M6 — 5 Live Mock & Blitz Arena Paper Sets:
 *    - o8-m2: Full 185-Minute OET Medicine Simulation (All 4 Sub-Tests)
 *    - o8-m3: Full 185-Minute OET Nursing Simulation (All 4 Sub-Tests)
 *    - o8-m4: Reading Part A 15-Minute Acute Asthma Clinical Blitz (18 items)
 *    - o8-m5: Case-Note Triage Gauntlet (Medicine & Nursing switched, 12 bullets each)
 *    - o8-m6: Dual-Card OSCE Speaking Arena (Medicine & Nursing switched, 2 cards each)
 */

function makeDossier(config: {
  id: string;
  orderIndex: number;
  specialtyTitle: string;
  clinicalScope: string;
  linkedModules: OetSpecialtyDossierSlot['linkedModules'];
  pharmacologySafetyRule: string;
  quickQuizCheck: OetSpecialtyDossierSlot['quickQuizCheck'];
  pairs: OetLayTranslationPair[];
}): OetSpecialtyDossierSlot {
  return {
    id: config.id,
    moduleId: 'o7',
    orderIndex: config.orderIndex,
    specialtyTitle: config.specialtyTitle,
    clinicalScope: config.clinicalScope,
    linkedModules: config.linkedModules,
    previewPairs: config.pairs.slice(0, 4),
    pairs: config.pairs,
    pharmacologySafetyRule: config.pharmacologySafetyRule,
    quickQuizCheck: config.quickQuizCheck,
    contentStatus: 'authored',
  };
}

/* ============================================================================
 * PART 1 — O7: 12 Authored Clinical Specialty Dossiers (144 Total Lay Pairs)
 * ========================================================================== */

export const OET_AUTHORED_SPECIALTY_DOSSIERS: OetSpecialtyDossierSlot[] = [
  makeDossier({
    id: 'o7-d1',
    orderIndex: 1,
    specialtyTitle: 'Cardiology & Hypertension',
    clinicalScope:
      'Chest pain workup, blood pressure control, anticoagulation & heart failure care.',
    linkedModules: ['O2', 'O5', 'O6'],
    pharmacologySafetyRule:
      'Write cardiovascular doses with a clean space before SI units (e.g., ramipril 5 mg once daily, never 5.0 mg q.d.), spell out micrograms in full, and avoid unglossed abbreviations like b.d. in patient letters.',
    quickQuizCheck: {
      question:
        'A 64-year-old patient looks worried after hearing "atrial fibrillation". Which explanation earns Grade B+ in OET Speaking?',
      options: [
        'You have atrial fibrillation with tachycardia so you must take anticoagulation b.d. without missing.',
        'Atrial fibrillation means the upper chambers of your heart beat irregularly, which can allow blood to pool; blood-thinning tablets help protect you from clots.',
        'Do not worry at all, atrial fibrillation is very common and everything will be completely fine.',
      ],
      correctAnswer:
        'Atrial fibrillation means the upper chambers of your heart beat irregularly, which can allow blood to pool; blood-thinning tablets help protect you from clots.',
      explanation:
        'Translating the term into plain everyday physiology and linking it calmly to stroke protection avoids jargon leakage (EG-OET-01) and robotic dismissal (EG-OET-06).',
    },
    pairs: [
      {
        id: 'o7-d1-p1',
        biomedicalTerm: 'Essential hypertension',
        patientLayPhrase:
          'Consistently high blood pressure with no single outside cause',
        gradedModalFrame:
          'Keeping your blood pressure steady would gently protect your heart and kidneys over time.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p2',
        biomedicalTerm: 'Exertional dyspnoea',
        patientLayPhrase:
          'Getting short of breath when you climb stairs or walk briskly',
        gradedModalFrame:
          'Could you tell me how far you can walk before your breathing feels tight?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p3',
        biomedicalTerm: 'Peripheral pitting oedema',
        patientLayPhrase:
          'Fluid building up and causing swelling around your ankles',
        gradedModalFrame:
          'Checking your ankles each evening can help us notice extra fluid early.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p4',
        biomedicalTerm: 'Anticoagulant therapy',
        patientLayPhrase:
          'Blood-thinning tablets that stop dangerous clots from forming',
        gradedModalFrame:
          'If you notice unusual bruising or nosebleeds that do not settle, please let us know early.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p5',
        biomedicalTerm: 'Atrial fibrillation',
        patientLayPhrase:
          'An irregular, sometimes fluttering heartbeat in the upper chambers of the heart',
        gradedModalFrame:
          'Would you like me to draw a quick sketch showing how this rhythm affects blood flow?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p6',
        biomedicalTerm: 'Myocardial ischaemia',
        patientLayPhrase:
          'Temporary reduced blood flow and oxygen reaching part of the heart muscle',
        gradedModalFrame:
          'If chest tightness ever lasts longer than ten minutes at rest, calling emergency services straight away would be safest.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p7',
        biomedicalTerm: 'Echocardiogram',
        patientLayPhrase:
          'A painless ultrasound jelly scan showing how strongly your heart pumps and how the valves open',
        gradedModalFrame:
          'Having this scan would help us tailor your tablets accurately to your heart function.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p8',
        biomedicalTerm: 'Orthopnoea',
        patientLayPhrase:
          'Feeling breathless when lying flat so you need extra pillows at night',
        gradedModalFrame:
          'How many pillows have you been propping yourself up with over the past week?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p9',
        biomedicalTerm: 'Coronary angiography',
        patientLayPhrase:
          'A specialised X-ray dye test using a fine tube to check whether heart arteries are narrowed',
        gradedModalFrame:
          'What questions or concerns come to mind when you hear about having a dye test?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p10',
        biomedicalTerm: 'Sublingual glyceryl trinitrate',
        patientLayPhrase:
          'A fast-acting spray placed under your tongue to widen heart blood vessels during chest tightness',
        gradedModalFrame:
          'Sitting down before using the spray can help prevent brief dizziness.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d1-p11',
        biomedicalTerm: 'Loop diuretic titration',
        patientLayPhrase:
          'Adjusting your water tablet gently to help your kidneys clear excess fluid',
        gradedModalFrame:
          'Taking your water tablet in the morning usually avoids waking up frequently overnight.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d1-p12',
        biomedicalTerm: 'Hyperlipidaemia',
        patientLayPhrase:
          'Higher levels of fatty cholesterol circulating in your bloodstream',
        gradedModalFrame:
          'Combining small cooking-oil swaps with a daily cholesterol tablet could lower future heart risk substantially.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d2',
    orderIndex: 2,
    specialtyTitle: 'Respiratory & Asthma/COPD',
    clinicalScope:
      'Inhaler technique, exacerbations, spirometry & smoking cessation support.',
    linkedModules: ['O2', 'O4', 'O6'],
    pharmacologySafetyRule:
      'Specify inhaler strengths cleanly (e.g., salbutamol 100 micrograms per actuation; prednisolone 40 mg once daily for 5 days) and clarify oxygen saturation targets clearly (88–92% for hypercapnic COPD vs. 94–98% for acute asthma).',
    quickQuizCheck: {
      question:
        'Which instruction best coaches a patient on their daily inhaled corticosteroid preventer without jargon or bare imperatives?',
      options: [
        'You must use your corticosteroid prophylaxis b.d. and never skip it.',
        'Using your brown preventer puffer morning and night calms swelling inside your breathing tubes over time, and rinsing your mouth afterwards helps prevent a sore throat.',
        'Your bronchoconstriction needs steroids daily so obey the action plan strictly.',
      ],
      correctAnswer:
        'Using your brown preventer puffer morning and night calms swelling inside your breathing tubes over time, and rinsing your mouth afterwards helps prevent a sore throat.',
      explanation:
        'Links plain-language mechanism ("calms swelling inside your breathing tubes") with a practical mouth-rinse tip in collaborative tone.',
    },
    pairs: [
      {
        id: 'o7-d2-p1',
        biomedicalTerm: 'Bronchoconstriction',
        patientLayPhrase:
          'Tightening and narrowing of the breathing tubes in your lungs',
        gradedModalFrame:
          'Your reliever inhaler helps relax those tightened airways within a few minutes.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p2',
        biomedicalTerm: 'Productive cough with purulent sputum',
        patientLayPhrase:
          'A chesty cough bringing up thick yellow or green phlegm',
        gradedModalFrame:
          'Have you noticed any change in the colour or thickness of what you cough up?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p3',
        biomedicalTerm: 'Inhaled corticosteroid prophylaxis',
        patientLayPhrase:
          'A daily preventer puffer that calms down swelling inside the airways',
        gradedModalFrame:
          'Rinsing your mouth after using the preventer helps prevent throat irritation.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p4',
        biomedicalTerm: 'Oxygen saturation drop',
        patientLayPhrase:
          'Lower oxygen levels reaching your bloodstream',
        gradedModalFrame:
          'If your breathing feels harder even at rest, please seek urgent medical care straight away.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p5',
        biomedicalTerm: 'Spirometry testing',
        patientLayPhrase:
          'A simple blow-into-a-tube breathing test measuring how freely air leaves your lungs',
        gradedModalFrame:
          'Repeating this breathing check after a puff of reliever helps confirm how well your airways open.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p6',
        biomedicalTerm: 'Acute COPD exacerbation',
        patientLayPhrase:
          'A sudden flare-up where your long-term lung condition makes breathing noticeably harder',
        gradedModalFrame:
          'Starting your written rescue pack early can often keep a flare-up from turning into a hospital stay.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p7',
        biomedicalTerm: 'Valved holding chamber (spacer)',
        patientLayPhrase:
          'A clear plastic tube attached to your puffer so more medicine reaches deep into your lungs',
        gradedModalFrame:
          'Could you show me how you normally breathe through your spacer so we can check the seal together?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p8',
        biomedicalTerm: 'Peak expiratory flow rate',
        patientLayPhrase:
          'The fastest puff of air you can blow out on a handheld home meter',
        gradedModalFrame:
          'Jotting down your morning and evening meter readings for two weeks could reveal hidden triggers.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p9',
        biomedicalTerm: 'Hypercapnic respiratory failure',
        patientLayPhrase:
          'Stale carbon dioxide building up in the blood because tired lungs cannot clear it fast enough',
        gradedModalFrame:
          'That is why we give carefully controlled oxygen rather than full-flow oxygen for your lungs.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p10',
        biomedicalTerm: 'Pulmonary rehabilitation',
        patientLayPhrase:
          'A friendly, supervised gentle exercise and breathing-technique programme for lung stamina',
        gradedModalFrame:
          'Many people with breathlessness find that paced breathing classes help them walk further with less panic.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d2-p11',
        biomedicalTerm: 'Nicotine replacement therapy',
        patientLayPhrase:
          'Patches, gum, or lozenges that ease cigarette cravings safely while you cut down',
        gradedModalFrame:
          'How would you feel about pairing a gentle daily patch with our free nurse support calls?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d2-p12',
        biomedicalTerm: 'Pleuritic chest pain',
        patientLayPhrase:
          'Sharp side-chest soreness that catches when you take a deep breath or cough',
        gradedModalFrame:
          'Because sharp breathing pain can occasionally point to a clot or infection, it would be safest to examine you today.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d3',
    orderIndex: 3,
    specialtyTitle: 'Endocrinology & Diabetes Care',
    clinicalScope:
      'Glycaemic control, HbA1c reviews, hypoglycaemia safety & thyroid balance.',
    linkedModules: ['O4', 'O5', 'O6'],
    pharmacologySafetyRule:
      'NEVER abbreviate insulin "units" as "U" or "IU" (risk of 10-fold overdose misread as zero) — always write "units" in full (e.g., insulin glargine 18 units subcutaneously at night). State blood glucose units cleanly in mmol/L.',
    quickQuizCheck: {
      question:
        'Which prescription notation follows OET Patient-Safe Pharmacology rules (EG-OET-09)?',
      options: [
        'Insulin glargine 18 U s.c. q.d.',
        'Insulin glargine 18.0 units nocte',
        'Insulin glargine 18 units subcutaneously once nightly',
      ],
      correctAnswer: 'Insulin glargine 18 units subcutaneously once nightly',
      explanation:
        'Spells out "units" in full, avoids trailing decimals ("18.0"), and replaces Latin abbreviations ("q.d.") with plain unambiguous timing.',
    },
    pairs: [
      {
        id: 'o7-d3-p1',
        biomedicalTerm: 'Elevated HbA1c',
        patientLayPhrase:
          'A three-month average showing higher blood sugar levels than our target',
        gradedModalFrame:
          'Let us look together at one small daily meal or walking tweak that feels realistic for you.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p2',
        biomedicalTerm: 'Nocturnal hypoglycaemia',
        patientLayPhrase:
          'Blood sugar dipping too low while you are asleep',
        gradedModalFrame:
          'Keeping fast-acting glucose near your bed can give you quick peace of mind.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p3',
        biomedicalTerm: 'Peripheral neuropathy',
        patientLayPhrase:
          'Reduced feeling or tingling in the nerves of your feet',
        gradedModalFrame:
          'Checking the soles of your feet daily would help catch small blisters before they worsen.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p4',
        biomedicalTerm: 'Insulin titration',
        patientLayPhrase:
          'Gradually adjusting your insulin dose in small safe steps',
        gradedModalFrame:
          'Would you like to talk me through how you currently measure your evening dose?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p5',
        biomedicalTerm: 'Diabetic retinopathy screening',
        patientLayPhrase:
          'An annual eye photograph checking the tiny blood vessels at the back of your eyes',
        gradedModalFrame:
          'Spotting subtle eye changes early makes protecting your sight far simpler.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p6',
        biomedicalTerm: 'Lipohypertrophy at injection sites',
        patientLayPhrase:
          'Firm rubbery lumps under the skin when injections go into the exact same spot repeatedly',
        gradedModalFrame:
          'Rotating your injection spot across your tummy by a finger-width each day helps insulin absorb smoothly.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p7',
        biomedicalTerm: 'Diabetic ketoacidosis',
        patientLayPhrase:
          'A serious build-up of acidic waste chemicals when the body lacks enough insulin',
        gradedModalFrame:
          'During any vomiting bug, checking ketones and never stopping your background insulin would keep you safe.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p8',
        biomedicalTerm: 'Hypothyroidism',
        patientLayPhrase:
          'An underactive neck gland slowing down your energy, warmth, and metabolism',
        gradedModalFrame:
          'Taking your thyroid tablet with water thirty minutes before breakfast helps your body absorb the full dose.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p9',
        biomedicalTerm: 'Thyrotoxicosis',
        patientLayPhrase:
          'Too much thyroid hormone speeding up your heartbeat, heat sensitivity, and hands',
        gradedModalFrame:
          'If you ever develop a sudden sore throat or fever on carbimazole, getting an urgent blood check the same day is essential.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p10',
        biomedicalTerm: 'Microalbuminuria',
        patientLayPhrase:
          'Tiny traces of protein leaking into the urine, giving an early signal to protect the kidneys',
        gradedModalFrame:
          'Catching protein this early means a simple protective tablet can shield your kidneys for years.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d3-p11',
        biomedicalTerm: 'Post-prandial hyperglycaemia',
        patientLayPhrase:
          'Blood sugar spiking higher than usual one to two hours after a meal',
        gradedModalFrame:
          'Pairing rice or bread with extra vegetables and protein can soften those after-meal sugar rises.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d3-p12',
        biomedicalTerm: 'Sick-day glycaemic rules',
        patientLayPhrase:
          'Clear backup steps for checking sugars and pausing certain tablets when you have a stomach bug',
        gradedModalFrame:
          'Shall we write your sick-day checklist on one card to stick on your fridge at home?',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d4',
    orderIndex: 4,
    specialtyTitle: 'Nephrology & Electrolytes',
    clinicalScope:
      'Chronic kidney monitoring, fluid balance, UTIs & nephrotoxic drug safety.',
    linkedModules: ['O2', 'O5'],
    pharmacologySafetyRule:
      'Report renal metrics using explicit SI units (eGFR in mL/min/1.73 m², serum creatinine in µmol/L, potassium in mmol/L) and flag "sick-day pause" drugs (ACE inhibitors, ARBs, diuretics, metformin, NSAIDs) during dehydration.',
    quickQuizCheck: {
      question:
        'How should a nurse explain "avoid nephrotoxic NSAIDs" to a patient with Stage 3b chronic kidney disease?',
      options: [
        'You must never touch nephrotoxic NSAIDs or your eGFR will collapse.',
        'It would be safest to avoid anti-inflammatory painkillers like ibuprofen or diclofenac because they can reduce blood flow to your kidneys; checking with your pharmacist before taking pain tablets is always wise.',
        'Take analgesia prn only when creatinine is normal.',
      ],
      correctAnswer:
        'It would be safest to avoid anti-inflammatory painkillers like ibuprofen or diclofenac because they can reduce blood flow to your kidneys; checking with your pharmacist before taking pain tablets is always wise.',
      explanation:
        'Uses a collaborative graded modal ("It would be safest to"), names recognizable drugs (ibuprofen/diclofenac), and gives a plain mechanism.',
    },
    pairs: [
      {
        id: 'o7-d4-p1',
        biomedicalTerm: 'Declining eGFR',
        patientLayPhrase:
          'Your kidneys filtering waste a little more slowly than before',
        gradedModalFrame:
          'Regular blood checks allow us to protect your remaining kidney function early.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p2',
        biomedicalTerm: 'Nephrotoxic NSAIDs',
        patientLayPhrase:
          'Over-the-counter anti-inflammatory painkillers that can strain the kidneys',
        gradedModalFrame:
          'It would be safer to avoid ibuprofen and check with your pharmacist before starting painkillers.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p3',
        biomedicalTerm: 'Hyperkalaemia',
        patientLayPhrase:
          'Too much potassium building up in your blood',
        gradedModalFrame:
          'We may repeat your blood test this week to make sure your potassium returns to a safe range.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p4',
        biomedicalTerm: 'Dysuria & urinary frequency',
        patientLayPhrase:
          'Stinging when you pass urine and needing the toilet more often',
        gradedModalFrame:
          'If you develop fever or pain in your lower back, please contact the clinic the same day.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p5',
        biomedicalTerm: 'Acute kidney injury',
        patientLayPhrase:
          'A sudden, often reversible dip in how well the kidneys clear waste during illness or dehydration',
        gradedModalFrame:
          'Rehydrating carefully and pausing certain blood-pressure tablets for a few days often helps the kidneys bounce back.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p6',
        biomedicalTerm: 'Proteinuria',
        patientLayPhrase:
          'Protein slipping through the kidney filters into the urine, sometimes making it look frothy',
        gradedModalFrame:
          'Keeping blood pressure gently below our target helps seal those tiny kidney filters.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p7',
        biomedicalTerm: 'Renal calculi',
        patientLayPhrase:
          'Hard mineral stones forming inside the kidney or urinary tube',
        gradedModalFrame:
          'Sipping enough water across the day to keep your urine pale straw-coloured lowers the chance of new stones.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p8',
        biomedicalTerm: 'Fluid restriction allowance',
        patientLayPhrase:
          'A daily total limit on drinks, soups, and icy foods so fluid does not overload your lungs or ankles',
        gradedModalFrame:
          'Many people find sucking small ice chips or using a smaller mug makes staying within the allowance much easier.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p9',
        biomedicalTerm: 'Hyponatraemia',
        patientLayPhrase:
          'Lower-than-normal sodium salt balance in your blood, which can make you feel foggy or unsteady',
        gradedModalFrame:
          'Reviewing your water tablets and daily fluid intake together will help bring your salt balance back safely.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p10',
        biomedicalTerm: 'Pyelonephritis',
        patientLayPhrase:
          'A urine infection that has travelled higher up into the kidney itself',
        gradedModalFrame:
          'Completing the full antibiotic course and drinking steady fluids helps clear the kidney infection thoroughly.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d4-p11',
        biomedicalTerm: 'Uraemic pruritus',
        patientLayPhrase:
          'Persistent skin itchiness caused by slow waste clearance in chronic kidney disease',
        gradedModalFrame:
          'Gentle fragrance-free moisturisers and adjusting phosphate balance can bring real relief from that itching.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d4-p12',
        biomedicalTerm: 'Arteriovenous fistula care',
        patientLayPhrase:
          'Protecting the specially joined arm blood vessel used for gentle kidney dialysis',
        gradedModalFrame:
          'Feeling for the gentle daily buzz over the vessel and keeping blood-pressure cuffs off that arm keeps it healthy.',
        speakerGender: 'female',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d5',
    orderIndex: 5,
    specialtyTitle: 'Gastroenterology & Hepatology',
    clinicalScope:
      'Reflux, GI bleeding red flags, endoscopy prep & liver wellness.',
    linkedModules: ['O4', 'O5', 'O6'],
    pharmacologySafetyRule:
      'Specify PPI timing clearly (e.g., omeprazole 20 mg once daily 30 minutes before breakfast), separate elemental iron dosing from calcium/antacids, and never exceed maximum daily paracetamol limits in chronic liver disease.',
    quickQuizCheck: {
      question:
        'A patient on iron tablets asks what red flags mean they need urgent emergency review. Which phrasing is safest and clearest?',
      options: [
        'Watch for melaena or haematemesis and attend ED immediately.',
        'While iron tablets normally turn stools dark green-grey, if you ever notice jet-black tarry stools, vomit blood, or feel dizzy and faint, please go to the emergency department straight away.',
        'You must report any upper GI haemorrhage without delay.',
      ],
      correctAnswer:
        'While iron tablets normally turn stools dark green-grey, if you ever notice jet-black tarry stools, vomit blood, or feel dizzy and faint, please go to the emergency department straight away.',
      explanation:
        'Anticipates harmless iron stool darkening while clearly explaining black tarry stools and vomiting blood in zero-jargon lay English.',
    },
    pairs: [
      {
        id: 'o7-d5-p1',
        biomedicalTerm: 'Gastro-oesophageal reflux',
        patientLayPhrase:
          'Stomach acid washing back up into your food pipe and causing heartburn',
        gradedModalFrame:
          'Avoiding heavy meals right before lying down can ease that burning feeling at night.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p2',
        biomedicalTerm: 'Melaena',
        patientLayPhrase:
          'Very dark, black, tar-like stools that can signal stomach bleeding',
        gradedModalFrame:
          'If you ever see black stools or feel faint, please attend the emergency department straight away.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p3',
        biomedicalTerm: 'Upper GI endoscopy',
        patientLayPhrase:
          'A brief camera test looking gently down your food pipe and stomach',
        gradedModalFrame:
          'What questions or worries do you have about having the camera test?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p4',
        biomedicalTerm: 'Hepatic steatosis',
        patientLayPhrase:
          'Extra fat stored inside the liver cells',
        gradedModalFrame:
          'Steady, gradual weight changes can actually help the liver clear much of that stored fat.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p5',
        biomedicalTerm: 'Coeliac villous atrophy',
        patientLayPhrase:
          'Flattening of the tiny nutrient-absorbing finger-like lining of your gut triggered by gluten',
        gradedModalFrame:
          'Following a strict gluten-free diet allows that gut lining to heal and absorb iron properly again.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p6',
        biomedicalTerm: 'Ascites',
        patientLayPhrase:
          'Fluid collecting inside the abdomen and making your tummy feel swollen or tight',
        gradedModalFrame:
          'Weighing yourself each morning and cutting added salt helps us track fluid buildup closely.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p7',
        biomedicalTerm: 'Hepatic encephalopathy',
        patientLayPhrase:
          'Drowsiness, muddled thinking, or reversed sleep patterns when the liver cannot clear toxins fully',
        gradedModalFrame:
          'Adjusting lactulose syrup so you pass two to three soft stools daily helps flush those toxins away.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p8',
        biomedicalTerm: 'Cholelithiasis',
        patientLayPhrase:
          'Small gallstones sitting in the bile pouch under your right ribs',
        gradedModalFrame:
          'Notice whether rich or fried foods bring on that upper-right tummy ache so we can plan meals carefully.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p9',
        biomedicalTerm: 'Helicobacter pylori eradication',
        patientLayPhrase:
          'A short course of acid-lowering and antibiotic tablets to clear a common stomach-lining germ',
        gradedModalFrame:
          'Finishing every tablet in the seven-to-fourteen day pack gives the highest chance of clearing the germ completely.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p10',
        biomedicalTerm: 'Colonoscopy bowel preparation',
        patientLayPhrase:
          'A cleansing laxative drink taken the evening before so the specialist has a completely clear view',
        gradedModalFrame:
          'Chilling the drink and sipping clear fluids alongside it usually makes the preparation much more manageable.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d5-p11',
        biomedicalTerm: 'Scleral icterus',
        patientLayPhrase:
          'Yellowing of the whites of the eyes when bile pigment builds up in the blood',
        gradedModalFrame:
          'If your eyes look more yellow or your urine turns dark tea-coloured, please let our clinic know the same day.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d5-p12',
        biomedicalTerm: 'Iron-deficiency anaemia',
        patientLayPhrase:
          'Low iron stores reducing oxygen-carrying red blood cells and leaving you unusually tired',
        gradedModalFrame:
          'Taking your iron tablet every second morning with vitamin C can boost absorption while causing less tummy upset.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d6',
    orderIndex: 6,
    specialtyTitle: 'Neurology & Stroke Rehab',
    clinicalScope:
      'Migraine, TIA/stroke safety-netting, seizure plans & dizziness workups.',
    linkedModules: ['O3', 'O5', 'O6'],
    pharmacologySafetyRule:
      'Document antiplatelet/anticoagulant loading vs. maintenance doses distinctly (e.g., aspirin 300 mg single loading dose, then clopidogrel 75 mg once daily), never write naked decimals (.5 mg -> 0.5 mg), and specify statutory driving-pause guidance clearly.',
    quickQuizCheck: {
      question:
        'A patient who had a transient ischaemic attack (TIA) says "I feel completely normal now, so I can skip the tablets." Which response balances empathy and graded warning best?',
      options: [
        'You must take antiplatelets or you will definitely have a massive stroke.',
        'It is completely understandable to feel relieved now that your symptoms have cleared; because a mini-stroke is an early warning sign, starting these protective tablets now lowers the risk of a full stroke greatly. What worries you most about taking them?',
        'Your TIA needs clopidogrel 75 mg q.d. so do not argue with the protocol.',
      ],
      correctAnswer:
        'It is completely understandable to feel relieved now that your symptoms have cleared; because a mini-stroke is an early warning sign, starting these protective tablets now lowers the risk of a full stroke greatly. What worries you most about taking them?',
      explanation:
        'Validates relief first (A2/B2), translates TIA as an early warning sign, and explores the patient’s underlying concern before prescribing.',
    },
    pairs: [
      {
        id: 'o7-d6-p1',
        biomedicalTerm: 'Transient ischaemic attack (TIA)',
        patientLayPhrase:
          'A temporary dip in blood flow to part of the brain — an early warning sign',
        gradedModalFrame:
          'Starting protective tablets early lowers the chance of a full stroke significantly.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p2',
        biomedicalTerm: 'Photophobia & visual aura',
        patientLayPhrase:
          'Bright lights feeling painful with shimmering zig-zag lines before the headache',
        gradedModalFrame:
          'Keeping a simple headache diary could help us spot your earliest triggers together.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p3',
        biomedicalTerm: 'Post-ictal drowsiness',
        patientLayPhrase:
          'Deep tiredness and brief confusion while the brain recovers after a seizure',
        gradedModalFrame:
          'Because of safety rules, we will also discuss the temporary driving pause and when you can resume.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p4',
        biomedicalTerm: 'Benign positional vertigo',
        patientLayPhrase:
          'Brief spinning dizziness triggered by head turns from tiny inner-ear crystals',
        gradedModalFrame:
          'Although spinning feels frightening, a simple guided head movement often resolves it quickly.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p5',
        biomedicalTerm: 'Dysphagia & silent aspiration',
        patientLayPhrase:
          'Swallowing difficulty where tiny drops of drink can slip quietly down the windpipe toward the lungs',
        gradedModalFrame:
          'Working with our speech therapist on thickened drinks and upright posture will keep every meal safe.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p6',
        biomedicalTerm: 'Expressive dysphasia',
        patientLayPhrase:
          'Knowing clearly what you want to say while struggling to get the spoken words out smoothly',
        gradedModalFrame:
          'Giving unhurried pauses and using picture cards together can reduce frustration while speech rebuilds.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p7',
        biomedicalTerm: 'Medication-overuse headache',
        patientLayPhrase:
          'Rebound headaches caused by taking frequent painkillers on too many days each month',
        gradedModalFrame:
          'Stepping down daily painkillers gradually with a preventive option can break that rebound cycle.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p8',
        biomedicalTerm: 'Hemiparesis',
        patientLayPhrase:
          'Weakness down one side of the face, arm, or leg after a stroke',
        gradedModalFrame:
          'Daily targeted physiotherapy exercises help healthy brain pathways take over lost movement.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p9',
        biomedicalTerm: 'Carotid Doppler ultrasound',
        patientLayPhrase:
          'A painless neck scan checking whether the main blood vessels supplying the brain are narrowed',
        gradedModalFrame:
          'Knowing the scan result early helps us decide whether tablets alone are the safest protection.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p10',
        biomedicalTerm: 'Post-concussion syndrome',
        patientLayPhrase:
          'Lingering headaches, tiredness, and poor focus for a few weeks after a mild head knock',
        gradedModalFrame:
          'Returning to screens and work in gentle graded steps usually speeds full recovery.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d6-p11',
        biomedicalTerm: 'Status epilepticus red flag',
        patientLayPhrase:
          'A seizure lasting longer than five minutes or repeated fits without waking fully between them',
        gradedModalFrame:
          'Calling an ambulance immediately at the five-minute mark and turning them onto their side keeps them safe.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d6-p12',
        biomedicalTerm: 'Peripheral nerve entrapment',
        patientLayPhrase:
          'A pinched nerve in the wrist causing night-time numbness or pins-and-needles in the thumb and fingers',
        gradedModalFrame:
          'Wearing a lightweight wrist splint overnight often takes pressure off the nerve within weeks.',
        speakerGender: 'female',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d7',
    orderIndex: 7,
    specialtyTitle: 'Pediatrics & Maternal Health',
    clinicalScope:
      'Childhood fever, immunisation reassurance, dehydration & antenatal checks.',
    linkedModules: ['O4', 'O5', 'O6'],
    pharmacologySafetyRule:
      'Always document paediatric liquid doses in BOTH mg and mL tied to current body weight in kg (e.g., paracetamol 15 mg/kg = 180 mg [7.5 mL of 120 mg/5 mL suspension] every 6 hours, max 4 doses/24 h) and never advise cold-water sponging.',
    quickQuizCheck: {
      question:
        'A frightened mother asks if her toddler’s simple 2-minute febrile convulsion will cause brain damage. Which Grade B+ response reassures accurately?',
      options: [
        'Calm down now, simple febrile convulsions never hurt anyone.',
        'Seeing your little one shake like that is deeply frightening. I want to reassure you that a brief simple fever fit does not cause brain damage, and we will walk through clear home steps together so you feel prepared.',
        'Administer antipyretic weight-based prophylaxis q.i.d. to prevent recurrence.',
      ],
      correctAnswer:
        'Seeing your little one shake like that is deeply frightening. I want to reassure you that a brief simple fever fit does not cause brain damage, and we will walk through clear home steps together so you feel prepared.',
      explanation:
        'Names the parent’s terror authentically (A2/B2), gives clear evidence-based reassurance, and offers structured collaborative safety-netting.',
    },
    pairs: [
      {
        id: 'o7-d7-p1',
        biomedicalTerm: 'Febrile convulsion',
        patientLayPhrase:
          'A short fit triggered by a sudden rise in temperature in a young child',
        gradedModalFrame:
          'Seeing your child shake like that is terrifying, yet simple fever fits rarely cause lasting harm.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p2',
        biomedicalTerm: 'Oral rehydration therapy',
        patientLayPhrase:
          'Small, frequent sips of salt-and-sugar fluid to replace what was lost',
        gradedModalFrame:
          'If she has fewer wet nappies or becomes unusually sleepy, please bring her back urgently.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p3',
        biomedicalTerm: 'Gestational anaemia',
        patientLayPhrase:
          'Low iron stores during pregnancy causing extra fatigue',
        gradedModalFrame:
          'Taking the iron tablet with a small glass of orange juice can help your body absorb it better.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p4',
        biomedicalTerm: 'Antipyretic weight-based dosing',
        patientLayPhrase:
          'Fever medicine measured accurately for your child’s current weight',
        gradedModalFrame:
          'Let us write the exact millilitre dose on your home card so it is easy to check at night.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p5',
        biomedicalTerm: 'Acute bronchiolitis',
        patientLayPhrase:
          'A common winter chest virus causing mucus and wheezy breathing in a baby’s tiny airways',
        gradedModalFrame:
          'Offering smaller, more frequent feeds and watching for tugged-in ribs helps keep your baby comfortable and safe.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p6',
        biomedicalTerm: 'Non-blanching petechial rash',
        patientLayPhrase:
          'Tiny purple-red spots that do not fade when you press a clear drinking glass firmly against the skin',
        gradedModalFrame:
          'If you ever see spots that do not fade under a glass alongside fever, calling emergency services straight away is vital.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p7',
        biomedicalTerm: 'Gestational diabetes screening',
        patientLayPhrase:
          'A simple sweet-drink blood test during pregnancy checking how smoothly your body handles sugar',
        gradedModalFrame:
          'Catching pregnancy sugar changes early helps keep both you and your growing baby healthy.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p8',
        biomedicalTerm: 'Pre-eclampsia warning signs',
        patientLayPhrase:
          'High blood pressure in pregnancy signalled by severe headache, flashing lights, or sudden upper-tummy pain',
        gradedModalFrame:
          'Please ring maternity triage the same hour if any of those warning signs appear.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p9',
        biomedicalTerm: 'Otitis media',
        patientLayPhrase:
          'Fluid and gentle swelling behind the eardrum causing earache after a cold',
        gradedModalFrame:
          'Keeping her comfortable with regular pain relief for 48 hours often lets viral earache settle without antibiotics.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p10',
        biomedicalTerm: 'Immunisation schedule',
        patientLayPhrase:
          'Timed childhood vaccines that train the immune system safely against serious infections',
        gradedModalFrame:
          'What questions or things you have read about this vaccine would you like to talk through today?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d7-p11',
        biomedicalTerm: 'Intercostal recession',
        patientLayPhrase:
          'The skin sucking inward between your child’s ribs when they are working extra hard to breathe',
        gradedModalFrame:
          'Checking their bare chest calmly lets you spot harder breathing early and bring them straight in.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d7-p12',
        biomedicalTerm: 'Postpartum mood screening',
        patientLayPhrase:
          'A gentle check-in on how you are sleeping, coping, and feeling emotionally after giving birth',
        gradedModalFrame:
          'Many new parents feel tearful or overwhelmed, and talking early opens up practical support right away.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d8',
    orderIndex: 8,
    specialtyTitle: 'Orthopedics & Musculoskeletal Rehab',
    clinicalScope:
      'Fracture discharge, osteoarthritis pacing, post-op mobility & DVT alerts.',
    linkedModules: ['O5', 'O6'],
    pharmacologySafetyRule:
      'Specify exact duration of post-operative thromboprophylaxis (e.g., enoxaparin 40 mg subcutaneously once daily for 28 days) and pair opioid pain relief with clear bowel-care and tapering milestones.',
    quickQuizCheck: {
      question:
        'Which discharge sentence clearly explains post-hip-replacement DVT red flags in patient-friendly English?',
      options: [
        'Report unilateral calf erythema, oedema, or dyspnoea to exclude DVT/PE.',
        'Please seek urgent medical review if one calf becomes hot, swollen, or tender, or if you suddenly feel short of breath or have chest pain.',
        'You must wear compression stockings 24/7 or you will get a blood clot.',
      ],
      correctAnswer:
        'Please seek urgent medical review if one calf becomes hot, swollen, or tender, or if you suddenly feel short of breath or have chest pain.',
      explanation:
        'Covers both DVT (hot, swollen, tender calf) and PE (sudden breathlessness, chest pain) in crystal-clear everyday words.',
    },
    pairs: [
      {
        id: 'o7-d8-p1',
        biomedicalTerm: 'Weight-bearing as tolerated',
        patientLayPhrase:
          'Putting gentle weight on your leg only as far as comfort safely allows',
        gradedModalFrame:
          'Our physiotherapist can practise stair transfers with you before you head home.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p2',
        biomedicalTerm: 'Deep vein thrombosis prophylaxis',
        patientLayPhrase:
          'Steps like leg exercises and compression stockings to prevent leg clots after surgery',
        gradedModalFrame:
          'Please seek urgent review if one calf becomes hot, swollen, or tender.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p3',
        biomedicalTerm: 'Degenerative osteoarthritis',
        patientLayPhrase:
          'Gradual wear-and-tear thinning of the smooth cushion inside the joint',
        gradedModalFrame:
          'Gentle strengthening around the knee can take real pressure off the joint surface.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p4',
        biomedicalTerm: 'Neurovascular cast check',
        patientLayPhrase:
          'Checking that your toes stay warm, pink, and able to wiggle comfortably',
        gradedModalFrame:
          'If the plaster feels tight or your toes tingle, come straight back so we can loosen it.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p5',
        biomedicalTerm: 'Hip dislocation precautions',
        patientLayPhrase:
          'Simple movement habits — avoiding low chairs, twisting, or crossing your legs — while hip muscles heal',
        gradedModalFrame:
          'Using the raised toilet seat and long-handled shoehorn makes protecting the new hip effortless at home.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p6',
        biomedicalTerm: 'Bone mineral density (DEXA) scan',
        patientLayPhrase:
          'A quick low-dose scan measuring how strong and dense your bones are',
        gradedModalFrame:
          'Checking bone strength now lets us protect you against future wrist or hip breaks.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p7',
        biomedicalTerm: 'Bisphosphonate administration',
        patientLayPhrase:
          'A weekly bone-strengthening tablet taken upright with plain water so it does not irritate the food pipe',
        gradedModalFrame:
          'Staying seated or standing for thirty minutes after taking it keeps your throat completely comfortable.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p8',
        biomedicalTerm: 'Cauda equina red flags',
        patientLayPhrase:
          'Urgent nerve warning signs: numbness around the saddle area or sudden difficulty controlling bladder or bowel',
        gradedModalFrame:
          'Although uncommon, going straight to emergency if saddle numbness ever develops protects nerve recovery.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p9',
        biomedicalTerm: 'Compartment syndrome alert',
        patientLayPhrase:
          'Dangerous pressure building inside a tightly swollen limb causing severe pain that medicines do not ease',
        gradedModalFrame:
          'Worsening tight pain despite elevation and pain relief always deserves an urgent same-hour cast check.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p10',
        biomedicalTerm: 'Acute gouty arthritis',
        patientLayPhrase:
          'Sharp joint inflammation caused by tiny uric acid crystals settling in the joint space',
        gradedModalFrame:
          'Once this painful flare settles, we could discuss a daily crystal-lowering tablet to prevent future attacks.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d8-p11',
        biomedicalTerm: 'Frozen shoulder (adhesive capsulitis)',
        patientLayPhrase:
          'Tightening of the joint sleeve around the shoulder causing gradual stiffness and night ache',
        gradedModalFrame:
          'Steady gentle pendulum stretches paired with good pain control help restore reach month by month.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d8-p12',
        biomedicalTerm: 'Opioid-induced constipation',
        patientLayPhrase:
          'Sluggish bowel movements caused by strong post-surgery painkillers',
        gradedModalFrame:
          'Pairing your pain relief with a gentle daily stool softener and extra water prevents uncomfortable straining.',
        speakerGender: 'female',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d9',
    orderIndex: 9,
    specialtyTitle: 'Oncology & Palliative Communication',
    clinicalScope:
      'Biopsy waiting anxiety, SPIKES breaking news, symptom relief & family support.',
    linkedModules: ['O3', 'O6'],
    pharmacologySafetyRule:
      'State breakthrough opioid doses explicitly as milligrams over hours (e.g., oral morphine 5 mg every 4 hours as needed for breakthrough pain, never "prn q4h 5.0 mg") and specify the exact febrile neutropenia threshold (>= 38.0°C).',
    quickQuizCheck: {
      question:
        'Using the SPIKES framework, what should a clinician say immediately BEFORE delivering a difficult biopsy result?',
      options: [
        'Here is your histopathology report confirming malignancy — let us start chemotherapy tomorrow.',
        'I have your biopsy results back today. Before I share them, would you like to tell me what you have been thinking might come back, and how much detail feels helpful right now?',
        'Please do not cry because we have very strong palliative medicines.',
      ],
      correctAnswer:
        'I have your biopsy results back today. Before I share them, would you like to tell me what you have been thinking might come back, and how much detail feels helpful right now?',
      explanation:
        'Applies SPIKES P (Perception) and I (Invitation) before K (Knowledge), giving the patient agency and gentle pacing.',
    },
    pairs: [
      {
        id: 'o7-d9-p1',
        biomedicalTerm: 'Histopathology biopsy result',
        patientLayPhrase:
          'Laboratory check of the tiny tissue sample under a microscope',
        gradedModalFrame:
          'Would you like to go through the main findings first, or pause and ask questions as we go?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p2',
        biomedicalTerm: 'Palliative symptom management',
        patientLayPhrase:
          'Active care focused on keeping you comfortable, calm, and supported at home',
        gradedModalFrame:
          'Palliative support works alongside your team so pain and nausea never go unmanaged.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p3',
        biomedicalTerm: 'Febrile neutropenia alert',
        patientLayPhrase:
          'A high temperature when chemotherapy temporarily lowers infection-fighting cells',
        gradedModalFrame:
          'Even a mild fever of 38°C or chills needs immediate hospital assessment the same hour.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p4',
        biomedicalTerm: 'Multidisciplinary tumour board',
        patientLayPhrase:
          'A team of cancer specialists reviewing your scans together to choose the safest plan',
        gradedModalFrame:
          'Who would you like to have with you at your next clinic review?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p5',
        biomedicalTerm: 'Syringe driver infusion',
        patientLayPhrase:
          'A small quiet battery pump giving steady tiny drops of comfort medicine under the skin all day',
        gradedModalFrame:
          'Using a gentle pump means you do not have to struggle swallowing tablets when feeling sick or tired.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p6',
        biomedicalTerm: 'Chemotherapy-induced mucositis',
        patientLayPhrase:
          'Tender ulcers or soreness lining the mouth and throat during treatment cycles',
        gradedModalFrame:
          'Gentle salt-and-bicarbonate mouth rinses and cool soft foods can keep eating much more comfortable.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p7',
        biomedicalTerm: 'Breakthrough analgesia',
        patientLayPhrase:
          'An extra fast-acting rescue dose of pain medicine for sudden spikes of pain between regular doses',
        gradedModalFrame:
          'Keeping track of how many rescue doses you need helps us fine-tune your background comfort plan.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p8',
        biomedicalTerm: 'Antiemetic prophylaxis',
        patientLayPhrase:
          'Anti-sickness medicine taken beforehand so nausea is prevented rather than chased later',
        gradedModalFrame:
          'Let us check which anti-sickness tablet worked best for you on your last cycle.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p9',
        biomedicalTerm: 'Adjuvant therapy',
        patientLayPhrase:
          'Extra protective treatment given after surgery to clear any microscopic cells left behind',
        gradedModalFrame:
          'Taking a few days to weigh the benefits and side effects with your family is completely welcome.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p10',
        biomedicalTerm: 'Advance care planning',
        patientLayPhrase:
          'Recording your personal wishes and priorities early so your family and care team always honour them',
        gradedModalFrame:
          'Whenever you feel ready, we can talk calmly about what matters most to you day to day.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d9-p11',
        biomedicalTerm: 'Lymphoedema care',
        patientLayPhrase:
          'Gentle swelling in an arm or leg when lymph fluid drains more slowly after node treatment',
        gradedModalFrame:
          'Protecting the skin from minor cuts and seeing our specialist nurse early keeps swelling well controlled.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d9-p12',
        biomedicalTerm: 'Caregiver respite support',
        patientLayPhrase:
          'Planned short breaks where trained carers step in so loving family members can rest and recharge',
        gradedModalFrame:
          'Accepting respite care is not giving up — it helps you stay strong enough to keep caring safely.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d10',
    orderIndex: 10,
    specialtyTitle: 'Mental Health & Stress Support',
    clinicalScope:
      'Low mood, insomnia, anxiety counselling, antidepressant expectations & safety.',
    linkedModules: ['O4', 'O6'],
    pharmacologySafetyRule:
      'Document psychotropic starts and tapers with exact milligram steps (e.g., sertraline 50 mg once daily in the morning, reviewing after 2 weeks) and advise against abrupt discontinuation to prevent withdrawal symptoms.',
    quickQuizCheck: {
      question:
        'A stressed patient worries that starting an SSRI tablet means "being hooked for life". Which response exemplifies Grade B+ collaborative counselling?',
      options: [
        'SSRIs are non-addictive so you must stop believing myths and take them.',
        'It makes complete sense to check that before starting. These tablets are not addictive like sleeping pills; they gently support mood balance while talking therapy builds coping tools, and whenever you feel ready later we step them down slowly together.',
        'Do not worry at all, everyone feels better in three days.',
      ],
      correctAnswer:
        'It makes complete sense to check that before starting. These tablets are not addictive like sleeping pills; they gently support mood balance while talking therapy builds coping tools, and whenever you feel ready later we step them down slowly together.',
      explanation:
        'Validates the patient’s question without condescension, corrects the misconception gently, and sets realistic expectations.',
    },
    pairs: [
      {
        id: 'o7-d10-p1',
        biomedicalTerm: 'Somatic anxiety symptoms',
        patientLayPhrase:
          'Real physical signs of stress such as a racing heart or tight shoulders',
        gradedModalFrame:
          'Thank you for sharing how exhausting these past weeks have felt for you.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p2',
        biomedicalTerm: 'SSRI therapeutic latency',
        patientLayPhrase:
          'The two to four weeks mood tablets usually need before full benefit appears',
        gradedModalFrame:
          'We will check in after two weeks so you are never left managing side effects alone.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p3',
        biomedicalTerm: 'Cognitive behavioural therapy',
        patientLayPhrase:
          'Practical talking sessions that help break unhelpful worry and sleep cycles',
        gradedModalFrame:
          'How do you feel about combining talking support with gentle sleep routines?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p4',
        biomedicalTerm: 'Crisis safety plan',
        patientLayPhrase:
          'Clear numbers and people you can reach at any hour if thoughts feel overwhelming',
        gradedModalFrame:
          'You do not have to carry this by yourself — let us note your trusted contacts together.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p5',
        biomedicalTerm: 'Sleep hygiene routine',
        patientLayPhrase:
          'Simple wind-down habits — steady wake times, dim lights, and screen-free evenings — that cue natural sleep',
        gradedModalFrame:
          'Which one evening habit feels easiest for you to test out over the next week?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p6',
        biomedicalTerm: 'Anhedonia',
        patientLayPhrase:
          'Losing the spark or enjoyment in hobbies and family time that you normally love',
        gradedModalFrame:
          'Starting with one brief ten-minute pleasant activity a day can gently rebuild momentum.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p7',
        biomedicalTerm: 'Discontinuation tapering',
        patientLayPhrase:
          'Reducing mood medication slowly in planned steps with your doctor rather than stopping overnight',
        gradedModalFrame:
          'Stepping down gradually keeps dizzy zaps and sudden sleep upset away.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p8',
        biomedicalTerm: 'Panic attack hyperventilation',
        patientLayPhrase:
          'Fast shallow breathing during sudden fear that makes fingers tingle and chests feel tight',
        gradedModalFrame:
          'Slowing your out-breath gently for four seconds can signal your nervous system that you are safe.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p9',
        biomedicalTerm: 'Occupational burnout',
        patientLayPhrase:
          'Deep emotional and physical exhaustion after prolonged high work pressure with too little recovery',
        gradedModalFrame:
          'Would a brief medical recovery certificate give you breathing space to reset safely?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p10',
        biomedicalTerm: 'Grief reaction',
        patientLayPhrase:
          'Natural waves of sadness, numbness, or poor sleep while adjusting after a painful loss',
        gradedModalFrame:
          'There is no strict timetable for grieving, and bereavement support is here whenever you wish.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d10-p11',
        biomedicalTerm: 'Alcohol dependence screening',
        patientLayPhrase:
          'A non-judgmental check on how drinking habits may be affecting sleep, mood, or liver health',
        gradedModalFrame:
          'Thank you for being open with me — cutting down safely with support is far easier than going it alone.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d10-p12',
        biomedicalTerm: 'Mindfulness grounding exercise',
        patientLayPhrase:
          'A brief breathing and five-senses anchor to pull racing thoughts back into the present moment',
        gradedModalFrame:
          'Many people find practising a two-minute grounding breath before bed eases midnight worry.',
        speakerGender: 'male',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d11',
    orderIndex: 11,
    specialtyTitle: 'Peri-Operative & Wound Care',
    clinicalScope:
      'Pre-op fasting, consent explanations, surgical site infection checks & dressings.',
    linkedModules: ['O2', 'O5', 'O6'],
    pharmacologySafetyRule:
      'Document surgical antibiotic prophylaxis with exact timing and allergy status (e.g., cefazolin 2 g IV within 60 minutes prior to incision; penicillin allergy verified) and write wound dressing change frequency in plain calendar days.',
    quickQuizCheck: {
      question:
        'A patient being discharged after abdominal surgery asks what signs of wound infection to look for. Which wording meets OET Lay Register standards?',
      options: [
        'Return if you notice spreading erythema, purulent exudate, or pyrexia.',
        'Please contact us the same day if redness spreads beyond the stitches, the cut feels hot or throbbing, cloudy or smelly fluid leaks out, or you develop a fever.',
        'Never remove the dressing and take analgesia t.d.s.',
      ],
      correctAnswer:
        'Please contact us the same day if redness spreads beyond the stitches, the cut feels hot or throbbing, cloudy or smelly fluid leaks out, or you develop a fever.',
      explanation:
        'Replaces erythema, exudate, and pyrexia with unmistakable sensory observations any patient or carer can act on immediately.',
    },
    pairs: [
      {
        id: 'o7-d11-p1',
        biomedicalTerm: 'Pre-operative nil by mouth',
        patientLayPhrase:
          'Keeping your stomach empty before anaesthetic so your lungs stay protected',
        gradedModalFrame:
          'You may take small sips of plain water until two hours before arrival unless told otherwise.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p2',
        biomedicalTerm: 'Surgical site erythema & exudate',
        patientLayPhrase:
          'Spreading redness, warmth, or cloudy fluid leaking from the healing cut',
        gradedModalFrame:
          'Keeping the dressing clean and dry for 48 hours helps the wound seal neatly.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p3',
        biomedicalTerm: 'Analgesic multimodal plan',
        patientLayPhrase:
          'Layering safe pain relief at regular intervals before discomfort builds up',
        gradedModalFrame:
          'Staying ahead of soreness makes it much easier to breathe deeply and move gently.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p4',
        biomedicalTerm: 'Informed procedural consent',
        patientLayPhrase:
          'Talking through benefits, risks, and alternatives so you can decide freely',
        gradedModalFrame:
          'Before you sign anything, what part of the recovery feels least clear right now?',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p5',
        biomedicalTerm: 'Wound dehiscence',
        patientLayPhrase:
          'Edges of a healing surgical cut separating or opening apart slightly',
        gradedModalFrame:
          'Supporting your tummy gently with a small pillow when coughing protects the stitches while they heal.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p6',
        biomedicalTerm: 'Incentive spirometry & deep breathing',
        patientLayPhrase:
          'Simple slow deep-breath exercises after surgery to keep the bases of your lungs fully open',
        gradedModalFrame:
          'Taking five slow deep breaths every hour while awake lowers the chance of a post-op chest infection.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p7',
        biomedicalTerm: 'Absorbable subcuticular sutures',
        patientLayPhrase:
          'Dissolving stitches tucked neatly beneath the skin so they do not need to be pulled out later',
        gradedModalFrame:
          'The paper strips over the cut usually curl and fall off on their own after about seven to ten days.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p8',
        biomedicalTerm: 'Post-operative ileus',
        patientLayPhrase:
          'Temporary sleepiness of the bowel for a day or two after abdominal surgery',
        gradedModalFrame:
          'Gentle short walks along the corridor and small sips of water help wake your digestion back up.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p9',
        biomedicalTerm: 'Stoma pouch care',
        patientLayPhrase:
          'Caring for the soft pink opening on your tummy and fitting a clean, leak-free collection bag',
        gradedModalFrame:
          'Our stoma nurse will practise changing the bag alongside you until you feel completely confident.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p10',
        biomedicalTerm: 'Venous leg ulcer compression',
        patientLayPhrase:
          'Measured firm bandaging that helps sluggish leg veins push fluid upward so the skin sore can heal',
        gradedModalFrame:
          'Elevating your legs when seated and attending weekly nurse dressing checks speeds healing greatly.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d11-p11',
        biomedicalTerm: 'Seroma collection',
        patientLayPhrase:
          'A harmless pocket of clear healing fluid pooling under the skin near a recent operation',
        gradedModalFrame:
          'Most small fluid pockets reabsorb naturally, though we will check it if it becomes tight or red.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d11-p12',
        biomedicalTerm: 'Enhanced recovery after surgery',
        patientLayPhrase:
          'Early safe eating, pain control, and gentle walking designed to help you get home stronger and sooner',
        gradedModalFrame:
          'Sitting out in the chair for your first meal today is a great early milestone toward going home.',
        speakerGender: 'female',
      },
    ],
  }),

  makeDossier({
    id: 'o7-d12',
    orderIndex: 12,
    specialtyTitle: 'Polypharmacy & Geriatric Continuity',
    clinicalScope:
      'Falls prevention, Webster/blister packs, deprescribing & carer handovers.',
    linkedModules: ['O5', 'O6'],
    pharmacologySafetyRule:
      'List reconciled geriatric medications with exact generic name, dose, route, and plain frequency (e.g., amlodipine 5 mg orally once daily; cease amitriptyline 25 mg at night due to falls risk) and state clearly which medicines were stopped vs. continued.',
    quickQuizCheck: {
      question:
        'An 82-year-old patient feels dizzy on standing after starting a new blood pressure tablet. Which nurse phrasing matches Grade B+ clinical communication?',
      options: [
        'You have orthostatic hypotension so you must ambulate slowly and obey falls rules.',
        'Standing up quickly can cause a brief dip in blood pressure that makes you feel light-headed. Pausing on the edge of the bed for thirty seconds before standing, and letting us review your tablets with your doctor, would keep you much steadier.',
        'Do not worry, dizziness is normal in older patients.',
      ],
      correctAnswer:
        'Standing up quickly can cause a brief dip in blood pressure that makes you feel light-headed. Pausing on the edge of the bed for thirty seconds before standing, and letting us review your tablets with your doctor, would keep you much steadier.',
      explanation:
        'Explains postural blood pressure drop plainly, gives an actionable 30-second pause tip, and pairs it with collaborative medication review.',
    },
    pairs: [
      {
        id: 'o7-d12-p1',
        biomedicalTerm: 'Orthostatic hypotension',
        patientLayPhrase:
          'A brief drop in blood pressure causing light-headedness when standing up quickly',
        gradedModalFrame:
          'Sitting on the edge of the bed for thirty seconds before standing can steady your balance.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p2',
        biomedicalTerm: 'Medication reconciliation',
        patientLayPhrase:
          'Checking every tablet and supplement together so nothing clashes or doubles up',
        gradedModalFrame:
          'Would a weekly pharmacy blister pack make morning and evening tablets simpler to track?',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p3',
        biomedicalTerm: 'Anticholinergic burden',
        patientLayPhrase:
          'Side effects from certain older tablets that can cause dry mouth or muddled thinking',
        gradedModalFrame:
          'Reviewing one tablet at a time with your GP could keep your mind sharper and steadier.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p4',
        biomedicalTerm: 'Home falls-hazard audit',
        patientLayPhrase:
          'Checking loose rugs, dim hallways, and bathroom rails to keep home movement safe',
        gradedModalFrame:
          'With your permission, an occupational therapist can visit and suggest simple adjustments.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p5',
        biomedicalTerm: 'Hypoactive delirium',
        patientLayPhrase:
          'Sudden unusual sleepiness, quietness, or confusion triggered by an infection, constipation, or tablet change',
        gradedModalFrame:
          'Treating the underlying trigger and keeping familiar glasses, hearing aids, and voices nearby helps thinking clear.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p6',
        biomedicalTerm: 'Structured deprescribing',
        patientLayPhrase:
          'Carefully stopping tablets that no longer help or now carry more side effects than benefit',
        gradedModalFrame:
          'We only reduce one medicine at a time and check how you feel before making any further changes.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p7',
        biomedicalTerm: 'Dosette / Webster blister pack',
        patientLayPhrase:
          'A pharmacist-sealed weekly calendar tray grouping morning, noon, and evening tablets cleanly',
        gradedModalFrame:
          'Many families find that sealed trays take away the daily worry of wondering whether a dose was missed.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p8',
        biomedicalTerm: 'Pressure injury prevention',
        patientLayPhrase:
          'Protecting bony areas like heels and tailbone from skin breakdown by shifting position regularly',
        gradedModalFrame:
          'Using a pressure-relieving cushion and checking skin redness daily helps prevent painful sores.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p9',
        biomedicalTerm: 'Sarcopenia & balance training',
        patientLayPhrase:
          'Age-related muscle thinning that responds really well to gentle seated and standing strength exercises',
        gradedModalFrame:
          'Adding extra protein at meals and ten minutes of gentle leg exercises can steadily rebuild confidence.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p10',
        biomedicalTerm: 'Personal alarm pendant',
        patientLayPhrase:
          'A lightweight wearable button that summons help immediately if a slip occurs at home',
        gradedModalFrame:
          'Wearing a pendant gives you independence at home while giving your children real peace of mind.',
        speakerGender: 'male',
      },
      {
        id: 'o7-d12-p11',
        biomedicalTerm: 'Urge urinary incontinence',
        patientLayPhrase:
          'A sudden strong urge to reach the toilet quickly, which can increase night-time trips and slips',
        gradedModalFrame:
          'Cutting back on evening tea and using a soft hallway night-light can reduce hurried night-time walks.',
        speakerGender: 'female',
      },
      {
        id: 'o7-d12-p12',
        biomedicalTerm: 'Multidisciplinary discharge summary',
        patientLayPhrase:
          'A clear shared handover joining your hospital doctor, pharmacist, GP, and community nurse on one plan',
        gradedModalFrame:
          'We will send a copy to your GP today and give you a plain printed summary to keep by the phone.',
        speakerGender: 'male',
      },
    ],
  }),
];

/* ============================================================================
 * PART 2 — O8-M1: 12-Family Clinical Error-Genome Diagnostic Baseline Drills
 * ========================================================================== */

export const OET_DIAGNOSTIC_BASELINE_DRILLS: OetRecallQueueItem[] = [
  {
    id: 'diag-eg-01',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-01',
    errorGenomeTag: 'eg_oet_01_jargon_leakage',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-01] You are explaining "exertional dyspnoea and peripheral pitting oedema" to a 68-year-old patient in clinic. Which phrasing avoids biomedical jargon leakage?',
    options: [
      'You have exertional dyspnoea with pitting oedema so we need diuresis.',
      'You have been getting short of breath when walking and noticing fluid swelling around your ankles.',
      'Your bilateral lower-limb oedema requires loop diuretic titration b.d.',
      'Do not worry about your dyspnoea — take your tablets and it will vanish.',
    ],
    correctAnswer:
      'You have been getting short of breath when walking and noticing fluid swelling around your ankles.',
    explanation:
      'Translating biomedical terms into concrete everyday sensations scores high on Appropriateness of Language and Information Giving (E2).',
    sourceLessonTitle: 'O6-L4 · Lay Register Translation & 20s Chunk-and-Check',
  },
  {
    id: 'diag-eg-02',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-02',
    errorGenomeTag: 'eg_oet_02_chronological_case_dump',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-02] When writing a referral letter from 5 multi-visit GP case notes, how should you organise body paragraphs to reach Grade B/A?',
    options: [
      'Copy each visit date in chronological diary order ("On 03/01... On 14/01... On 29/01...") so nothing is missed.',
      'Paste the raw bullet points directly from the case-note sheet under Date headings.',
      'Synthesise and group relevant facts thematically by clinical problem, omitting irrelevant distractors and resolved normal findings.',
      'Include the patient’s entire childhood history and hobbies so the letter reaches 260 words.',
    ],
    correctAnswer:
      'Synthesise and group relevant facts thematically by clinical problem, omitting irrelevant distractors and resolved normal findings.',
    explanation:
      'OET Writing rewards subtraction-first selection and problem-grouped prose within 180–200 body words; diary copying caps Organisation & Conciseness.',
    sourceLessonTitle: 'O5-L9 · Multi-Visit Chronic Case Synthesis',
  },
  {
    id: 'diag-eg-03',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-03',
    errorGenomeTag: 'eg_oet_03_buried_letter_purpose',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-03] What happens to your OET Writing scaled score if you bury the main reason for writing in the final paragraph instead of Paragraph 1?',
    options: [
      'Nothing — high Grammar and Vocabulary scores still lift the letter to 400 (Grade B).',
      'Purpose falls to 0–1/3, enforcing OET’s non-compensatory ceiling of 340 (Grade C+) regardless of strong grammar.',
      'Only Organisation loses half a mark while Content compensates.',
      'It only matters in urgent ED transfer letters, not routine referrals.',
    ],
    correctAnswer:
      'Purpose falls to 0–1/3, enforcing OET’s non-compensatory ceiling of 340 (Grade C+) regardless of strong grammar.',
    explanation:
      'In OET Writing, Purpose (0–3) must be immediately clear in Paragraph 1; a Purpose score below 2 caps the letter at 340 (C+).',
    sourceLessonTitle: 'O5-L1 · Paragraph-1 Clinical Purpose Architecture',
  },
  {
    id: 'diag-eg-04',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-04',
    errorGenomeTag: 'eg_oet_04_direct_imperative_advice',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-04] A patient with Stage 2 hypertension is reluctant to cut back on salty takeaways. Which wording shifts from OPD imperative commands to collaborative Grade B+ modals?',
    options: [
      'You must stop eating takeaway food immediately and obey your diet plan.',
      'Do not fail to restrict sodium or your kidneys will shut down.',
      'Cutting back gently on salty takeaways can make a real difference to your blood pressure — how would you feel about choosing one weekday meal to swap first?',
      'Stop complaining about salt and follow my instructions strictly.',
    ],
    correctAnswer:
      'Cutting back gently on salty takeaways can make a real difference to your blood pressure — how would you feel about choosing one weekday meal to swap first?',
    explanation:
      'Respects patient autonomy (A3/A4) with collaborative modals and a realistic shared first step instead of paternalistic orders.',
    sourceLessonTitle: 'O6-L6 · OARS Motivational Interviewing & Graded Modals',
  },
  {
    id: 'diag-eg-05',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-05',
    errorGenomeTag: 'eg_oet_05_compound_leading_questions',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-05] Which clinical history question obeys Calgary-Cambridge D3 (avoiding compound barrages and leading tags)?',
    options: [
      'You have been taking your blood pressure tablets every morning, haven’t you?',
      'Do you have fever or nausea or vomiting or headache or blurred vision?',
      'You don’t still smoke cigarettes, do you?',
      'Could you tell me a little more about how the chest tightness feels when it starts?',
    ],
    correctAnswer:
      'Could you tell me a little more about how the chest tightness feels when it starts?',
    explanation:
      'Single-stem open questions invite accurate patient narratives without forcing biased yes/no answers or overwhelming the patient.',
    sourceLessonTitle: 'O6-L2 · Open-to-Closed Question Cone & D3 Repair',
  },
  {
    id: 'diag-eg-06',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-06',
    errorGenomeTag: 'eg_oet_06_robotic_empathy_template',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-06] A patient says, "My sister had breast cancer, so I haven’t slept since finding this lump." Which response shows genuine cue-specific empathy (A2/B2)?',
    options: [
      'I completely understand exactly how you feel, so calm down and do not worry at all.',
      'Everything will be 100% fine, there is nothing to worry about.',
      'After watching your sister go through cancer, it is completely understandable that finding this lump has left you anxious and unable to sleep. What has been worrying you most?',
      'We will book an ultrasound — let us move straight to your past medical history.',
    ],
    correctAnswer:
      'After watching your sister go through cancer, it is completely understandable that finding this lump has left you anxious and unable to sleep. What has been worrying you most?',
    explanation:
      'Mirrors the exact emotional cue ("sister", "unable to sleep") and validates it before gently exploring the patient’s primary fear.',
    sourceLessonTitle: 'O6-L3 · Cue-Triggered ICE Exploration & Empathy',
  },
  {
    id: 'diag-eg-07',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-07',
    errorGenomeTag: 'eg_oet_07_info_dump_no_chunk_check',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-07] How do you apply Calgary-Cambridge E2/E3 ("Chunk and Check") when teaching inhaler spacer technique?',
    options: [
      'Deliver all eight steps in one uninterrupted 90-second monologue so you finish within 5 minutes.',
      'Explain two to three clear steps in plain language, pause to ask "Does that make sense so far?", and invite the patient to talk or show the steps back in their own words.',
      'Hand the patient a technical pharmacy leaflet without explaining it aloud.',
      'Ask only "You understand everything, right?" at the very end of the role-play.',
    ],
    correctAnswer:
      'Explain two to three clear steps in plain language, pause to ask "Does that make sense so far?", and invite the patient to talk or show the steps back in their own words.',
    explanation:
      'Short 20-second chunks followed by genuine comprehension checks and teach-back prevent cognitive overload.',
    sourceLessonTitle: 'O6-L5 · Inhaler, Insulin & Medication Teach-Back',
  },
  {
    id: 'diag-eg-08',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-08',
    errorGenomeTag: 'eg_oet_08_tense_shift_timeline',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-08] Which clinical letter sentence accurately distinguishes a completed past hospital event from an ongoing symptom?',
    options: [
      'Mr. Khan has been admitted yesterday and is having ankle swelling since three weeks.',
      'Although he was diagnosed since 2022, but his symptoms worsened yesterday.',
      'Mr. Khan was admitted yesterday and has been experiencing progressive ankle swelling for three weeks.',
      'Mr. Khan was having chest tightness since last Tuesday when he arrived.',
    ],
    correctAnswer:
      'Mr. Khan was admitted yesterday and has been experiencing progressive ankle swelling for three weeks.',
    explanation:
      'Pairs simple past ("was admitted yesterday") for finished past dates with present perfect continuous + "for" for ongoing duration.',
    sourceLessonTitle: 'O5-L7 · Clinical Timeline Tenses & Nominalization',
  },
  {
    id: 'diag-eg-09',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-09',
    errorGenomeTag: 'eg_oet_09_drug_dosage_si_orthography',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-09] Which medication entry is 100% free of Joint Commission unsafe abbreviations and decimal hazards?',
    options: [
      'Digoxin .25 mg q.d. and warfarin 5.0 mg nocte',
      'Insulin aspart 6 u subcutaneously before meals',
      'Warfarin 5 mg orally once daily and digoxin 0.25 mg orally once daily',
      'Morphine 10.0mg q.o.d. PRN',
    ],
    correctAnswer:
      'Warfarin 5 mg orally once daily and digoxin 0.25 mg orally once daily',
    explanation:
      'Uses leading zero (0.25 mg), avoids trailing zero (5 mg not 5.0 mg), spaces SI units cleanly, and writes "once daily" instead of q.d.',
    sourceLessonTitle: 'O5-L8 · Pharmacology, SI Units & Safe Abbreviation Style',
  },
  {
    id: 'diag-eg-10',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-10',
    errorGenomeTag: 'eg_oet_10_part_a_overreading_pace',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-10] In OET Reading Part A (20 questions across Texts A–D in 15 minutes), which strategy prevents running out of time AND losing marks on verbatim rules?',
    options: [
      'Read all four texts carefully word-for-word for 8 minutes before looking at Question 1.',
      'Paraphrase short answers in your own synonyms so you sound more academic.',
      'Map the 4 text titles/formats in 45 seconds, route each question directly to its target text, and copy the exact verbatim spelling/form from the passage.',
      'Abbreviate long clinical words in gaps to save writing time.',
    ],
    correctAnswer:
      'Map the 4 text titles/formats in 45 seconds, route each question directly to its target text, and copy the exact verbatim spelling/form from the passage.',
    explanation:
      'Header-mapping + direct lookup keeps pace under 45 seconds/item, and exact verbatim copying preserves Part A’s strict zero-inflection scoring rule.',
    sourceLessonTitle: 'O2-L1 · 45-Second Text Header Mapping & Speed Routing',
  },
  {
    id: 'diag-eg-11',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-11',
    errorGenomeTag: 'eg_oet_11_listening_distractor_latch',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-11] During Listening Part A, a patient says: "I thought it was ibuprofen that upset my stomach, actually no — that was last year; it’s the naproxen I started on Monday." What should you write in the current trigger gap?',
    options: [
      'ibuprofen',
      'ibuprofen and naproxen',
      'naproxen',
      'stomach tablets',
    ],
    correctAnswer: 'naproxen',
    explanation:
      'Listening Part A constantly plants pre-correction distractors ("actually no..."). Always listen past self-correction pivots before locking in your answer.',
    sourceLessonTitle: 'O4-L2 · Pre-Correction Distractor Latch Defence',
  },
  {
    id: 'diag-eg-12',
    lessonId: 'o8-m1',
    itemKey: 'baseline-eg-12',
    errorGenomeTag: 'eg_oet_12_stance_reference_trap',
    intervalIndex: 0,
    intervalDays: 1,
    nextDueAt: '2026-01-01T00:00:00.000Z',
    lastReviewedAt: null,
    mastered: false,
    isDueNow: true,
    question:
      '[EG-OET-12] In a Reading Part C clinical article, the writer states: "Proponents hail rapid home testing as transformative; nevertheless, early audits suggest false reassurance often delays specialist care." What is the WRITER’s stance?',
    options: [
      'Unreservedly enthusiastic that home testing transforms outcomes.',
      'Cautiously sceptical because early audits show false reassurance can delay specialist care.',
      'Certain that home testing should be banned immediately worldwide.',
      'Neutral with no evaluative signal in the sentence.',
    ],
    correctAnswer:
      'Cautiously sceptical because early audits show false reassurance can delay specialist care.',
    explanation:
      'Distinguishing attributed views ("Proponents hail...") from the writer’s contrastive pivot ("nevertheless, early audits suggest...") is the core of EG-OET-12.',
    sourceLessonTitle: 'O3-L4 · Hedged Stance & Attributed Views in Part C',
  },
];

/* ============================================================================
 * PART 3 — Shared & Dedicated Capstone Papers for O8-M2 .. O8-M6
 * ========================================================================== */

const SHARED_FULL_MOCK_LISTENING: OetListeningStudioStage = {
  kind: 'listening',
  title: 'OET Listening Sub-Test — Parts A, B & C (ONCE ONLY Audio)',
  instructions:
    'Official OET Listening is played ONCE ONLY across all 12 professions. Capture exact words from the recording in Part A (watch for pre-correction pivots) and select the best option (A, B, or C) in Parts B and C.',
  passThresholdPct: 70,
  singlePlayEnforced: true,
  extracts: [
    {
      id: 'o8-list-ext-a',
      part: 'A',
      title: 'Part A · Consultation Extract — Persistent Fatigue & Palpitations',
      clinicalSettingLabel: 'General Practice Outpatient Clinic',
      prepSeconds: 20,
      turns: [
        {
          speaker: 'Dr. Nair',
          roleLabel: 'General Practitioner',
          gender: 'female',
          text: 'Good morning, Mr. Siddiqui. Thank you for coming in today. Could you tell me what has been troubling you most over the past few weeks?',
        },
        {
          speaker: 'Mr. Siddiqui',
          roleLabel: 'Patient (51, school librarian)',
          gender: 'male',
          text: 'Well Doctor, for the last six weeks I have felt completely drained, and my heart suddenly races even when I am just sitting at the desk. At first I blamed my morning espresso, actually no — I cut coffee out completely three weeks ago and the racing heart still happens.',
        },
        {
          speaker: 'Dr. Nair',
          roleLabel: 'General Practitioner',
          gender: 'female',
          text: 'That is really helpful to know. Have you noticed any other changes alongside the racing heart and tiredness, such as weight changes or difficulty sleeping?',
        },
        {
          speaker: 'Mr. Siddiqui',
          roleLabel: 'Patient',
          gender: 'male',
          text: 'Yes, my appetite is actually huge, yet I have lost nearly five kilograms since January. My hands also have a fine tremor when I hold a teacup, and I get drenched in sweat even when my wife says the bedroom is freezing.',
        },
        {
          speaker: 'Dr. Nair',
          roleLabel: 'General Practitioner',
          gender: 'female',
          text: 'Any eye discomfort, grittiness, or neck tightness at all?',
        },
        {
          speaker: 'Mr. Siddiqui',
          roleLabel: 'Patient',
          gender: 'male',
          text: 'My eyes feel dry and gritty every afternoon, though I have not had any double vision. Oh, and my older sister takes medication for an overactive thyroid, though my father only has high blood pressure.',
        },
        {
          speaker: 'Dr. Nair',
          roleLabel: 'General Practitioner',
          gender: 'female',
          text: 'Thank you. Today I would like to arrange a fasting thyroid blood panel and an electrocardiogram, and start a gentle beta-blocker called propranolol to steady your heartbeat until the lab results return on Thursday.',
        },
      ],
    },
    {
      id: 'o8-list-ext-b',
      part: 'B',
      title: 'Part B · Workplace Handover — Post-Operative Ward Escalation',
      clinicalSettingLabel: 'Surgical Ward Shift Handover',
      prepSeconds: 15,
      turns: [
        {
          speaker: 'Nurse Hannah',
          roleLabel: 'Outgoing Day Nurse',
          gender: 'female',
          text: 'Before I finish handover on Bed 6, Mrs. Gallagher is day two after bowel surgery. Her wound looks clean and dry, and she finally tolerated sips of water this morning.',
        },
        {
          speaker: 'Nurse Daniel',
          roleLabel: 'Incoming Night Nurse',
          gender: 'male',
          text: 'Great — is she stable for routine four-hourly observations overnight?',
        },
        {
          speaker: 'Nurse Hannah',
          roleLabel: 'Outgoing Day Nurse',
          gender: 'female',
          text: 'Not quite. Her urine output dropped to fifteen millilitres over the last two hours despite the maintenance drip, and her pulse crept up to 108. The surgical registrar asked for hourly urine monitoring and a repeat venous lactate if output stays under thirty millilitres next hour.',
        },
      ],
    },
    {
      id: 'o8-list-ext-c',
      part: 'C',
      title: 'Part C · Clinical Interview — Pharmacist-Led Discharge Reconciliation',
      clinicalSettingLabel: 'Hospital Quality & Safety Podcast',
      prepSeconds: 20,
      turns: [
        {
          speaker: 'Interviewer',
          roleLabel: 'Clinical Podcast Host',
          gender: 'male',
          text: 'Dr. Brooks, many hospitals introduced automated digital discharge summaries hoping to wipe out medication errors. Did your multi-site audit confirm that software alone solved the problem?',
        },
        {
          speaker: 'Dr. Brooks',
          roleLabel: 'Lead Clinical Pharmacist',
          gender: 'female',
          text: 'Software definitely reduced illegible handwriting, which was welcome. However, what surprised our team was that nearly a third of readmitted older adults were still taking a medicine the hospital had intended to stop — simply because nobody walked through the changes face-to-face with the patient or their carer before they left the ward.',
        },
        {
          speaker: 'Interviewer',
          roleLabel: 'Clinical Podcast Host',
          gender: 'male',
          text: 'So where should busy hospitals focus limited staffing budgets first?',
        },
        {
          speaker: 'Dr. Brooks',
          roleLabel: 'Lead Clinical Pharmacist',
          gender: 'female',
          text: 'Rather than purchasing costlier software upgrades, embedding a ten-minute structured teach-back conversation with a clinical pharmacist on the day of discharge cut preventable thirty-day drug readmissions almost in half.',
        },
      ],
    },
  ],
  questions: [
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-1',
      extractId: 'o8-list-ext-a',
      questionNumber: 1,
      sectionHeading: 'Presenting History',
      notePrefix: 'Duration of fatigue and racing heart: ',
      noteSuffix: '.',
      maxWords: 3,
      acceptedAnswers: ['six weeks', '6 weeks'],
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      explanation: 'Mr. Siddiqui states "for the last six weeks I have felt completely drained".',
    },
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-2',
      extractId: 'o8-list-ext-a',
      questionNumber: 2,
      sectionHeading: 'Weight & Neurological Signs',
      notePrefix: 'Unintentional weight loss since January despite large appetite: nearly ',
      noteSuffix: '.',
      maxWords: 3,
      acceptedAnswers: ['five kilograms', '5 kilograms', '5 kg', 'five kg'],
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'The patient reports losing "nearly five kilograms since January".',
    },
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-3',
      extractId: 'o8-list-ext-a',
      questionNumber: 3,
      sectionHeading: 'Weight & Neurological Signs',
      notePrefix: 'Hands exhibit a fine ',
      noteSuffix: ' when holding a teacup.',
      maxWords: 2,
      acceptedAnswers: ['tremor'],
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      explanation: 'He specifically reports "a fine tremor when I hold a teacup".',
    },
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-4',
      extractId: 'o8-list-ext-a',
      questionNumber: 4,
      sectionHeading: 'Eye & Family History',
      notePrefix: 'Relevant family endocrine history: older sister treated for an ',
      noteSuffix: '.',
      maxWords: 3,
      acceptedAnswers: ['overactive thyroid'],
      distractorPreCorrectionTrap: 'high blood pressure',
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      explanation:
        'His older sister takes medication for an "overactive thyroid" (high blood pressure is his father’s history, a distractor).',
    },
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-5',
      extractId: 'o8-list-ext-a',
      questionNumber: 5,
      sectionHeading: 'Initial Management Plan',
      notePrefix: 'Investigations booked: thyroid blood panel and an ',
      noteSuffix: '.',
      maxWords: 2,
      acceptedAnswers: ['electrocardiogram', 'ecg'],
      spellingBucket: 'compound_or_hyphen',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Dr. Nair orders a fasting thyroid blood panel and an "electrocardiogram".',
    },
    {
      kind: 'part_a_note_gap',
      id: 'o8-lq-6',
      extractId: 'o8-list-ext-a',
      questionNumber: 6,
      sectionHeading: 'Initial Management Plan',
      notePrefix: 'Interim heart-rate control medication started today: ',
      noteSuffix: '.',
      maxWords: 2,
      acceptedAnswers: ['propranolol'],
      spellingBucket: 'pharmacology_suffix',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Dr. Nair starts "propranolol" to steady his heartbeat until Thursday’s lab review.',
    },
    {
      kind: 'part_bc_mcq',
      id: 'o8-lq-7',
      part: 'B',
      extractId: 'o8-list-ext-b',
      questionNumber: 7,
      stem: 'Why does the outgoing nurse advise against routine four-hourly observations for Mrs. Gallagher?',
      options: [
        'Her surgical wound has started leaking cloudy fluid.',
        'Her urine output has fallen while her heart rate has climbed.',
        'She has been unable to tolerate oral sips of water.',
      ],
      correctAnswer:
        'Her urine output has fallen while her heart rate has climbed.',
      distractorTrapNote:
        'Her wound is clean and dry and she tolerated sips of water; the concern is oliguria (15 mL/2 h) plus tachycardia (HR 108).',
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      explanation:
        'Nurse Hannah notes urine output fell to 15 mL over 2 hours and pulse rose to 108, requiring hourly urine monitoring.',
    },
    {
      kind: 'part_bc_mcq',
      id: 'o8-lq-8',
      part: 'B',
      extractId: 'o8-list-ext-b',
      questionNumber: 8,
      stem: 'What action did the surgical registrar specify if Mrs. Gallagher’s urine output remains below 30 mL next hour?',
      options: [
        'Stop her intravenous maintenance drip immediately.',
        'Order a repeat venous lactate blood test.',
        'Transfer her back to the operating theatre overnight.',
      ],
      correctAnswer: 'Order a repeat venous lactate blood test.',
      distractorTrapNote:
        'Neither stopping IV fluids nor immediate theatre transfer was requested.',
      errorGenomeId: 'eg_oet_11_listening_distractor_latch',
      explanation:
        'The registrar requested hourly urine checks plus a repeat venous lactate if output stays under 30 mL.',
    },
    {
      kind: 'part_bc_mcq',
      id: 'o8-lq-9',
      part: 'C',
      extractId: 'o8-list-ext-c',
      questionNumber: 9,
      stem: 'What surprised Dr. Brooks most in the multi-site discharge audit?',
      options: [
        'Digital summaries failed to improve handwriting legibility.',
        'Nearly a third of readmitted older patients continued taking discontinued medicines due to absent face-to-face explanation.',
        'Pharmacists refused to use the hospital’s digital prescribing tools.',
      ],
      correctAnswer:
        'Nearly a third of readmitted older patients continued taking discontinued medicines due to absent face-to-face explanation.',
      distractorTrapNote:
        'Software did improve handwriting legibility; the gap was human discharge communication.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'Dr. Brooks contrasts digital handwriting gains against the surprising lack of face-to-face medication change walkthroughs.',
    },
    {
      kind: 'part_bc_mcq',
      id: 'o8-lq-10',
      part: 'C',
      extractId: 'o8-list-ext-c',
      questionNumber: 10,
      stem: 'What investment does Dr. Brooks recommend hospitals prioritise to reduce preventable 30-day drug readmissions?',
      options: [
        'Upgrading to more expensive automated discharge software.',
        'A structured ten-minute pharmacist teach-back conversation on discharge day.',
        'Sending postal reminder letters two weeks after discharge.',
      ],
      correctAnswer:
        'A structured ten-minute pharmacist teach-back conversation on discharge day.',
      distractorTrapNote:
        'She explicitly advises against costlier software upgrades as the primary fix.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'A ten-minute structured pharmacist teach-back on discharge day cut preventable 30-day drug readmissions nearly in half.',
    },
  ],
};

const SHARED_FULL_MOCK_READING_PART_A: OetReadingPartAStudioStage = {
  kind: 'reading_part_a',
  title: 'OET Reading Part A — Acute Chest Pain & Pulmonary Embolism (PE) Packet',
  instructions:
    'Map Texts A–D in 45 seconds, then locate answers directly. Copy exact verbatim spelling and word forms for short-answer and sentence-completion gaps (zero inflection changes).',
  timeLimitSeconds: 900,
  headerMapWarmupSeconds: 45,
  passThresholdPct: 75,
  clinicalTopic: 'Suspected Pulmonary Embolism — Risk Stratification & Anticoagulation',
  texts: [
    {
      id: 'A',
      title: 'Text A · Wells Clinical Probability Score for Pulmonary Embolism',
      format: 'triage_algorithm',
      clinicalSourceLabel: 'Acute Medical Unit Risk Stratification Card',
      paragraphs: [
        'Before ordering computed tomography pulmonary angiography (CTPA), clinicians must calculate the two-level Wells PE score to prevent unnecessary radiation exposure in low-risk patients.',
        'A total Wells score greater than 4 points classifies PE as likely, indicating immediate CTPA imaging or interim therapeutic anticoagulation if scanning is delayed beyond one hour.',
        'A score of 4 points or fewer classifies PE as unlikely; these patients require a quantitative D-dimer blood test rather than immediate CTPA.',
      ],
      structuredRows: [
        {
          label: 'Clinical signs of DVT (leg swelling and deep tenderness)',
          value: '3.0 points',
        },
        {
          label: 'Alternative diagnosis less likely than PE',
          value: '3.0 points',
        },
        {
          label: 'Heart rate exceeding 100 beats per minute',
          value: '1.5 points',
        },
        {
          label: 'Active malignancy treated within 6 months',
          value: '1.0 point',
        },
        {
          label: 'Haemoptysis (coughing up blood)',
          value: '1.0 point',
        },
      ],
    },
    {
      id: 'B',
      title: 'Text B · Interim & Confirmed PE Anticoagulation Dosing Table',
      format: 'drug_dosing_table',
      clinicalSourceLabel: 'Hospital Thrombosis Formulary 2026',
      paragraphs: [
        'For haemodynamically stable confirmed PE without severe renal impairment, direct oral anticoagulants (DOACs) are first-line therapy.',
        'In patients with creatinine clearance below 15 mL/min or active severe bleeding, avoid DOACs and seek urgent haematology advice for unfractionated heparin.',
      ],
      structuredRows: [
        {
          label: 'Apixaban (first-line DOAC)',
          value: '10 mg orally twice daily for 7 days, then 5 mg twice daily',
          alertNote: 'Do not use if creatinine clearance is below 15 mL/min',
        },
        {
          label: 'Rivaroxaban (alternative DOAC)',
          value: '15 mg orally twice daily with food for 21 days, then 20 mg once daily',
          alertNote: 'Must be taken with food to ensure reliable absorption',
        },
        {
          label: 'Low-molecular-weight heparin (enoxaparin)',
          value: '1.5 mg/kg subcutaneously once daily',
          alertNote: 'Preferred interim choice in pregnancy or active gastrointestinal malignancy',
        },
      ],
    },
    {
      id: 'C',
      title: 'Text C · Massive PE Haemodynamic Instability Protocol',
      format: 'protocol_prose',
      clinicalSourceLabel: 'Emergency Resuscitation Guideline',
      paragraphs: [
        'Massive (high-risk) PE is defined by sustained systolic blood pressure below 90 mmHg for at least 15 minutes or a pressure drop of 40 mmHg not attributable to arrhythmia or sepsis.',
        'Bedside transthoracic echocardiography should be performed rapidly to assess right ventricular strain when the patient is too unstable to transfer to the CT scanner.',
        'Systemic thrombolysis with intravenous alteplase is indicated for confirmed massive PE unless an absolute contraindication such as recent intracranial haemorrhage is present.',
      ],
    },
    {
      id: 'D',
      title: 'Text D · Patient Discharge Guide After Pulmonary Embolism',
      format: 'patient_leaflet',
      clinicalSourceLabel: 'Thrombosis Clinic Home Advice Sheet',
      paragraphs: [
        'Most patients take blood-thinning tablets for a minimum of three months after a first provoked blood clot in the lung so the body can safely dissolve the clot.',
        'Carry your anticoagulant alert card at all times and inform dentists or surgeons before any procedure. Avoid contact sports with high head-injury risk while taking blood thinners.',
        'Return immediately to the emergency department if you cough up blood, notice pink or red urine, pass black tarry stools, or experience sudden worsening shortness of breath.',
      ],
    },
  ],
  questions: [
    {
      id: 'o8-ra-1',
      questionNumber: 1,
      kind: 'text_matching',
      stem: 'Which text defines the blood pressure threshold for massive high-risk PE?',
      acceptedVerbatimAnswers: ['C'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'Massive (high-risk) PE is defined by sustained systolic blood pressure below 90 mmHg for at least 15 minutes',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text C defines sustained systolic blood pressure below 90 mmHg for massive PE.',
    },
    {
      id: 'o8-ra-2',
      questionNumber: 2,
      kind: 'text_matching',
      stem: 'Which text lists the point weights used to decide whether a D-dimer test is required?',
      acceptedVerbatimAnswers: ['A'],
      sourceTextId: 'A',
      verbatimProofQuote:
        'A score of 4 points or fewer classifies PE as unlikely; these patients require a quantitative D-dimer blood test rather than immediate CTPA.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A contains the Wells score points and D-dimer decision threshold.',
    },
    {
      id: 'o8-ra-3',
      questionNumber: 3,
      kind: 'text_matching',
      stem: 'Which text advises patients to avoid contact sports during treatment?',
      acceptedVerbatimAnswers: ['D'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'Avoid contact sports with high head-injury risk while taking blood thinners.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D gives patient lifestyle precautions including avoiding contact sports.',
    },
    {
      id: 'o8-ra-4',
      questionNumber: 4,
      kind: 'text_matching',
      stem: 'Which text specifies which oral anticoagulant must be taken with food?',
      acceptedVerbatimAnswers: ['B'],
      sourceTextId: 'B',
      verbatimProofQuote: 'Must be taken with food to ensure reliable absorption',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text B specifies that rivaroxaban must be taken with food.',
    },
    {
      id: 'o8-ra-5',
      questionNumber: 5,
      kind: 'short_answer',
      stem: 'How many points on the Wells score are awarded for clinical signs of DVT?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['3.0 points', '3 points', '3.0', '3'],
      sourceTextId: 'A',
      verbatimProofQuote: '3.0 points',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A awards 3.0 points for clinical signs of DVT.',
    },
    {
      id: 'o8-ra-6',
      questionNumber: 6,
      kind: 'short_answer',
      stem: 'For how many days is apixaban taken at 10 mg twice daily before stepping down?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['7 days', '7'],
      sourceTextId: 'B',
      verbatimProofQuote: '10 mg orally twice daily for 7 days, then 5 mg twice daily',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text B specifies 10 mg orally twice daily for 7 days.',
    },
    {
      id: 'o8-ra-7',
      questionNumber: 7,
      kind: 'short_answer',
      stem: 'Which intravenous drug is recommended for systemic thrombolysis in confirmed massive PE?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['alteplase', 'intravenous alteplase'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'Systemic thrombolysis with intravenous alteplase is indicated for confirmed massive PE',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text C specifies intravenous alteplase.',
    },
    {
      id: 'o8-ra-8',
      questionNumber: 8,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text B.',
      gapPrefix: 'Enoxaparin is the preferred interim choice in pregnancy or active ',
      gapSuffix: '.',
      maxWords: 3,
      acceptedVerbatimAnswers: ['gastrointestinal malignancy'],
      sourceTextId: 'B',
      verbatimProofQuote:
        'Preferred interim choice in pregnancy or active gastrointestinal malignancy',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text B lists pregnancy or active gastrointestinal malignancy.',
    },
    {
      id: 'o8-ra-9',
      questionNumber: 9,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text C.',
      gapPrefix: 'Bedside echocardiography is used to assess ',
      gapSuffix: ' when the patient is too unstable for CT transfer.',
      maxWords: 3,
      acceptedVerbatimAnswers: ['right ventricular strain'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'Bedside transthoracic echocardiography should be performed rapidly to assess right ventricular strain',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text C explicitly states "to assess right ventricular strain".',
    },
    {
      id: 'o8-ra-10',
      questionNumber: 10,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text D.',
      gapPrefix: 'After a first provoked lung clot, blood thinners are typically taken for at least ',
      gapSuffix: '.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['three months', '3 months'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'Most patients take blood-thinning tablets for a minimum of three months after a first provoked blood clot in the lung',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D states "a minimum of three months".',
    },
  ],
};

const SHARED_FULL_MOCK_READING_PARTS_BC: OetReadingPartsBCStudioStage = {
  kind: 'reading_parts_bc',
  title: 'OET Reading Parts B & C — Workplace Directives & Clinical Stance',
  instructions:
    'Part B questions carry 3 options (A/B/C) testing workplace SOP directives. Part C questions carry 4 options (A/B/C/D) testing authorial stance, attribution, and reference chains.',
  timeLimitSeconds: 2700,
  passThresholdPct: 70,
  extracts: [
    {
      id: 'o8-rbc-b1',
      part: 'B',
      badgeLabel: 'Part B · Extract 1',
      title: 'Hospital Venous Thromboembolism (VTE) Assessment Directive',
      workplaceGenreLabel: 'Clinical Governance Memo',
      paragraphs: [
        'All adult medical and surgical inpatients must undergo a documented VTE risk and bleeding contraindication screen within 14 hours of admission. Where mechanical prophylaxis is selected instead of low-molecular-weight heparin due to active bleeding, ward staff must reassess daily rather than leaving the initial decision unchanged until discharge.',
        'Patients discharged home on extended post-operative injections must demonstrate safe self-injection technique — or have a nominated carer trained — prior to pharmacy release of the supply.',
      ],
    },
    {
      id: 'o8-rbc-c1',
      part: 'C',
      badgeLabel: 'Part C · Clinical Article',
      title: 'Can Algorithmic Chest-Pain Triage Replace Senior Clinical Judgement?',
      workplaceGenreLabel: 'Medical Journal Commentary',
      paragraphs: [
        'Software vendors frequently claim that machine-learning ECG triage tools eliminate diagnostic delay for silent myocardial ischaemia. Early retrospective datasets did show impressive speed in flagging subtle ST-segment shifts on pristine recordings. Yet when deployed across crowded urban emergency departments, those same algorithms triggered frequent false alarms on motion-artefact traces, leaving junior doctors fatigued by constant pop-up alerts.',
        'Dr. Salma Farooq, who led a twelve-month prospective trial across four regional hospitals, argues that the greatest risk is not missed alerts but automation complacency. "When clinicians treat an automated green-light banner as definitive clearance," she cautions, "they stop listening closely to the patient’s atypical jaw discomfort or quiet diaphoresis."',
        'Nevertheless, the trial’s findings do not justify discarding decision support altogether. When units reconfigured the system to operate as a silent second-reader — surfacing discrepancies only after the clinician recorded an initial impression — diagnostic accuracy improved without eroding bedside history-taking.',
      ],
    },
  ],
  questions: [
    {
      id: 'o8-rbc-q1',
      questionNumber: 1,
      part: 'B',
      extractId: 'o8-rbc-b1',
      focusTag: 'directive_gist',
      stem: 'What must ward staff do when a patient receives mechanical prophylaxis because of active bleeding?',
      options: [
        'Keep the mechanical decision unchanged until the day of discharge.',
        'Review the VTE prophylaxis decision on a daily basis.',
        'Wait 14 hours before checking for bleeding contraindications.',
      ],
      correctAnswer: 'Review the VTE prophylaxis decision on a daily basis.',
      verbatimProofQuote:
        'ward staff must reassess daily rather than leaving the initial decision unchanged until discharge.',
      distractorTrapNote:
        'The memo explicitly prohibits leaving the initial decision unchanged until discharge.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation: 'Daily reassessment is mandated whenever pharmacological prophylaxis is deferred.',
    },
    {
      id: 'o8-rbc-q2',
      questionNumber: 2,
      part: 'B',
      extractId: 'o8-rbc-b1',
      focusTag: 'distractor_scope',
      stem: 'Before pharmacy releases extended post-operative VTE injections for home use, what is required?',
      options: [
        'A signed disclaimer confirming the GP will visit daily.',
        'Proof that the patient or a designated carer can inject safely.',
        'Confirmation that the patient has completed 14 hours of observation.',
      ],
      correctAnswer:
        'Proof that the patient or a designated carer can inject safely.',
      verbatimProofQuote:
        'must demonstrate safe self-injection technique — or have a nominated carer trained — prior to pharmacy release of the supply.',
      distractorTrapNote:
        '14 hours applies to the initial admission screen, not pharmacy discharge release.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'Demonstrated safe self-injection or nominated carer training is required prior to release.',
    },
    {
      id: 'o8-rbc-q3',
      questionNumber: 3,
      part: 'C',
      extractId: 'o8-rbc-c1',
      focusTag: 'authorial_stance',
      stem: 'In paragraph 1, why does the writer mention retrospective datasets?',
      options: [
        'To prove that machine-learning ECG tools already outperform emergency doctors.',
        'To contrast promising lab-condition speed against false-alarm fatigue in real emergency wards.',
        'To suggest that motion-artefact traces only occur in rural hospitals.',
        'To argue that software vendors fabricated their ECG measurements.',
      ],
      correctAnswer:
        'To contrast promising lab-condition speed against false-alarm fatigue in real emergency wards.',
      verbatimProofQuote:
        'Yet when deployed across crowded urban emergency departments, those same algorithms triggered frequent false alarms on motion-artefact traces, leaving junior doctors fatigued by constant pop-up alerts.',
      distractorTrapNote:
        'The contrastive pivot "Yet" shows the writer is qualifying vendor optimism, not endorsing it or alleging fraud.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'The writer acknowledges early retrospective speed, then contrasts it with real-world alert fatigue.',
    },
    {
      id: 'o8-rbc-q4',
      questionNumber: 4,
      part: 'C',
      extractId: 'o8-rbc-c1',
      focusTag: 'pronoun_reference',
      stem: 'According to Dr. Salma Farooq in paragraph 2, what does "automation complacency" cause clinicians to do?',
      options: [
        'Ignore pop-up alerts completely during night shifts.',
        'Pay less attention to subtle patient symptoms after seeing an automated reassuring result.',
        'Order too many repeat ECGs on healthy patients.',
        'Refuse to participate in twelve-month hospital trials.',
      ],
      correctAnswer:
        'Pay less attention to subtle patient symptoms after seeing an automated reassuring result.',
      verbatimProofQuote:
        'When clinicians treat an automated green-light banner as definitive clearance," she cautions, "they stop listening closely to the patient’s atypical jaw discomfort or quiet diaphoresis.',
      distractorTrapNote:
        'She explicitly identifies over-trusting a green-light clearance as the greater hazard.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'Treating an automated green light as final clearance dulls attention to atypical bedside cues.',
    },
    {
      id: 'o8-rbc-q5',
      questionNumber: 5,
      part: 'C',
      extractId: 'o8-rbc-c1',
      focusTag: 'evidence_synthesis',
      stem: 'What overall conclusion does the writer draw in paragraph 3 about algorithmic triage tools?',
      options: [
        'They should be removed from emergency departments permanently.',
        'They work best as a quiet secondary check after the clinician forms an initial assessment.',
        'They only improve accuracy when used instead of bedside history-taking.',
        'They require further vendor marketing before regional trials can begin.',
      ],
      correctAnswer:
        'They work best as a quiet secondary check after the clinician forms an initial assessment.',
      verbatimProofQuote:
        'When units reconfigured the system to operate as a silent second-reader — surfacing discrepancies only after the clinician recorded an initial impression — diagnostic accuracy improved without eroding bedside history-taking.',
      distractorTrapNote:
        'The writer rejects discarding decision support ("do not justify discarding") and favours silent second-reader integration.',
      errorGenomeId: 'eg_oet_12_stance_reference_trap',
      explanation:
        'Operating as a silent second-reader preserved bedside history while boosting diagnostic accuracy.',
    },
  ],
};

/* ============================================================================
 * O8-M4 — Official 20-Item (7-6-7) 15-Minute Reading Part A Acute Asthma Blitz
 * ========================================================================== */

const O8_M4_ASTHMA_PART_A_BLITZ: OetReadingPartAStudioStage = {
  kind: 'reading_part_a',
  title: 'Reading Part A 15-Minute High-Speed Blitz — Acute Adult Asthma (20 Items)',
  instructions:
    'Official 20-question (7–6–7) 15-minute clinical lookup sprint calibrated to Australia AHPRA 360+ speed (<= 45 seconds/item average). Copy exact verbatim text forms without changing spelling or suffixes.',
  timeLimitSeconds: 900,
  headerMapWarmupSeconds: 45,
  passThresholdPct: 75,
  clinicalTopic: 'Acute Asthma Exacerbation, Nebuliser Dosing, Peak-Flow Zones & Discharge Plan',
  texts: [
    {
      id: 'A',
      title: 'Text A · Acute Adult Asthma Severity Classification',
      format: 'protocol_prose',
      clinicalSourceLabel: 'Thoracic Society Emergency Standard',
      paragraphs: [
        'Moderate acute asthma presents with increasing symptoms, peak expiratory flow (PEF) between 50% and 75% of best or predicted, and no features of acute severe asthma.',
        'Acute severe asthma is identified by any one of the following: PEF between 33% and 50% of best or predicted, respiratory rate of 25 breaths per minute or more, heart rate of 110 beats per minute or more, or inability to complete sentences in one breath.',
        'Life-threatening asthma features PEF below 33%, oxygen saturation below 92%, silent chest, cyanosis, feeble respiratory effort, hypotension, exhaustion, or confusion. Supplementary oxygen should be titrated to maintain oxygen saturation between 94% and 98%.',
      ],
    },
    {
      id: 'B',
      title: 'Text B · Emergency Bronchodilator, Steroid & Magnesium Dosing',
      format: 'drug_dosing_table',
      clinicalSourceLabel: 'Acute Respiratory Drug Chart',
      paragraphs: [
        'Give short-acting beta-2 agonists immediately upon arrival. In patients with acute severe or life-threatening features, drive nebulisers with oxygen rather than room air.',
        'Systemic corticosteroids reduce hospital admission and relapse; administer within one hour of presentation.',
      ],
      structuredRows: [
        {
          label: 'Salbutamol nebuliser',
          value: '5 mg oxygen-driven nebuliser; repeat every 15 to 30 minutes if poor response',
          alertNote: 'Monitor serum potassium for mild hypokalaemia after repeated doses',
        },
        {
          label: 'Ipratropium bromide nebuliser',
          value: '500 micrograms added to salbutamol every 4 to 6 hours',
          alertNote: 'Indicated in acute severe or life-threatening asthma only',
        },
        {
          label: 'Oral prednisolone',
          value: '40 mg to 50 mg orally once daily for at least 5 days',
          alertNote: 'Use IV hydrocortisone 100 mg every 6 hours if unable to swallow',
        },
        {
          label: 'Intravenous magnesium sulphate',
          value: '1.2 g to 2 g IV over 20 minutes as a single dose',
          alertNote: 'Consult senior clinician before administration in poor initial responders',
        },
      ],
    },
    {
      id: 'C',
      title: 'Text C · Peak-Flow Response & Admission Triage Algorithm',
      format: 'triage_algorithm',
      clinicalSourceLabel: 'ED Observation Unit Decision Pathway',
      paragraphs: [
        'Reassess PEF, pulse, and respiratory rate 15 to 30 minutes after the first bronchodilator dose, and again one hour after starting treatment.',
        'Patients whose PEF remains below 50% at one hour, or who had any life-threatening feature on arrival, must be admitted to hospital immediately.',
        'Patients whose PEF rises above 75% one hour after initial treatment and remains stable may be considered for safe discharge, provided no social vulnerability or previous near-fatal ICU admission exists.',
        'Always obtain an arterial blood gas (ABG) if oxygen saturation drops below 92% or if the patient develops exhaustion.',
      ],
    },
    {
      id: 'D',
      title: 'Text D · Patient Spacer Technique & Written Discharge Action Plan',
      format: 'patient_leaflet',
      clinicalSourceLabel: 'Asthma Clinic Home Discharge Guide',
      paragraphs: [
        'Before leaving hospital, every patient must have their inhaler and spacer technique observed directly and receive a written personalised asthma action plan.',
        'When using a metered-dose inhaler with a spacer, shake the canister vigorously, actuate a single puff into the chamber, and take one slow deep breath followed by a ten-second breath hold — or five normal tidal breaths.',
        'Wash plastic spacers once a month in warm mild soapy water and leave them to air-dry naturally without towel wiping, which builds static charge inside the chamber.',
        'Book an urgent GP or asthma nurse review within two working days of discharge. Seek emergency help immediately if your blue reliever inhaler lasts less than four hours.',
      ],
    },
  ],
  questions: [
    {
      id: 'o8-m4-q1',
      questionNumber: 1,
      kind: 'text_matching',
      stem: 'Which text outlines cleaning instructions to prevent static buildup inside a spacer?',
      acceptedVerbatimAnswers: ['D'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'leave them to air-dry naturally without towel wiping, which builds static charge inside the chamber.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D covers monthly warm soapy washing and air-drying of plastic spacers.',
    },
    {
      id: 'o8-m4-q2',
      questionNumber: 2,
      kind: 'text_matching',
      stem: 'Which text specifies the heart-rate cutoff defining acute severe asthma?',
      acceptedVerbatimAnswers: ['A'],
      sourceTextId: 'A',
      verbatimProofQuote: 'heart rate of 110 beats per minute or more',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A defines acute severe asthma severity criteria including HR >= 110 bpm.',
    },
    {
      id: 'o8-m4-q3',
      questionNumber: 3,
      kind: 'text_matching',
      stem: 'Which text states when an arterial blood gas measurement is mandatory?',
      acceptedVerbatimAnswers: ['C'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'Always obtain an arterial blood gas (ABG) if oxygen saturation drops below 92% or if the patient develops exhaustion.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text C specifies ABG criteria.',
    },
    {
      id: 'o8-m4-q4',
      questionNumber: 4,
      kind: 'text_matching',
      stem: 'Which text advises consulting a senior clinician before administering intravenous magnesium sulphate?',
      acceptedVerbatimAnswers: ['B'],
      sourceTextId: 'B',
      verbatimProofQuote:
        'Consult senior clinician before administration in poor initial responders',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text B lists the senior clinician consultation alert for IV magnesium sulphate.',
    },
    {
      id: 'o8-m4-q5',
      questionNumber: 5,
      kind: 'text_matching',
      stem: 'Which text notes that a previous near-fatal ICU admission prevents routine same-day discharge?',
      acceptedVerbatimAnswers: ['C'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'provided no social vulnerability or previous near-fatal ICU admission exists.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text C lists discharge exclusions including previous near-fatal ICU admission.',
    },
    {
      id: 'o8-m4-q6',
      questionNumber: 6,
      kind: 'text_matching',
      stem: 'Which text provides the target oxygen saturation range for acute adult asthma?',
      acceptedVerbatimAnswers: ['A'],
      sourceTextId: 'A',
      verbatimProofQuote:
        'Supplementary oxygen should be titrated to maintain oxygen saturation between 94% and 98%.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A specifies maintaining SpO2 between 94% and 98%.',
    },
    {
      id: 'o8-m4-q7',
      questionNumber: 7,
      kind: 'text_matching',
      stem: 'Which text instructs clinicians to drive nebulisers with oxygen rather than room air in severe asthma?',
      acceptedVerbatimAnswers: ['B'],
      sourceTextId: 'B',
      verbatimProofQuote:
        'In patients with acute severe or life-threatening features, drive nebulisers with oxygen rather than room air.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text B specifies oxygen-driven nebulisers for acute severe or life-threatening asthma.',
    },
    {
      id: 'o8-m4-q8',
      questionNumber: 8,
      kind: 'short_answer',
      stem: 'What PEF percentage range classifies moderate acute asthma?',
      maxWords: 4,
      acceptedVerbatimAnswers: ['between 50% and 75%', '50% and 75%', '50% to 75%', '50%-75%'],
      sourceTextId: 'A',
      verbatimProofQuote: 'peak expiratory flow (PEF) between 50% and 75% of best or predicted',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A defines moderate acute asthma as PEF between 50% and 75%.',
    },
    {
      id: 'o8-m4-q9',
      questionNumber: 9,
      kind: 'short_answer',
      stem: 'What minimum respiratory rate indicates acute severe asthma?',
      maxWords: 4,
      acceptedVerbatimAnswers: ['25 breaths per minute', '25 breaths/min', '25'],
      sourceTextId: 'A',
      verbatimProofQuote: 'respiratory rate of 25 breaths per minute or more',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A specifies 25 breaths per minute or more.',
    },
    {
      id: 'o8-m4-q10',
      questionNumber: 10,
      kind: 'short_answer',
      stem: 'What electrolyte abnormality should be monitored after repeated salbutamol nebulisers?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['mild hypokalaemia', 'hypokalaemia'],
      sourceTextId: 'B',
      verbatimProofQuote:
        'Monitor serum potassium for mild hypokalaemia after repeated doses',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text B warns to monitor for mild hypokalaemia.',
    },
    {
      id: 'o8-m4-q11',
      questionNumber: 11,
      kind: 'short_answer',
      stem: 'What single dose of ipratropium bromide is added to salbutamol in severe asthma?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['500 micrograms'],
      forbiddenInflectionOrAbbrevTraps: ['500 mcg', '500 ug'],
      sourceTextId: 'B',
      verbatimProofQuote: '500 micrograms added to salbutamol every 4 to 6 hours',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text B specifies 500 micrograms verbatim.',
    },
    {
      id: 'o8-m4-q12',
      questionNumber: 12,
      kind: 'short_answer',
      stem: 'Which intravenous corticosteroid is used every 6 hours if a patient cannot swallow oral prednisolone?',
      maxWords: 3,
      acceptedVerbatimAnswers: ['hydrocortisone 100 mg', 'IV hydrocortisone 100 mg', 'hydrocortisone', 'IV hydrocortisone'],
      sourceTextId: 'B',
      verbatimProofQuote: 'Use IV hydrocortisone 100 mg every 6 hours if unable to swallow',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text B specifies IV hydrocortisone 100 mg every 6 hours.',
    },
    {
      id: 'o8-m4-q13',
      questionNumber: 13,
      kind: 'short_answer',
      stem: 'Over how many minutes should intravenous magnesium sulphate be infused?',
      maxWords: 2,
      acceptedVerbatimAnswers: ['20 minutes', '20'],
      sourceTextId: 'B',
      verbatimProofQuote: '1.2 g to 2 g IV over 20 minutes as a single dose',
      errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
      explanation: 'Text B states IV magnesium sulphate is infused over 20 minutes.',
    },
    {
      id: 'o8-m4-q14',
      questionNumber: 14,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text A.',
      gapPrefix: 'A PEF below 33% or a ',
      gapSuffix: ' is a sign of life-threatening asthma.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['silent chest'],
      sourceTextId: 'A',
      verbatimProofQuote:
        'Life-threatening asthma features PEF below 33%, oxygen saturation below 92%, silent chest, cyanosis',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text A lists "silent chest" as a life-threatening asthma feature.',
    },
    {
      id: 'o8-m4-q15',
      questionNumber: 15,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text B.',
      gapPrefix: 'Systemic corticosteroids should be administered within ',
      gapSuffix: ' of hospital arrival.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['one hour', '1 hour'],
      sourceTextId: 'B',
      verbatimProofQuote: 'administer within one hour of presentation.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text B states "administer within one hour of presentation".',
    },
    {
      id: 'o8-m4-q16',
      questionNumber: 16,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text C.',
      gapPrefix: 'Any patient whose PEF remains below ',
      gapSuffix: ' at one hour must be admitted immediately.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['50%'],
      sourceTextId: 'C',
      verbatimProofQuote:
        'Patients whose PEF remains below 50% at one hour, or who had any life-threatening feature on arrival, must be admitted to hospital immediately.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text C states PEF below 50% at one hour requires immediate admission.',
    },
    {
      id: 'o8-m4-q17',
      questionNumber: 17,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text D.',
      gapPrefix: 'Instead of a ten-second breath hold, a spacer user may take five normal ',
      gapSuffix: '.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['tidal breaths'],
      sourceTextId: 'D',
      verbatimProofQuote: 'or five normal tidal breaths.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D explicitly writes "five normal tidal breaths".',
    },
    {
      id: 'o8-m4-q18',
      questionNumber: 18,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text D.',
      gapPrefix: 'Discharged asthma patients should book a GP or asthma nurse review within ',
      gapSuffix: '.',
      maxWords: 3,
      acceptedVerbatimAnswers: ['two working days', '2 working days'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'Book an urgent GP or asthma nurse review within two working days of discharge.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D mandates review within "two working days" of discharge.',
    },
    {
      id: 'o8-m4-q19',
      questionNumber: 19,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text D.',
      gapPrefix: 'Patients should seek emergency help immediately if their blue reliever lasts less than ',
      gapSuffix: '.',
      maxWords: 2,
      acceptedVerbatimAnswers: ['four hours', '4 hours'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'Seek emergency help immediately if your blue reliever inhaler lasts less than four hours.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D specifies "less than four hours".',
    },
    {
      id: 'o8-m4-q20',
      questionNumber: 20,
      kind: 'sentence_completion',
      stem: 'Complete the sentence using exact words from Text D.',
      gapPrefix: 'Before hospital discharge, every asthma patient must receive a written personalised ',
      gapSuffix: '.',
      maxWords: 3,
      acceptedVerbatimAnswers: ['asthma action plan'],
      sourceTextId: 'D',
      verbatimProofQuote:
        'receive a written personalised asthma action plan.',
      errorGenomeId: 'eg_oet_10_part_a_overreading_pace',
      explanation: 'Text D explicitly mandates a written personalised "asthma action plan".',
    },
  ],
};

/* ============================================================================
 * Writing Case Packets for O8-M2/M3 (Full Mocks) & O8-M5 (Triage Gauntlet)
 * ========================================================================== */

const MOCK_MEDICINE_WRITING_PACKET: OetProfessionWritingCasePacket = {
  profession: 'medicine',
  caseTitle: 'Cardiorenal Decompensation — Specialist Nephrology/Cardiology Referral',
  patientHeaderLine: 'Mr. Kamran Qureshi, 64-year-old retired civil engineer (DOB: 12/04/1962)',
  recipientNameAndTitle: 'Dr. Helen Gallagher, Consultant Nephrologist',
  recipientAddressLines: [
    'Department of Renal Medicine',
    'St. Thomas Regional Hospital',
    '42 Harbour Road, Bristol BS1 4TR',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the information given in the case notes, write a referral letter to Dr. Helen Gallagher, Consultant Nephrologist, requesting urgent specialist assessment and shared cardiorenal management for Mr. Kamran Qureshi’s declining kidney function and hyperkalaemia.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'assessment',
    'kidney',
    'hyperkalaemia',
    'egfr',
  ],
  caseNotes: [
    {
      id: 'o8-wmed-1',
      sectionHeading: 'Current Presentation (Today)',
      rawNoteText: 'Progressive bilateral ankle swelling x 3 weeks; mild exertional breathlessness; BP 154/92 mmHg.',
      expectedDecision: 'keep',
      clinicalKeywords: ['ankle swelling', 'breathlessness', '154/92'],
      triageRationale: 'Core clinical signs of fluid overload and suboptimal blood pressure.',
    },
    {
      id: 'o8-wmed-2',
      sectionHeading: 'Urgent Lab Results (Today)',
      rawNoteText: 'eGFR dropped from 44 to 29 mL/min/1.73 m² over 6 weeks; serum creatinine 218 µmol/L; serum potassium 5.9 mmol/L.',
      expectedDecision: 'keep',
      clinicalKeywords: ['egfr', '29', '218', '5.9', 'potassium'],
      triageRationale: 'Primary reason for urgent nephrology referral (rapid eGFR decline + hyperkalaemia).',
    },
    {
      id: 'o8-wmed-3',
      sectionHeading: 'Recent Drug Exposure',
      rawNoteText: 'Bought over-the-counter diclofenac 50 mg twice daily for knee pain over past 2 weeks; advised to stop immediately today.',
      expectedDecision: 'keep',
      clinicalKeywords: ['diclofenac', 'stopped', 'advised to stop', 'ceased'],
      triageRationale: 'Reversible nephrotoxic precipitant critical for specialist review.',
    },
    {
      id: 'o8-wmed-4',
      sectionHeading: 'Medical History',
      rawNoteText: 'Type 2 diabetes mellitus (12 years, HbA1c 61 mmol/mol); ischaemic heart disease with NSTEMI 2021; chronic kidney disease stage 3a baseline.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['diabetes', 'ischaemic heart disease', 'stage 3a'],
      triageRationale: 'Condense into a concise single background clause establishing cardiorenal risk.',
    },
    {
      id: 'o8-wmed-5',
      sectionHeading: 'Current Medications',
      rawNoteText: 'Ramipril 10 mg once daily (temporarily held today due to potassium 5.9 mmol/L); furosemide 40 mg morning; atorvastatin 40 mg nightly; aspirin 75 mg daily.',
      expectedDecision: 'keep',
      clinicalKeywords: ['ramipril', 'held', 'furosemide'],
      triageRationale: 'Crucial drug changes — ACE inhibitor paused today because of hyperkalaemia.',
    },
    {
      id: 'o8-wmed-6',
      sectionHeading: 'Immediate GP Actions Today',
      rawNoteText: '12-lead ECG normal sinus rhythm without peaked T waves; repeat U&Es booked in 48 hours; low-potassium diet leaflet provided.',
      expectedDecision: 'keep',
      clinicalKeywords: ['ecg', '48 hours', 'low-potassium'],
      triageRationale: 'Reassures the specialist that acute arrhythmia risk was checked and safety-netted.',
    },
    {
      id: 'o8-wmed-7',
      sectionHeading: 'Urine Dipstick & ACR',
      rawNoteText: 'Urine albumin-to-creatinine ratio elevated at 48 mg/mmol; no haematuria or nitrites.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['48', 'albumin', 'proteinuria'],
      triageRationale: 'Synthesise briefly with renal labs to document significant diabetic proteinuria.',
    },
    {
      id: 'o8-wmed-8',
      sectionHeading: 'Social Support',
      rawNoteText: 'Lives with wife who prepares meals and helps track medication blister pack; non-smoker.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['wife', 'blister pack'],
      triageRationale: 'Brief relevant social support note for dietary potassium and adherence.',
    },
    {
      id: 'o8-wmed-9',
      sectionHeading: 'Past Minor Surgery (Distractor)',
      rawNoteText: 'Uncomplicated tonsillectomy aged 11 and right collarbone fracture playing cricket aged 22.',
      expectedDecision: 'omit',
      clinicalKeywords: ['tonsillectomy', 'collarbone', 'cricket'],
      triageRationale: 'Remote childhood/sports history with zero bearing on acute cardiorenal decline.',
    },
    {
      id: 'o8-wmed-10',
      sectionHeading: 'Administrative Note (Distractor)',
      rawNoteText: 'Prefers Tuesday afternoon appointments because he babysits his grandson on Wednesdays.',
      expectedDecision: 'omit',
      clinicalKeywords: ['babysits', 'grandson', 'wednesdays'],
      triageRationale: 'Routine scheduling trivia irrelevant to urgent clinical triage.',
    },
    {
      id: 'o8-wmed-11',
      sectionHeading: 'Routine Screening (Distractor)',
      rawNoteText: 'Dental scale and polish completed last November; up-to-date seasonal flu vaccination.',
      expectedDecision: 'omit',
      clinicalKeywords: ['dental scale', 'polish'],
      triageRationale: 'Unrelated preventive history that bloats letter length.',
    },
    {
      id: 'o8-wmed-12',
      sectionHeading: 'Travel History (Distractor)',
      rawNoteText: 'Visited daughter in Manchester by train two months ago without incident.',
      expectedDecision: 'omit',
      clinicalKeywords: ['manchester', 'train'],
      triageRationale: 'Non-clinical social detail to omit cleanly.',
    },
  ],
  modelGradeALetter: `Dr. Helen Gallagher
Consultant Nephrologist
Department of Renal Medicine
St. Thomas Regional Hospital
42 Harbour Road, Bristol BS1 4TR

18 October 2026

Dear Dr. Gallagher,

Re: Mr. Kamran Qureshi, DOB 12/04/1962

I am writing to refer Mr. Kamran Qureshi for urgent specialist assessment and shared cardiorenal management following an acute decline in renal function accompanied by hyperkalaemia.

Mr. Qureshi has a twelve-year history of type 2 diabetes mellitus, ischaemic heart disease following an NSTEMI in 2021, and baseline stage 3a chronic kidney disease. Over the past three weeks, he developed progressive bilateral ankle swelling and mild exertional breathlessness, with blood pressure elevated at 154/92 mmHg today.

Today’s blood tests revealed that his eGFR declined from 44 to 29 mL/min/1.73 m² over six weeks, with serum creatinine rising to 218 µmol/L, potassium elevated at 5.9 mmol/L, and an albumin-to-creatinine ratio of 48 mg/mmol. Notably, he had been taking over-the-counter diclofenac 50 mg twice daily for knee discomfort for two weeks.

I have ceased diclofenac and temporarily held ramipril 10 mg daily while continuing furosemide 40 mg each morning, atorvastatin 40 mg nightly, and aspirin 75 mg daily. A 12-lead ECG showed normal sinus rhythm without peaked T waves. Repeat renal profile is scheduled in 48 hours, and his wife is supporting low-potassium meals using his blister pack.

Your urgent review and advice regarding safe renin-angiotensin reintroduction would be greatly appreciated.

Yours sincerely,

Dr. Amina Farooq
General Practitioner`,
  modelBodyWordCount: 198,
};

const MOCK_NURSING_WRITING_PACKET: OetProfessionWritingCasePacket = {
  profession: 'nursing',
  caseTitle: 'Post-Colectomy Ileostomy & Surgical Wound — Community Nursing Handover',
  patientHeaderLine: 'Mrs. Margaret Holloway, 71-year-old retired florist (DOB: 04/09/1955)',
  recipientNameAndTitle: 'Ms. Claire Bennett, Community District Nursing Team Leader',
  recipientAddressLines: [
    'Westbrook Community Health Centre',
    '19 Elmwood Avenue, Leeds LS6 3PQ',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the information in the case notes, write a discharge handover letter to Ms. Claire Bennett, Community District Nursing Team Leader, requesting home nursing follow-up for Mrs. Margaret Holloway’s surgical wound review, ileostomy stoma care support, and thromboprophylaxis supervision.',
  expectedPurposeVerbsAndKeywords: [
    'discharged',
    'hand over',
    'wound',
    'ileostomy',
    'stoma',
    'nursing',
  ],
  caseNotes: [
    {
      id: 'o8-wnur-1',
      sectionHeading: 'Admission & Surgery',
      rawNoteText: 'Discharged home today (Day 6) following laparoscopic right hemicolectomy with temporary loop ileostomy for colon carcinoma.',
      expectedDecision: 'keep',
      clinicalKeywords: ['hemicolectomy', 'ileostomy', 'discharged'],
      triageRationale: 'Core surgical context driving all community nursing visits.',
    },
    {
      id: 'o8-wnur-2',
      sectionHeading: 'Abdominal Wound Status',
      rawNoteText: 'Midline laparoscopic port sites clean and dry under waterproof dressings; non-dissolving clips require removal on Day 10 (22 October).',
      expectedDecision: 'keep',
      clinicalKeywords: ['clean and dry', 'clips', 'day 10', '22 october'],
      triageRationale: 'Actionable timed community nursing procedure (clip removal date).',
    },
    {
      id: 'o8-wnur-3',
      sectionHeading: 'Stoma & Skin Assessment',
      rawNoteText: 'Ileostomy pink, moist, functioning well (soft output ~700 mL/day); mild peristomal skin redness around lower flange; patient still anxious changing flange independently.',
      expectedDecision: 'keep',
      clinicalKeywords: ['stoma', 'peristomal', 'flange', 'anxious'],
      triageRationale: 'Primary nursing support priority — peristomal skin check and pouch confidence.',
    },
    {
      id: 'o8-wnur-4',
      sectionHeading: 'Discharge Medications & VTE Care',
      rawNoteText: 'Enoxaparin 40 mg subcutaneously once daily for 22 remaining days (needs supervision for first 3 home visits); paracetamol 1 g four times daily as needed; barrier cream and 14 days stoma supplies provided.',
      expectedDecision: 'keep',
      clinicalKeywords: ['enoxaparin', '40 mg', '22', 'paracetamol'],
      triageRationale: 'Essential medication safety and timed injection supervision handover.',
    },
    {
      id: 'o8-wnur-5',
      sectionHeading: 'Hydration & Diet Education',
      rawNoteText: 'Advised low-residue diet for 4 weeks and oral rehydration sips if stoma output exceeds 1200 mL/day.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['low-residue', '1200', 'hydration'],
      triageRationale: 'Important ileostomy dehydration red-flag threshold to summarise concisely.',
    },
    {
      id: 'o8-wnur-6',
      sectionHeading: 'Relevant Medical History',
      rawNoteText: 'Well-controlled hypertension on amlodipine 5 mg once daily; mild osteoarthritis in both hands (affects dexterity cutting stoma templates).',
      expectedDecision: 'keep',
      clinicalKeywords: ['osteoarthritis', 'dexterity', 'amlodipine'],
      triageRationale: 'Hand arthritis directly impacts her ability to cut stoma pouches safely.',
    },
    {
      id: 'o8-wnur-7',
      sectionHeading: 'Home & Carer Support',
      rawNoteText: 'Lives alone in ground-floor flat; daughter visits every evening and attended one stoma teaching session on the ward.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['lives alone', 'daughter'],
      triageRationale: 'Key home safety context explaining why daytime community visits are needed.',
    },
    {
      id: 'o8-wnur-8',
      sectionHeading: 'Hospital Follow-Up',
      rawNoteText: 'Colorectal surgical clinic and stoma nurse specialist review booked in 2 weeks.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['2 weeks', 'two weeks', 'clinic'],
      triageRationale: 'Continuity milestone for the community team.',
    },
    {
      id: 'o8-wnur-9',
      sectionHeading: 'Ward Meal Preference (Distractor)',
      rawNoteText: 'Enjoyed ward vegetable soup and disliked rice pudding during hospital stay.',
      expectedDecision: 'omit',
      clinicalKeywords: ['rice pudding', 'vegetable soup'],
      triageRationale: 'Irrelevant hospital menu detail.',
    },
    {
      id: 'o8-wnur-10',
      sectionHeading: 'Remote History (Distractor)',
      rawNoteText: 'Normal appendicectomy in 1978 and seasonal hay fever in spring.',
      expectedDecision: 'omit',
      clinicalKeywords: ['appendicectomy', '1978', 'hay fever'],
      triageRationale: 'Unrelated distant history that dilutes conciseness.',
    },
    {
      id: 'o8-wnur-11',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Won local flower-arranging prize in 2023 and owns a grey tabby cat named Pip.',
      expectedDecision: 'omit',
      clinicalKeywords: ['flower-arranging', 'tabby cat', 'pip'],
      triageRationale: 'Non-clinical personal trivia.',
    },
    {
      id: 'o8-wnur-12',
      sectionHeading: 'Routine Ward Event (Distractor)',
      rawNoteText: 'Temporary mild nausea on Day 1 resolved completely after a single dose of ondansetron.',
      expectedDecision: 'omit',
      clinicalKeywords: ['ondansetron', 'mild nausea'],
      triageRationale: 'Resolved early post-op event with no ongoing care impact.',
    },
  ],
  modelGradeALetter: `Ms. Claire Bennett
Community District Nursing Team Leader
Westbrook Community Health Centre
19 Elmwood Avenue, Leeds LS6 3PQ

18 October 2026

Dear Ms. Bennett,

Re: Mrs. Margaret Holloway, DOB 04/09/1955

I am writing to hand over the community nursing care of Mrs. Margaret Holloway, who is being discharged home today following a laparoscopic right hemicolectomy and temporary loop ileostomy for colon carcinoma. She requires home wound monitoring, stoma care support, and early injection supervision.

Mrs. Holloway lives alone in a ground-floor flat, while her daughter visits nightly and attended one ward stoma session. Her medical history includes controlled hypertension on amlodipine 5 mg daily and mild hand osteoarthritis, reducing her dexterity when cutting stoma templates.

Her port sites are clean and dry under waterproof dressings, and clips require removal on Day 10 (22 October). Her ileostomy is pink, moist, and passing approximately 700 mL of soft output daily; however, mild peristomal skin redness has developed around the lower flange, and she remains anxious changing pouches independently.

She is discharged with fourteen days of stoma supplies, barrier cream, paracetamol 1 g four times daily as needed, and enoxaparin 40 mg subcutaneously once daily for 22 remaining days, needing supervision over her first three visits. She was advised to follow a low-residue diet and monitor output above 1200 mL daily prior to clinic review in two weeks.

Yours sincerely,

Charge Nurse Farah Siddiqui
Colorectal Surgical Ward`,
  modelBodyWordCount: 195,
};

const O8_M5_MEDICINE_GAUNTLET_PACKET: OetProfessionWritingCasePacket = {
  profession: 'medicine',
  caseTitle: 'Polypharmacy Orthostatic Syncope — Geriatric Medicine Referral',
  patientHeaderLine: 'Mr. Arthur Pendelton, 79-year-old retired watchmaker (DOB: 22/07/1947)',
  recipientNameAndTitle: 'Dr. Priya Raman, Consultant Geriatrician',
  recipientAddressLines: [
    'Falls & Syncope Assessment Clinic',
    'Northfield University Hospital',
    '14 Park Crescent, Sheffield S10 2JF',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the information in the case notes, write a referral letter to Dr. Priya Raman, Consultant Geriatrician, requesting comprehensive falls assessment and structured medication review for Mr. Arthur Pendelton’s recurrent postural syncope.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'falls',
    'syncope',
    'medication review',
    'geriatric',
  ],
  caseNotes: [
    {
      id: 'o8-m5-med-1',
      sectionHeading: 'Presenting Events',
      rawNoteText: 'Three dizzy episodes with two brief blackouts on standing over past 4 weeks; sustained minor scalp bruise yesterday without head-injury red flags.',
      expectedDecision: 'keep',
      clinicalKeywords: ['blackouts', 'standing', 'scalp bruise', 'four weeks'],
      triageRationale: 'Primary acute safety trigger requiring specialist falls clinic review.',
    },
    {
      id: 'o8-m5-med-2',
      sectionHeading: 'Examination Today',
      rawNoteText: 'Lying BP 148/82 mmHg dropping to 108/64 mmHg after 2 minutes standing (40 mmHg systolic postural drop); pulse 68 bpm regular; normal heart sounds and ECG.',
      expectedDecision: 'keep',
      clinicalKeywords: ['148/82', '108/64', 'postural', 'ecg'],
      triageRationale: 'Objective diagnostic evidence confirming marked orthostatic hypotension.',
    },
    {
      id: 'o8-m5-med-3',
      sectionHeading: 'Polypharmacy Culprits',
      rawNoteText: 'Currently taking amlodipine 10 mg daily, doxazosin 4 mg daily, amitriptyline 25 mg nightly (for old back ache), indapamide 2.5 mg daily, and tamsulosin 400 micrograms daily.',
      expectedDecision: 'keep',
      clinicalKeywords: ['doxazosin', 'amitriptyline', 'amlodipine', 'tamsulosin'],
      triageRationale: 'Classic high-risk vasodilator + anticholinergic falls combination.',
    },
    {
      id: 'o8-m5-med-4',
      sectionHeading: 'GP Actions Initiated Today',
      rawNoteText: 'Ceased doxazosin today and started gradual taper of amitriptyline; bloods show Hb 129 g/L, sodium 133 mmol/L, eGFR 56 mL/min/1.73 m².',
      expectedDecision: 'keep',
      clinicalKeywords: ['ceased doxazosin', 'stopped doxazosin', 'taper', '133'],
      triageRationale: 'Essential medication changes already underway plus borderline hyponatraemia.',
    },
    {
      id: 'o8-m5-med-5',
      sectionHeading: 'Past Medical History',
      rawNoteText: 'Hypertension (15 years), benign prostatic hyperplasia, mild bilateral cataract surgery 2022.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hypertension', 'prostatic'],
      triageRationale: 'Explains why antihypertensive and alpha-blocker agents were originally prescribed.',
    },
    {
      id: 'o8-m5-med-6',
      sectionHeading: 'Home & Functional Safety',
      rawNoteText: 'Lives alone in two-storey house; uses walking stick outdoors; frightened of falling on stairs; son lives 20 minutes away.',
      expectedDecision: 'keep',
      clinicalKeywords: ['lives alone', 'stairs', 'walking stick'],
      triageRationale: 'Establishes urgent home hazard and physiotherapy/OT need.',
    },
    {
      id: 'o8-m5-med-7',
      sectionHeading: 'Interim Safety Advice Given',
      rawNoteText: 'Advised slow staged rising from bed, steady hydration, and temporary pause from driving pending specialist review.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hydration', 'driving', 'rising'],
      triageRationale: 'Confirms interim harm-reduction and statutory driving advice.',
    },
    {
      id: 'o8-m5-med-8',
      sectionHeading: 'Cognitive Screen',
      rawNoteText: 'Alert and oriented; 6-CIT cognitive screen normal (score 2/28).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['oriented', 'cognitive'],
      triageRationale: 'Brief relevant reassurance that he retains full capacity for medication changes.',
    },
    {
      id: 'o8-m5-med-9',
      sectionHeading: 'Hobbies (Distractor)',
      rawNoteText: 'Repairs antique pendulum clocks in his spare room and listens to classical radio.',
      expectedDecision: 'omit',
      clinicalKeywords: ['pendulum clocks', 'classical radio'],
      triageRationale: 'Non-clinical hobby detail.',
    },
    {
      id: 'o8-m5-med-10',
      sectionHeading: 'Remote History (Distractor)',
      rawNoteText: 'Left inguinal hernia repair in 1994 without complication.',
      expectedDecision: 'omit',
      clinicalKeywords: ['hernia', '1994'],
      triageRationale: 'Unrelated distant surgery.',
    },
    {
      id: 'o8-m5-med-11',
      sectionHeading: 'Routine Vaccines (Distractor)',
      rawNoteText: 'Received shingles and pneumococcal vaccines two years ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['shingles', 'pneumococcal'],
      triageRationale: 'Irrelevant routine immunisation note.',
    },
    {
      id: 'o8-m5-med-12',
      sectionHeading: 'Clinic Parking Note (Distractor)',
      rawNoteText: 'Mentioned bus route 52 stops outside his street.',
      expectedDecision: 'omit',
      clinicalKeywords: ['bus route 52'],
      triageRationale: 'Administrative trivia to omit cleanly.',
    },
    {
      id: 'o8-m5-med-13',
      sectionHeading: 'Telegraphic GP Chart — Hx (4/52)',
      rawNoteText: 'c/o lightheadedness on rising x3/52; 2x brief syncopal blackouts (30 sec, rapid recovery, nil tongue-biting or incontinence).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['blackouts', 'standing', 'four weeks'],
      triageRationale: 'Telegraphic shorthand corroborating postural syncope without seizure features.',
    },
    {
      id: 'o8-m5-med-14',
      sectionHeading: 'Telegraphic GP Chart — O/E Today',
      rawNoteText: 'O/E: Supine BP 148/82 -> 2-min standing BP 108/64 mmHg (delta -40/-18); HR 68 reg; HS I+II+0; nil focal neuro deficit.',
      expectedDecision: 'keep',
      clinicalKeywords: ['148/82', '108/64', '68 bpm'],
      triageRationale: 'Confirms marked orthostatic BP drop with reassuring cardiovascular exam.',
    },
    {
      id: 'o8-m5-med-15',
      sectionHeading: 'Telegraphic GP Chart — Rx Audit',
      rawNoteText: 'Rx review: amlodipine 10 mg OD, doxazosin 4 mg OD (STOPPED today), indapamide 2.5 mg OD, tamsulosin 400 mcg OD, amitriptyline 25 mg ON (tapering).',
      expectedDecision: 'keep',
      clinicalKeywords: ['indapamide', 'doxazosin', 'amitriptyline'],
      triageRationale: 'Dual alpha-blockade + diuretic + tricyclic sedative drives severe orthostasis.',
    },
    {
      id: 'o8-m5-med-16',
      sectionHeading: 'Telegraphic GP Chart — Ix Summary',
      rawNoteText: 'Ix: 12-lead ECG NSR 68 bpm; U&Es Na 133 mmol/L, eGFR 56 mL/min/1.73 m²; FBC Hb 129 g/L; NKDA.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['133', '129 g/l', '56'],
      triageRationale: 'Borderline hyponatraemia (likely indapamide) and mild renal impairment guide deprescribing.',
    },
    {
      id: 'o8-m5-med-17',
      sectionHeading: 'Telegraphic GP Chart — SHx & Mobility',
      rawNoteText: 'SHx: Lives alone 2-storey house, outdoor walking stick, anxious on stairs; son 20 mins away; advised temporary driving pause.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['lives alone', 'stairs', 'driving'],
      triageRationale: 'Establishes urgent home falls-prevention and driving safety context.',
    },
    {
      id: 'o8-m5-med-18',
      sectionHeading: 'Telegraphic GP Chart — Routine Obs (Distractor)',
      rawNoteText: 'O/E routine: Temp 36.6°C, SpO2 98% RA, RR 15/min, chest clear bilaterally.',
      expectedDecision: 'omit',
      clinicalKeywords: ['36.6', '98% ra'],
      triageRationale: 'Normal baseline respiratory/temperature checks add noise.',
    },
    {
      id: 'o8-m5-med-19',
      sectionHeading: 'Telegraphic GP Chart — Optometry (Distractor)',
      rawNoteText: 'PMHx routine: Updated reading spectacles 6/12 ago; IOPs normal.',
      expectedDecision: 'omit',
      clinicalKeywords: ['reading spectacles', 'iops'],
      triageRationale: 'Normal optometry follow-up is irrelevant to syncope deprescribing.',
    },
    {
      id: 'o8-m5-med-20',
      sectionHeading: 'Telegraphic GP Chart — Dental (Distractor)',
      rawNoteText: 'Routine 6-monthly dental hygiene scale & polish completed last Tuesday.',
      expectedDecision: 'omit',
      clinicalKeywords: ['dental hygiene', 'scale & polish'],
      triageRationale: 'Unrelated dental care must be excluded.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'c/o', expansion: 'complaining of' },
    { shorthand: '4/52', expansion: '4 weeks' },
    { shorthand: 'O/E', expansion: 'on examination' },
    { shorthand: 'Ix / Rx', expansion: 'investigations / prescription medications' },
    { shorthand: 'OD / ON', expansion: 'once daily / at night (write in full in letters)' },
    { shorthand: 'NSR', expansion: 'normal sinus rhythm' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
    { shorthand: 'SHx / PMHx', expansion: 'social history / past medical history' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '6/12 ago', parameterLabel: 'Seated Clinic BP', valueText: '138/78 mmHg (prior to doxazosin increase)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '3/12 ago', parameterLabel: 'Serum Sodium (Na+)', valueText: '137 mmol/L (baseline)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '3/12 ago', parameterLabel: 'eGFR', valueText: '59 mL/min/1.73 m²', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Yesterday', parameterLabel: 'Minor Head/Scalp Exam', valueText: '2 cm superficial occipital bruise; GCS 15/15, nil red flags', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:30', parameterLabel: 'Supine BP (5 min rest)', valueText: '148/82 mmHg', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:32', parameterLabel: 'Standing BP (2 min)', valueText: '108/64 mmHg (-40 mmHg systolic drop)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:35', parameterLabel: '12-Lead ECG', valueText: 'Normal sinus rhythm 68 bpm; QTc 428 ms; nil heart block', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'Serum Sodium (Na+)', valueText: '133 mmol/L (mild hyponatraemia)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'Haemoglobin (Hb)', valueText: '129 g/L (stable)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'eGFR', valueText: '56 mL/min/1.73 m²', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today 10:00', parameterLabel: '6-CIT Cognitive Screen', valueText: '2/28 (normal capacity)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'Random Glucose & TSH', valueText: 'Glucose 5.3 mmol/L; TSH 2.1 mIU/L (normal)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'Liver Panel (ALT/ALP)', valueText: 'ALT 22 U/L; ALP 74 U/L (normal)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Priya Raman
Consultant Geriatrician
Falls & Syncope Assessment Clinic
Northfield University Hospital
14 Park Crescent, Sheffield S10 2JF

18 October 2026

Dear Dr. Raman,

Re: Mr. Arthur Pendelton, DOB 22/07/1947

I am writing to refer Mr. Arthur Pendelton for comprehensive falls assessment and structured medication review following recurrent postural syncope over the past four weeks.

Mr. Pendelton, who has a fifteen-year history of hypertension and benign prostatic hyperplasia, experienced three dizzy spells and two brief blackouts upon standing, sustaining a minor scalp bruise yesterday without neurological red flags. He lives alone in a two-storey home, walks with a stick outdoors, and is now anxious navigating stairs, although his son lives nearby and his cognitive screen remains normal.

Examination today demonstrated marked orthostatic hypotension, with lying blood pressure of 148/82 mmHg falling to 108/64 mmHg after two minutes standing. His pulse was regular at 68 bpm and a 12-lead ECG was normal. Laboratory tests showed mild hyponatraemia (sodium 133 mmol/L), haemoglobin 129 g/L, and eGFR 56 mL/min/1.73 m².

His regimen included amlodipine 10 mg daily, doxazosin 4 mg daily, indapamide 2.5 mg daily, tamsulosin 400 micrograms daily, and amitriptyline 25 mg nightly. Today, I ceased doxazosin, commenced an amitriptyline taper, and advised staged rising, hydration, and a temporary driving pause.

Your specialist review regarding deprescribing and home falls prevention would be greatly appreciated.

Yours sincerely,

Dr. Salman Raza
General Practitioner`,
  modelBodyWordCount: 192,
};

const O8_M5_NURSING_GAUNTLET_PACKET: OetProfessionWritingCasePacket = {
  profession: 'nursing',
  caseTitle: 'Frail Elderly Falls & Blister-Pack Adherence — Community Matron Referral',
  patientHeaderLine: 'Mrs. Edith Morris, 83-year-old retired seamstress (DOB: 19/02/1943)',
  recipientNameAndTitle: 'Ms. Nadia Hussain, Community Matron & Frailty Lead',
  recipientAddressLines: [
    'Oakridge Community Care Hub',
    '8 Meadow Lane, Birmingham B15 2TT',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the information in the case notes, write a handover letter to Ms. Nadia Hussain, Community Matron, requesting home frailty follow-up, pharmacist blister-pack adherence setup, and occupational therapy falls-hazard review for Mrs. Edith Morris.',
  expectedPurposeVerbsAndKeywords: [
    'hand over',
    'discharged',
    'frailty',
    'blister pack',
    'falls',
    'occupational therapy',
  ],
  caseNotes: [
    {
      id: 'o8-m5-nur-1',
      sectionHeading: 'Admission Summary',
      rawNoteText: 'Discharged home today after 3-day admission following a night-time trip over a loose hallway rug; mild left wrist sprain (X-ray excluded fracture).',
      expectedDecision: 'keep',
      clinicalKeywords: ['hallway rug', 'wrist sprain', 'discharged'],
      triageRationale: 'Immediate precipitant and injury context.',
    },
    {
      id: 'o8-m5-nur-2',
      sectionHeading: 'Medication Adherence Gap',
      rawNoteText: 'Brought three half-empty unsorted tablet bottles; admitted confusing evening and morning doses of furosemide 40 mg and ramipril 5 mg.',
      expectedDecision: 'keep',
      clinicalKeywords: ['unsorted', 'furosemide', 'ramipril', 'confusing'],
      triageRationale: 'Core safety risk requiring sealed weekly blister-pack setup.',
    },
    {
      id: 'o8-m5-nur-3',
      sectionHeading: 'Pharmacy & Discharge Plan',
      rawNoteText: 'Ward pharmacist reconciled medicines into a 7-day Webster blister pack; community pharmacy needs ongoing weekly delivery confirmation.',
      expectedDecision: 'keep',
      clinicalKeywords: ['blister pack', 'weekly', 'pharmacist'],
      triageRationale: 'Concrete handover action for continuity.',
    },
    {
      id: 'o8-m5-nur-4',
      sectionHeading: 'Mobility & Home Environment',
      rawNoteText: 'Walks safely indoors with four-wheeled Zimmer frame; dim upstairs hallway without night-lights and loose rugs noted by niece; needs OT home hazard audit.',
      expectedDecision: 'keep',
      clinicalKeywords: ['frame', 'night-lights', 'occupational therapy', 'hazard'],
      triageRationale: 'Directly supports the requested OT home safety visit.',
    },
    {
      id: 'o8-m5-nur-5',
      sectionHeading: 'Medical Background',
      rawNoteText: 'Chronic heart failure (stable), mild urge urinary incontinence causing hurried night-time bathroom trips, bilateral hearing aids.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['heart failure', 'urge', 'night-time', 'hearing aids'],
      triageRationale: 'Explains why night-time toilet rushes trigger falls and communication needs.',
    },
    {
      id: 'o8-m5-nur-6',
      sectionHeading: 'Ward Nursing Education',
      rawNoteText: 'Wrist splint fitted for comfort for 10 days; advised avoiding evening caffeine and sitting briefly on bed edge before standing.',
      expectedDecision: 'keep',
      clinicalKeywords: ['wrist splint', '10 days', 'bed edge'],
      triageRationale: 'Key short-term nursing care milestones.',
    },
    {
      id: 'o8-m5-nur-7',
      sectionHeading: 'Social Support & Alarm',
      rawNoteText: 'Widowed, lives alone; niece visits twice weekly; consented to personal alarm pendant referral.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['lives alone', 'niece', 'pendant'],
      triageRationale: 'Essential home support and consented safety-aid follow-up.',
    },
    {
      id: 'o8-m5-nur-8',
      sectionHeading: 'GP Review',
      rawNoteText: 'GP medication and blood pressure check scheduled in 2 weeks.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['gp', 'two weeks', '2 weeks'],
      triageRationale: 'Continuity milestone.',
    },
    {
      id: 'o8-m5-nur-9',
      sectionHeading: 'Ward Activity (Distractor)',
      rawNoteText: 'Completed daily crossword puzzles in the patient lounge.',
      expectedDecision: 'omit',
      clinicalKeywords: ['crossword', 'lounge'],
      triageRationale: 'Irrelevant social detail.',
    },
    {
      id: 'o8-m5-nur-10',
      sectionHeading: 'Past Distant Event (Distractor)',
      rawNoteText: 'Worked at a bridal dress shop until retiring in 2008.',
      expectedDecision: 'omit',
      clinicalKeywords: ['bridal dress', '2008'],
      triageRationale: 'Non-clinical biographical trivia.',
    },
    {
      id: 'o8-m5-nur-11',
      sectionHeading: 'Normal Ward Labs (Distractor)',
      rawNoteText: 'Routine ward urine dipstick negative for infection; normal chest X-ray.',
      expectedDecision: 'omit',
      clinicalKeywords: ['chest x-ray'],
      triageRationale: 'Normal excluded findings unnecessary for frailty handover.',
    },
    {
      id: 'o8-m5-nur-12',
      sectionHeading: 'Visitor Detail (Distractor)',
      rawNoteText: 'Niece brought lavender soap and fresh magazines on Tuesday.',
      expectedDecision: 'omit',
      clinicalKeywords: ['lavender soap', 'magazines'],
      triageRationale: 'Non-clinical trivia to omit cleanly.',
    },
    {
      id: 'o8-m5-nur-13',
      sectionHeading: 'Telegraphic Ward Chart — Admission (3/7)',
      rawNoteText: '3/7 inpatient stay post nocturnal trip on hallway rug; XR L wrist: nil # -> mild sprain, comfort splint x10/7.',
      expectedDecision: 'keep',
      clinicalKeywords: ['hallway rug', 'wrist sprain', 'wrist splint'],
      triageRationale: 'Telegraphic admission/injury summary establishing falls trigger and splint duration.',
    },
    {
      id: 'o8-m5-nur-14',
      sectionHeading: 'Telegraphic Ward Chart — Med Rec',
      rawNoteText: 'Med rec alert: unsorted bottles -> mixed AM/PM furosemide 40 mg + ramipril 5 mg; pharmacist set up 7/7 Webster blister pack.',
      expectedDecision: 'keep',
      clinicalKeywords: ['furosemide', 'ramipril', 'blister pack'],
      triageRationale: 'Primary medication safety intervention needing weekly community pharmacy continuation.',
    },
    {
      id: 'o8-m5-nur-15',
      sectionHeading: 'Telegraphic Ward Chart — OT & Mobility',
      rawNoteText: 'PT/OT: safe indoors c 4-wheeled frame; home hazards = dim hallways (nil night-lights) + loose rugs; OT hazard audit req.',
      expectedDecision: 'keep',
      clinicalKeywords: ['frame', 'night-lights', 'occupational therapy'],
      triageRationale: 'Defines mobility aid and urgent home-environment hazards.',
    },
    {
      id: 'o8-m5-nur-16',
      sectionHeading: 'Telegraphic Ward Chart — PMHx & Sensory',
      rawNoteText: 'PMHx: stable CHF, urge urinary incontinence (nocturnal toilet rushes), bilat hearing aids; NKDA.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['heart failure', 'urge', 'hearing aids'],
      triageRationale: 'Links nocturnal urgency to fall mechanism and flags sensory communication need.',
    },
    {
      id: 'o8-m5-nur-17',
      sectionHeading: 'Telegraphic Ward Chart — SHx & Discharge',
      rawNoteText: 'SHx: widowed, lives alone, niece visits 2x/wk; consented to alarm pendant; GP BP/meds review in 2/52.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['lives alone', 'pendant', 'two weeks'],
      triageRationale: 'Establishes support network, safety alarm consent, and GP follow-up timeline.',
    },
    {
      id: 'o8-m5-nur-18',
      sectionHeading: 'Telegraphic Ward Chart — Diet (Distractor)',
      rawNoteText: 'Ward catering: preferred poached egg on toast and decaf Earl Grey at breakfast.',
      expectedDecision: 'omit',
      clinicalKeywords: ['poached egg', 'earl grey'],
      triageRationale: 'Routine meal preference has zero handover value.',
    },
    {
      id: 'o8-m5-nur-19',
      sectionHeading: 'Telegraphic Ward Chart — Bed Log (Distractor)',
      rawNoteText: 'Transferred from ED Bay 4 to Older Persons Ward 3B Bed 11 on Day 1.',
      expectedDecision: 'omit',
      clinicalKeywords: ['bay 4', 'bed 11'],
      triageRationale: 'Internal bed transfers must be omitted.',
    },
    {
      id: 'o8-m5-nur-20',
      sectionHeading: 'Telegraphic Ward Chart — Routine Haircut (Distractor)',
      rawNoteText: 'Mentioned mobile hairdresser booked for next Thursday afternoon.',
      expectedDecision: 'omit',
      clinicalKeywords: ['mobile hairdresser'],
      triageRationale: 'Social calendar detail is irrelevant to frailty nursing.',
    },
  ],
  shorthandGlossary: [
    { shorthand: '3/7 / 10/7', expansion: '3 days / 10 days' },
    { shorthand: '2/52', expansion: '2 weeks' },
    { shorthand: 'nil #', expansion: 'no fracture' },
    { shorthand: 'Med rec', expansion: 'medication reconciliation' },
    { shorthand: 'c / bilat', expansion: 'with / bilateral' },
    { shorthand: 'PT / OT', expansion: 'physiotherapy / occupational therapy' },
    { shorthand: 'CHF', expansion: 'chronic heart failure' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Day 1 (ED)', parameterLabel: 'Lying / Standing BP', valueText: '132/76 -> 124/72 mmHg (nil postural drop)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 1 (ED)', parameterLabel: 'Left Wrist X-Ray', valueText: 'No acute bony fracture; soft-tissue sprain only', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 1 (Ward)', parameterLabel: 'Urine Dipstick', valueText: 'Leukocytes neg, nitrites neg, blood neg', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Day 1 (Ward)', parameterLabel: 'Chest X-Ray', valueText: 'Clear lung fields; mild chronic cardiomegaly', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Day 1 (Ward)', parameterLabel: 'Medications Audit', valueText: '3 unsorted bottles; double-dosed furosemide once', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 2 08:00', parameterLabel: 'Observations (NEWS2)', valueText: 'NEWS2 0 — BP 128/74, HR 72, SpO2 97% RA, T 36.6°C', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Day 2 11:00', parameterLabel: 'Physiotherapy Mobility', valueText: 'Independent 20 m with 4-wheeled Zimmer frame', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 2 14:00', parameterLabel: 'Pharmacist Reconciliation', valueText: '7-day Webster blister pack prepared; weekly delivery needed', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 2 16:00', parameterLabel: 'Urinary Continence Screen', valueText: 'Mild nocturnal urge incontinence; advised nil evening caffeine', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 3 09:00', parameterLabel: 'Left Wrist Splint Check', valueText: 'Fitted comfortably; continue x10 days for support', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 3 10:00', parameterLabel: 'Discharge U&Es / FBC', valueText: 'Na 139, K 4.2, eGFR 64, Hb 122 g/L (all stable)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Day 3 11:30', parameterLabel: 'Discharge Safety Plan', valueText: 'Consented to alarm pendant; GP BP/meds review in 2 weeks', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 3 12:00', parameterLabel: 'Discharge NEWS2', valueText: 'NEWS2 0 — afebrile, medically stable for discharge', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Ms. Nadia Hussain
Community Matron & Frailty Lead
Oakridge Community Care Hub
8 Meadow Lane, Birmingham B15 2TT

18 October 2026

Dear Ms. Hussain,

Re: Mrs. Edith Morris, DOB 19/02/1943

I am writing to hand over the community frailty care of Mrs. Edith Morris, who is being discharged home today following a three-day admission after tripping over a loose hallway rug at night. She requires home frailty review, ongoing blister-pack medication supervision, and an occupational therapy falls-hazard audit.

Mrs. Morris sustained a mild left wrist sprain with fracture excluded on X-ray and has been fitted with a comfort wrist splint for ten days. Her background includes stable chronic heart failure, bilateral hearing aids, and mild urge urinary incontinence, which leads to hurried night-time bathroom trips. She is widowed, lives alone with twice-weekly support from her niece, and has consented to a personal alarm pendant referral.

On admission, she brought unsorted tablet bottles and reported confusing morning and evening doses of furosemide 40 mg and ramipril 5 mg. Our ward pharmacist reconciled her regimen into a seven-day blister pack; please confirm ongoing weekly community pharmacy delivery.

She mobilises safely indoors using a four-wheeled frame, although dim hallways without night-lights and loose rugs remain hazards. She was advised to limit evening caffeine and pause on the bed edge before standing ahead of her GP review in two weeks.

Yours sincerely,

Senior Staff Nurse Ayesha Tariq
Older Persons Assessment Ward`,
  modelBodyWordCount: 196,
};

/* ============================================================================
 * Dual-Card OSCE Speaking Cards for O8-M2/M3 (Full Mocks) & O8-M6 (Dual OSCE)
 * ========================================================================== */

const MOCK_MEDICINE_OSCE_CARD_1: OetProfessionRolePlayCard = {
  profession: 'medicine',
  cardTitle: 'Medicine OSCE Card 1 · Explaining Newly Diagnosed CKD Stage 3a & NSAID Safety',
  clinicalSetting: 'Outpatient General Practice Clinic',
  patientPersonaName: 'Mr. Tariq Mehmood, 59',
  patientGender: 'male',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mr. Tariq Mehmood attends for routine diabetes and blood pressure blood test results. His eGFR has dipped gently to 52 mL/min/1.73 m² (Stage 3a chronic kidney disease) on two checks three months apart. He buys ibuprofen daily for knee soreness and fears "kidney disease" means immediate dialysis.',
  candidateTaskBullets: [
    'Open warmly, check what he already understands about his blood checks, and set a calm agenda.',
    'Explain mild Stage 3a kidney slowing in plain everyday terms without unexplained jargon and address his fear of dialysis empathetically.',
    'Explore his current painkiller use with a single-stem open question and explain gently why avoiding ibuprofen protects the kidneys.',
    'Use chunk-and-check teach-back and agree on a realistic follow-up blood check and pharmacy pain-relief review.',
  ],
  interlocutorSecretBrief:
    'You are Mr. Tariq Mehmood (59). Your older brother needed dialysis years ago, so the words "kidney disease" terrify you. You take ibuprofen twice a day for your stiff knee because you did not realise over-the-counter tablets could affect the kidneys. Respond warmly if the doctor validates your fear and explains slowly without lecturing.',
  forbiddenUnexplainedJargon: [
    'nephrotoxic',
    'glomerular filtration',
    'renal insufficiency',
    'proteinuria',
    'analgesia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.38 },
  gatedIceSecrets: [
    {
      id: 'o8-sm1-ice-1',
      cueLabel: 'Adherence Secret: Daily OTC ibuprofen for stiff knee',
      trustThreshold: 0.55,
      topicProbeKeywords: ['painkiller', 'ibuprofen', 'over-the-counter', 'knee', 'tablets', 'anti-inflammatory'],
      guardedHesitationReply:
        'I just take the usual blood-pressure and sugar tablets you gave me, Doctor... maybe the odd thing from the chemist when my knee aches, nothing major really.',
      unlockedDisclosureText:
        'To be completely honest, Doctor, I have been buying ibuprofen from the chemist and taking it almost twice a day for my stiff right knee because I did not realise shop painkillers could affect my kidneys.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'o8-sm1-ice-2',
      cueLabel: 'Hidden Fear: Older brother spent years on dialysis',
      trustThreshold: 0.68,
      topicProbeKeywords: ['dialysis', 'brother', 'family', 'kidney failure', 'scared', 'worried'],
      guardedHesitationReply:
        'Look, Doctor, hearing the word kidney just makes my stomach drop... I would rather not jump ahead to worst-case scenarios if we do not have to.',
      unlockedDisclosureText:
        'My older brother ended up hooked to a dialysis machine three days a week for years, and ever since the receptionist called about my bloods I have been terrified I am heading down the exact same road.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'o8-sm1-t1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Opening, Agenda & Checking Perception (A1 / C1 / E1)',
      targetIndicatorCodes: ['A1', 'C1', 'E1'],
      patientCueText:
        'Good morning, Doctor. The receptionist said my blood tests were back and you wanted to talk through them — is everything alright?',
      patientHiddenContextForCoop:
        'You feel tense waiting for news. Appreciate a calm agenda and being asked what you already know.',
      expectedTaskGoal:
        'Greet warmly, signpost the consultation agenda, and ask what he already knows or was expecting before delivering the lab result.',
      requiredTaskKeywords: ['blood', 'results', 'kidney', 'together'],
      gradeBPlusClinicianModel:
        'Good morning, Mr. Mehmood, thank you for coming in today. First, let us go through your recent blood results step by step and make sure we answer every question you have. Before I share the numbers, what have you been expecting or hoping to check with these kidney and blood-sugar tests?',
    },
    {
      id: 'o8-sm1-t2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Plain-English Explanation & Dialysis Fear Empathy (A2 / B2 / E2)',
      targetIndicatorCodes: ['A2', 'B2', 'E2'],
      patientCueText:
        'Wait — kidney changes? My older brother ended up on a dialysis machine for years. Does this mean my kidneys are failing and I am heading for dialysis too?',
      patientHiddenContextForCoop:
        'Voice sounds shaken. If the doctor validates your brother’s memory and clarifies Stage 3a is mild and manageable, you visibly relax.',
      expectedTaskGoal:
        'Validate his understandable fear linked to his brother, reassure clearly without dismissing, translate eGFR 52 plainly, and pause to check understanding.',
      requiredTaskKeywords: ['brother', 'dialysis', 'slowly', 'protect', 'sense'],
      gradeBPlusClinicianModel:
        'I can hear how frightening that sounds after watching your brother go through dialysis, and it is completely understandable to feel anxious straight away. I want to reassure you that this result shows only a mild, early slowing — your kidneys are still filtering well, and most people at this stage never need dialysis when we protect them early. Does that explanation make sense so far, and how are you feeling hearing that?',
    },
    {
      id: 'o8-sm1-t3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Single-Stem Open History & Collaborative Painkiller Swap (D3 / A4 / E3)',
      targetIndicatorCodes: ['D3', 'A4', 'E3'],
      patientCueText:
        'That is a relief to hear. Honestly though, I have been taking ibuprofen almost every day for my stiff right knee — could that be playing a part?',
      patientHiddenContextForCoop:
        'You are worried your knee will ache badly if you stop ibuprofen unless an alternative is suggested.',
      expectedTaskGoal:
        'Thank him for sharing openly, explain simply how ibuprofen strains kidney blood flow, use graded collaborative modals to explore safer options, and check how that sounds.',
      requiredTaskKeywords: ['ibuprofen', 'kidneys', 'knee', 'pharmacist', 'sound'],
      gradeBPlusClinicianModel:
        'Thank you for being so honest about your knee pain. Anti-inflammatory tablets like ibuprofen can quietly tighten blood flow into the kidneys, so it would be safest to pause ibuprofen and protect your kidney filters. Could we look together at gentler knee options — such as a soothing gel or checking safer tablets with your pharmacist? How would you feel about trying that plan?',
    },
    {
      id: 'o8-sm1-t4',
      turnNumber: 4,
      stageFocusLabel: 'Turn 4 · Teach-Back Closure & Follow-Up Plan (C3 / E4 / E5)',
      targetIndicatorCodes: ['C3', 'E4', 'E5'],
      patientCueText:
        'A knee gel sounds much safer than risking my kidneys. When should I have another check so I know things are steady?',
      patientHiddenContextForCoop:
        'You feel reassured and cooperative.',
      expectedTaskGoal:
        'Summarise the agreed plan, invite teach-back in his own words, and confirm a 4-to-6 week repeat blood test plus clear warning signs.',
      requiredTaskKeywords: ['repeat', 'blood', 'weeks', 'own words'],
      gradeBPlusClinicianModel:
        'Just to recap our plan together: we will pause ibuprofen, start a gentle knee gel, and book a repeat blood check in six weeks to confirm your kidney numbers are steady. Just to check I have explained clearly, could you walk me through in your own words the two main steps you will take at home this week?',
    },
  ],
};

const MOCK_MEDICINE_OSCE_CARD_2: OetProfessionRolePlayCard = {
  profession: 'medicine',
  cardTitle: 'Medicine OSCE Card 2 · De-Escalating Frustrated Daughter Over Delayed MRI',
  clinicalSetting: 'Acute Medical Assessment Ward',
  patientPersonaName: 'Ms. Claire Henderson, 42 (Patient’s Daughter)',
  patientGender: 'female',
  relationshipType: 'anxious_carer_or_relative',
  candidateBackgroundText:
    'Ms. Henderson’s 76-year-old mother was admitted yesterday after mild transient slurred speech. CT head ruled out bleeding, and aspirin 300 mg was started safely. Her MRI scan slot was bumped by two emergency stroke transfers today, and Ms. Henderson is angry about the lack of updates.',
  candidateTaskBullets: [
    'Acknowledge the frustrating delay sincerely without becoming defensive or blaming colleagues.',
    'Reassure her in plain English that urgent bleeding was already ruled out on CT and protective aspirin is actively working.',
    'Explain clearly why emergency cases shifted the scanner queue and give a concrete updated timing and communication plan.',
    'Check her remaining worries and agree on how the ward will update her directly.',
  ],
  interlocutorSecretBrief:
    'You are Ms. Claire Henderson. You took unpaid leave from work to sit beside your mother all morning and nobody told you why the MRI had not happened. You are terrified your mum is having another stroke right now while waiting. Soften once the doctor apologises sincerely and confirms Mum is safe and protected.',
  forbiddenUnexplainedJargon: [
    'ischaemic',
    'antiplatelet',
    'neuroimaging',
    'cerebrovascular',
    'dysarthria',
  ],
  initialPatientState: { trust: 0.38, frustration: 0.48 },
  gatedIceSecrets: [
    {
      id: 'o8-sm2-ice-1',
      cueLabel: 'Practical Strain: Took unpaid leave from work all morning',
      trustThreshold: 0.55,
      topicProbeKeywords: ['work', 'morning', 'waiting', 'delay', 'time', 'leave'],
      guardedHesitationReply:
        'It is not even about my schedule right now, Doctor — I just want to know why nobody came to update us.',
      unlockedDisclosureText:
        'I took unpaid leave from work to sit beside Mum since eight this morning, and sitting in total silence for hours made me feel like she had been completely forgotten.',
      targetIndicatorCode: 'A2',
    },
    {
      id: 'o8-sm2-ice-2',
      cueLabel: 'Hidden Fear: Terrified Mum is having a major stroke while waiting',
      trustThreshold: 0.68,
      topicProbeKeywords: ['stroke', 'worse', 'bleeding', 'brain', 'scared', 'terrified'],
      guardedHesitationReply:
        'I just hate seeing her lie there waiting while the clock keeps ticking, Doctor... I do not know what is happening inside her head.',
      unlockedDisclosureText:
        'Truthfully, I have been sitting here terrified that Mum is having a massive stroke right in front of me and we are wasting precious hours doing nothing to protect her.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'o8-sm2-t1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Sincere Apology & De-Escalation Empathy (A2 / B1 / B2)',
      targetIndicatorCodes: ['A2', 'B1', 'B2'],
      patientCueText:
        'Doctor, I have been sitting here since eight this morning and nobody has given us a straight answer! Why is my mother still waiting for her brain scan while she could be getting worse?',
      patientHiddenContextForCoop:
        'Speak tensely and urgently. Notice whether the doctor validates your wait and fear before giving explanations.',
      expectedTaskGoal:
        'Apologise warmly for the communication delay, validate her worry for her mother, and ask what has concerned her most while waiting.',
      requiredTaskKeywords: ['sorry', 'wait', 'mother', 'worrying'],
      gradeBPlusClinicianModel:
        'I am truly sorry for the wait and for the lack of clear updates this morning, Ms. Henderson — anyone sitting beside their mother in your position would feel frustrated and worried. First, I want to hear what has been worrying you most about your mum while you have been waiting so we can address that straight away.',
    },
    {
      id: 'o8-sm2-t2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Clear Lay Reassurance on CT & Aspirin Protection (E2 / E3)',
      targetIndicatorCodes: ['E2', 'E3'],
      patientCueText:
        'I am terrified she is having a bigger stroke right now and we are wasting precious hours doing nothing!',
      patientHiddenContextForCoop:
        'Hearing that bleeding was excluded and protective treatment is already running lowers your panic.',
      expectedTaskGoal:
        'Reassure plainly that her initial scan already ruled out bleeding, protective blood-thinning aspirin is actively guarding her now, explain the emergency queue shift neutrally, and check if that reassures her.',
      requiredTaskKeywords: ['bleeding', 'aspirin', 'scan', 'reassure', 'sense'],
      gradeBPlusClinicianModel:
        'I can hear how terrifying that thought is. I want to reassure you clearly that her first scan already ruled out any bleeding in the brain, and her protective aspirin tablet is already working actively to prevent further clots. Two emergency cases took priority on the detailed scanner this morning, moving her slot to three o’clock today. Does that make sense so far, and does that reassure you a little?',
    },
    {
      id: 'o8-sm2-t3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Transparent Update Plan & Shared Closure (C3 / A4 / E5)',
      targetIndicatorCodes: ['C3', 'A4', 'E5'],
      patientCueText:
        'Thank you for actually explaining that clearly — I just hated not knowing. Will someone tell us once the three o’clock scan is done?',
      patientHiddenContextForCoop:
        'You feel much calmer and want a reliable update promise.',
      expectedTaskGoal:
        'Confirm a concrete nurse/doctor update plan after the 3 pm scan, explain urgent signs to press the buzzer for, and check if she has any final questions.',
      requiredTaskKeywords: ['update', 'three', 'nurse', 'questions'],
      gradeBPlusClinicianModel:
        'Absolutely — I will update the nurse in charge right now so we come back to speak with you and your mother together by five o’clock once the three o’clock scan is reviewed. In the meantime, if you notice any new weakness or slurred speech, pressing the bedside buzzer straight away will bring us immediately. Is there anything else you would like me to clarify before I check with radiology?',
    },
  ],
};

const MOCK_NURSING_OSCE_CARD_1: OetProfessionRolePlayCard = {
  profession: 'nursing',
  cardTitle: 'Nursing OSCE Card 1 · Ward Asthma Spacer & Action-Plan Teach-Back',
  clinicalSetting: 'Respiratory Medical Ward — Discharge Morning',
  patientPersonaName: 'Mr. Bilal Ahmed, 34',
  patientGender: 'male',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mr. Bilal Ahmed is going home after an overnight acute asthma flare. He rarely uses his brown daily preventer inhaler because he thinks only the blue reliever matters when tight, and he finds the clear plastic spacer embarrassing to carry.',
  candidateTaskBullets: [
    'Open warmly, congratulate his recovery, and explore how he usually manages his inhalers at home with an open question.',
    'Explain the difference between daily preventer (calming airway swelling) and blue reliever simply without unexplained jargon.',
    'Address his embarrassment about the spacer empathetically and negotiate a realistic home-use routine using graded modals.',
    'Use chunk-and-check teach-back and confirm red flags plus his 48-hour GP asthma review.',
  ],
  interlocutorSecretBrief:
    'You are Mr. Bilal Ahmed (34, delivery driver). You skip the brown preventer when feeling well and feel awkward pulling out a big plastic spacer tube in front of coworkers. You open up once the nurse understands your work routine and suggests keeping the spacer at home morning and night.',
  forbiddenUnexplainedJargon: [
    'bronchoconstriction',
    'corticosteroid prophylaxis',
    'spirometry',
    'dyspnoea',
    'tachycardia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.38 },
  gatedIceSecrets: [
    {
      id: 'o8-sn1-ice-1',
      cueLabel: 'Adherence Secret: Skips brown daily preventer when chest feels clear',
      trustThreshold: 0.54,
      topicProbeKeywords: ['brown', 'preventer', 'daily', 'inhaler', 'routine', 'skip'],
      guardedHesitationReply:
        'I keep my puffers around, Nurse — when my chest feels fine I just get on with my shift and forget about them.',
      unlockedDisclosureText:
        'Honestly, I hardly ever touch the brown preventer when I feel well; I just rely on the blue reliever whenever my chest tightens up on a shift.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'o8-sn1-ice-2',
      cueLabel: 'Stigma Barrier: Embarrassed using large plastic spacer in front of delivery coworkers',
      trustThreshold: 0.67,
      topicProbeKeywords: ['spacer', 'plastic', 'work', 'colleagues', 'embarrassed', 'carry'],
      guardedHesitationReply:
        'That clear tube is a bit bulky to carry in a delivery van, Nurse, so I mostly leave it at home.',
      unlockedDisclosureText:
        'To tell you the truth, I feel really awkward pulling out a giant plastic spacer tube in front of the lads at the delivery depot — I worried they would tease me about it.',
      targetIndicatorCode: 'A4',
    },
  ],
  exchanges: [
    {
      id: 'o8-sn1-t1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Opening & Open Exploration of Home Routine (A1 / C1 / D1)',
      targetIndicatorCodes: ['A1', 'C1', 'D1'],
      patientCueText:
        'Morning Nurse, my chest feels so much looser today — I am just eager to get home and back to my delivery rounds.',
      patientHiddenContextForCoop:
        'Friendly but slightly hurried; respond well when asked openly how you currently use your inhalers.',
      expectedTaskGoal:
        'Greet warmly, signpost a quick 5-minute discharge inhaler check, and ask a single open question about his usual inhaler routine.',
      requiredTaskKeywords: ['inhalers', 'home', 'plan', 'routine'],
      gradeBPlusClinicianModel:
        'Good morning, Mr. Ahmed, I am really pleased your breathing feels much easier today. Before you head home, let us spend a few minutes checking your inhaler plan together so we can keep you out of hospital. Could you walk me through how you normally use your inhalers during a busy week at home?',
    },
    {
      id: 'o8-sn1-t2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy for Spacer Concern & Plain Preventer Explanation (A2 / B2 / E2)',
      targetIndicatorCodes: ['A2', 'B2', 'E2'],
      patientCueText:
        'Honestly, I only reach for the blue puffer when my chest gets tight. I hardly touch the brown one, and I feel silly pulling out that big plastic spacer tube in front of the lads at work.',
      patientHiddenContextForCoop:
        'Relieved when the nurse validates your privacy and suggests using the spacer just at home beside your toothbrush.',
      expectedTaskGoal:
        'Validate his workplace feeling empathetically, explain plainly how the daily brown preventer calms hidden airway swelling, suggest using the spacer at home morning and evening, and check how that feels.',
      requiredTaskKeywords: ['understandable', 'preventer', 'swelling', 'spacer', 'feel'],
      gradeBPlusClinicianModel:
        'Thank you for being so honest — it is completely understandable not wanting to carry a large plastic tube in front of colleagues. Your brown preventer works quietly every day to calm swelling inside your breathing tubes, which stops sudden flare-ups from building up. One practical option might be keeping the spacer beside your toothbrush at home for your morning and evening preventer puffs, while carrying just your small blue reliever at work. How would you feel about trying that routine?',
    },
    {
      id: 'o8-sn1-t3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Teach-Back, Red Flags & 48-Hour Follow-Up (E3 / E4 / E5)',
      targetIndicatorCodes: ['E3', 'E4', 'E5'],
      patientCueText:
        'Keeping the spacer by my toothbrush actually makes total sense! What warning signs mean I need urgent help again?',
      patientHiddenContextForCoop:
        'Engaged and ready to repeat back the key safety steps.',
      expectedTaskGoal:
        'State clear emergency warning signs (blue reliever lasting under 4 hours or trouble finishing sentences), confirm GP review within 2 working days, and invite teach-back.',
      requiredTaskKeywords: ['four hours', 'gp', 'two working days', 'own words'],
      gradeBPlusClinicianModel:
        'I am glad that feels workable for you. Two quick safety points to finish: please book a GP or asthma nurse review within two working days, and seek emergency care straight away if your blue reliever lasts less than four hours or you struggle to finish sentences. Just to make sure I have explained clearly, could you tell me in your own words what your morning plan and emergency signs are?',
    },
  ],
};

const MOCK_NURSING_OSCE_CARD_2: OetProfessionRolePlayCard = {
  profession: 'nursing',
  cardTitle: 'Nursing OSCE Card 2 · Post-Fall Discharge Safety-Netting & Anxious Daughter',
  clinicalSetting: 'Orthopaedic Step-Down Ward',
  patientPersonaName: 'Mrs. Sarah Jenkins, 54 (Patient’s Daughter)',
  patientGender: 'female',
  relationshipType: 'anxious_carer_or_relative',
  candidateBackgroundText:
    'Mrs. Jenkins’s 81-year-old father is discharging home after a minor fall with wrist bruising (no fracture). Mrs. Jenkins feels guilty and overwhelmed worrying he will fall again at night while she is at home with her own family.',
  candidateTaskBullets: [
    'Validate her exhaustion and worry empathetically without robotic reassurance.',
    'Explain clearly the practical home safety steps arranged (night-lights, blister pack, OT home hazard visit, alarm pendant).',
    'Collaboratively explore what support would ease pressure on her most.',
    'Confirm clear warning signs for return and check her understanding before discharge.',
  ],
  interlocutorSecretBrief:
    'You are Mrs. Sarah Jenkins (54). You work part-time and feel torn between caring for Dad and your teenagers. You worry you are failing him if he falls again at night. Feel supported when the nurse validates your effort and breaks the home safety plan into manageable steps.',
  forbiddenUnexplainedJargon: [
    'orthostatic hypotension',
    'polypharmacy',
    'ambulate',
    'analgesia',
    'anticholinergic',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'o8-sn2-ice-1',
      cueLabel: 'Home Hazard Worry: Dark hallway at 3 AM and confusing loose tablet bottles',
      trustThreshold: 0.55,
      topicProbeKeywords: ['hallway', 'night', 'tablets', 'bathroom', 'home', 'fall'],
      guardedHesitationReply:
        'We will figure something out once we get him back, Nurse... I just know evenings get tricky.',
      unlockedDisclosureText:
        'What really keeps me awake is his pitch-dark upstairs hallway at three in the morning and all those loose tablet bottles he mixes up when I am not there.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'o8-sn2-ice-2',
      cueLabel: 'Caregiver Guilt: Torn between part-time job, teenagers, and feeling she is failing Dad',
      trustThreshold: 0.68,
      topicProbeKeywords: ['guilt', 'alone', 'family', 'work', 'overwhelmed', 'sleep', 'failing'],
      guardedHesitationReply:
        'I am fine, Nurse, really — lots of daughters juggle work and parents, I just have to cope.',
      unlockedDisclosureText:
        'I work part-time and have two teenagers at home, and honestly I feel like I am failing Dad because I physically cannot be at his house every morning and night.',
      targetIndicatorCode: 'A2',
    },
  ],
  exchanges: [
    {
      id: 'o8-sn2-t1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Empathy Validation & Exploring Carer Worry (A2 / B1 / B2)',
      targetIndicatorCodes: ['A2', 'B1', 'B2'],
      patientCueText:
        'Nurse, I know Dad is medically cleared to go home today, but I honestly do not know how I will sleep tonight — what if he slips again on the way to the bathroom?',
      patientHiddenContextForCoop:
        'Tired and tearful. Respond warmly to authentic empathy and being asked what feels hardest.',
      expectedTaskGoal:
        'Acknowledge how heavy carrying that worry feels, praise her care, and ask what part of going home feels most overwhelming right now.',
      requiredTaskKeywords: ['hear', 'understandable', 'worries', 'home'],
      gradeBPlusClinicianModel:
        'I can hear how exhausting and worrying this has been for you, Mrs. Jenkins, and it is completely understandable to feel anxious about that first night back home. You have been looking after your dad so devotedly. What part of his evening or night routine worries you most right now?',
    },
    {
      id: 'o8-sn2-t2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Chunked Practical Home Safety Plan & Autonomy (C2 / E2 / E3)',
      targetIndicatorCodes: ['C2', 'E2', 'E3'],
      patientCueText:
        'It is the dark hallway at three in the morning and keeping track of all his tablets — I cannot be over there every single morning and night.',
      patientHiddenContextForCoop:
        'Relieved hearing about the sealed blister pack, hallway plug-in night-lights, and alarm pendant.',
      expectedTaskGoal:
        'Present practical safety layers in a short clear chunk (weekly pharmacy blister pack, hallway night-lights, OT home visit, alarm pendant) and pause to check how that sounds.',
      requiredTaskKeywords: ['blister pack', 'night-lights', 'pendant', 'occupational therapist', 'sound'],
      gradeBPlusClinicianModel:
        'You should not have to carry all of that alone. First, our pharmacist has arranged a sealed weekly blister pack so morning and evening tablets are clearly grouped. Second, our occupational therapist will visit this week to check loose rugs and help set up hallway night-lights, alongside a wearable alarm pendant that calls help at the press of a button. How does that support plan sound to you so far?',
    },
    {
      id: 'o8-sn2-t3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Red-Flag Safety-Netting & Collaborative Closure (A4 / E4 / E5)',
      targetIndicatorCodes: ['A4', 'E4', 'E5'],
      patientCueText:
        'Having the blister pack and alarm pendant takes such a weight off my shoulders. Is there anything urgent I should look out for over the next few days?',
      patientHiddenContextForCoop:
        'Calm, grateful, and ready to leave with written notes.',
      expectedTaskGoal:
        'Outline clear plain-English return red flags (new confusion, fainting, worsening wrist swelling, or another fall), advise pausing 30 seconds on bed edge, and check for final questions.',
      requiredTaskKeywords: ['confusion', 'fainting', 'thirty seconds', 'questions'],
      gradeBPlusClinicianModel:
        'I am so glad that brings some relief. Two final safety tips: reminding him to pause on the edge of the bed for thirty seconds before standing helps prevent sudden light-headedness, and please seek urgent review if he ever becomes newly confused, faints, or develops worsening swelling in his wrist. We have written all contact numbers on your discharge sheet — are there any other questions I can help with today?',
    },
  ],
};

/* ============================================================================
 * PART 4 — Master Lookup of All 5 Live Simulation Paper Sets (o8-m2 .. o8-m6)
 * ========================================================================== */

export const OET_ARENA_PAPER_SETS_BY_SLOT_ID: Record<
  string,
  OetArenaSimulationPaperSet
> = {
  'o8-m2': {
    listeningPaper: SHARED_FULL_MOCK_LISTENING,
    readingPartAPaper: SHARED_FULL_MOCK_READING_PART_A,
    readingPartsBCPaper: SHARED_FULL_MOCK_READING_PARTS_BC,
    writingCasePacketByProfession: {
      medicine: MOCK_MEDICINE_WRITING_PACKET,
      nursing: MOCK_NURSING_WRITING_PACKET,
    },
    speakingCardsByProfession: {
      medicine: [MOCK_MEDICINE_OSCE_CARD_1, MOCK_MEDICINE_OSCE_CARD_2],
      nursing: [MOCK_NURSING_OSCE_CARD_1, MOCK_NURSING_OSCE_CARD_2],
    },
  },
  'o8-m3': {
    listeningPaper: SHARED_FULL_MOCK_LISTENING,
    readingPartAPaper: SHARED_FULL_MOCK_READING_PART_A,
    readingPartsBCPaper: SHARED_FULL_MOCK_READING_PARTS_BC,
    writingCasePacketByProfession: {
      medicine: MOCK_MEDICINE_WRITING_PACKET,
      nursing: MOCK_NURSING_WRITING_PACKET,
    },
    speakingCardsByProfession: {
      medicine: [MOCK_MEDICINE_OSCE_CARD_1, MOCK_MEDICINE_OSCE_CARD_2],
      nursing: [MOCK_NURSING_OSCE_CARD_1, MOCK_NURSING_OSCE_CARD_2],
    },
  },
  'o8-m4': {
    readingPartAPaper: O8_M4_ASTHMA_PART_A_BLITZ,
  },
  'o8-m5': {
    writingCasePacketByProfession: {
      medicine: O8_M5_MEDICINE_GAUNTLET_PACKET,
      nursing: O8_M5_NURSING_GAUNTLET_PACKET,
    },
  },
  'o8-m6': {
    speakingCardsByProfession: {
      medicine: [MOCK_MEDICINE_OSCE_CARD_1, MOCK_MEDICINE_OSCE_CARD_2],
      nursing: [MOCK_NURSING_OSCE_CARD_1, MOCK_NURSING_OSCE_CARD_2],
    },
  },
};
