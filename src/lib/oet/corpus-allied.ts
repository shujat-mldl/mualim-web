import type {
  OetProfessionRolePlayCard,
  OetProfessionWritingCasePacket,
} from '../../types/oet.ts';

/**
 * Wave OET-D4 Allied Health Clinical Corpus:
 * Authentic CBLA-faithful Writing Case-Note Packets (O5 & O8-M5) and
 * Trust-Gated Virtual Standardized Patient OSCE Role-Play Cards (O6 & O8-M6)
 * for Pharmacy, Dentistry, and Physiotherapy.
 */

export type OetAlliedProfession = 'pharmacy' | 'dentistry' | 'physiotherapy';

function scopeWritingPacket(
  base: OetProfessionWritingCasePacket,
  prefix: string
): OetProfessionWritingCasePacket {
  return {
    ...base,
    caseNotes: base.caseNotes.map((note, idx) => ({
      ...note,
      id: `${prefix}-n${idx + 1}`,
    })),
  };
}

function scopeRolePlayCard(
  base: OetProfessionRolePlayCard,
  prefix: string
): OetProfessionRolePlayCard {
  return {
    ...base,
    exchanges: base.exchanges.map((ex, idx) => ({
      ...ex,
      id: `${prefix}-e${idx + 1}`,
    })),
    gatedIceSecrets: base.gatedIceSecrets
      ? [
          { ...base.gatedIceSecrets[0], id: `${prefix}-ice-1` },
          { ...base.gatedIceSecrets[1], id: `${prefix}-ice-2` },
        ]
      : undefined,
  };
}

/* ============================================================================
 * PART 1 — PHARMACY WRITING CASE-NOTE PACKETS (6 Distinct Clinical Scenarios)
 * ========================================================================== */

const PHARM_TRIPLE_WHAMMY_AKI: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'NSAID + Ramipril + Furosemide "Triple Whammy" AKI Alert — GP Prescriber Referral',
  patientHeaderLine: 'Mr. Graham Fletcher, DOB: 12/03/1956 (70 years)',
  recipientNameAndTitle: 'Dr. Helen Carter, General Practitioner',
  recipientAddressLines: [
    'Oakridge Medical Practice',
    '42 High Street, Leeds LS1 4AP',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the pharmacy clinical notes below, write an urgent referral letter to Dr. Helen Carter, General Practitioner, alerting her to a high-risk "Triple Whammy" acute kidney injury combination and requesting urgent renal blood monitoring and safe osteoarthritis analgesia review for Mr. Graham Fletcher.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'alert',
    'renal',
    'kidney',
    'ibuprofen',
    'analgesia',
  ],
  caseNotes: [
    {
      id: 'ph-tw-1',
      sectionHeading: 'Presenting Pharmacy Intervention',
      rawNoteText: 'Requested repeat OTC ibuprofen 400 mg TDS (taken daily x10/7 for knee osteoarthritis); pharmacist declined further sale due to high AKI risk.',
      expectedDecision: 'keep',
      clinicalKeywords: ['ibuprofen 400 mg', 'ten days', 'declined'],
      triageRationale: 'Core medication safety intervention triggering urgent prescriber alert.',
    },
    {
      id: 'ph-tw-2',
      sectionHeading: 'Concurrent Nephrotoxic Regimen',
      rawNoteText: 'Dispensed repeat Rx: ramipril 10 mg once daily, furosemide 40 mg once daily, and metformin 1000 mg twice daily (Triple Whammy + metformin lactic acidosis risk).',
      expectedDecision: 'keep',
      clinicalKeywords: ['ramipril 10 mg', 'furosemide 40 mg', 'metformin 1000 mg'],
      triageRationale: 'ACE inhibitor + loop diuretic + NSAID forms the classic nephrotoxic Triple Whammy.',
    },
    {
      id: 'ph-tw-3',
      sectionHeading: 'Red-Flag Symptoms Today',
      rawNoteText: 'c/o mild postural dizziness x2/7, reduced urine volume since yesterday, and bilateral ankle fatigue; afebrile, alert, BP in pharmacy 106/64 mmHg (usual ~134/78).',
      expectedDecision: 'keep',
      clinicalKeywords: ['dizziness', 'urine', '106/64'],
      triageRationale: 'Clinical volume depletion and falling BP signal active pre-renal AKI.',
    },
    {
      id: 'ph-tw-4',
      sectionHeading: 'Recent Baseline Labs (Summary Care Record)',
      rawNoteText: 'Baseline eGFR 51 mL/min (CKD stage 3a) and potassium 4.8 mmol/L checked 4/12 ago; no known drug allergies.',
      expectedDecision: 'keep',
      clinicalKeywords: ['51 mL/min', '4.8 mmol/L', 'no known drug allergies'],
      triageRationale: 'Pre-existing CKD 3a and upper-normal potassium heighten acute hyperkalaemia risk.',
    },
    {
      id: 'ph-tw-5',
      sectionHeading: 'Pharmacist Advice Given',
      rawNoteText: 'Counselled permanent NSAID cessation, steady oral hydration, sick-day rules, and supplied topical paracetamol/heat advice pending GP analgesia review.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hydration', 'stopped', 'analgesia'],
      triageRationale: 'Confirms immediate harm reduction already communicated.',
    },
    {
      id: 'ph-tw-6',
      sectionHeading: 'Requested Prescriber Actions',
      rawNoteText: 'Urgent same-day U&Es/eGFR and potassium check, temporary sick-day review of ramipril/furosemide/metformin if AKI confirmed, and renal-safe knee pain alternative.',
      expectedDecision: 'keep',
      clinicalKeywords: ['potassium', 'egfr', 'pain'],
      triageRationale: 'Explicit actionable clinical tasks for the GP.',
    },
    {
      id: 'ph-tw-7',
      sectionHeading: 'PMHx Summary',
      rawNoteText: 'Hypertension, type 2 diabetes mellitus, heart failure (preserved EF), and right knee osteoarthritis.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hypertension', 'diabetes', 'osteoarthritis'],
      triageRationale: 'Concise background explaining active prescriptions.',
    },
    {
      id: 'ph-tw-8',
      sectionHeading: 'Adherence Check',
      rawNoteText: 'Collects monthly prescriptions reliably and agreed to attend GP surgery this afternoon.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['afternoon', 'agreed'],
      triageRationale: 'Confirms patient safety-net engagement.',
    },
    {
      id: 'ph-tw-9',
      sectionHeading: 'Pharmacy Counter Small Talk (Distractor)',
      rawNoteText: 'Bought mint lozenges and mentioned his grandson won a school swimming medal.',
      expectedDecision: 'omit',
      clinicalKeywords: ['mint lozenges', 'swimming medal'],
      triageRationale: 'Non-clinical retail conversation.',
    },
    {
      id: 'ph-tw-10',
      sectionHeading: 'Past Remote Surgery (Distractor)',
      rawNoteText: 'Tonsillectomy in 1966; uncomplicated right inguinal hernia repair in 2001.',
      expectedDecision: 'omit',
      clinicalKeywords: ['tonsillectomy', 'hernia'],
      triageRationale: 'Remote surgical history irrelevant to AKI alert.',
    },
    {
      id: 'ph-tw-11',
      sectionHeading: 'Routine Screening (Distractor)',
      rawNoteText: 'Received seasonal flu vaccination at pharmacy last October.',
      expectedDecision: 'omit',
      clinicalKeywords: ['flu vaccination'],
      triageRationale: 'Routine vaccine record adds clutter.',
    },
    {
      id: 'ph-tw-12',
      sectionHeading: 'Loyalty Card Note (Distractor)',
      rawNoteText: 'Updated mobile SMS prescription-ready alert preference.',
      expectedDecision: 'omit',
      clinicalKeywords: ['sms', 'loyalty'],
      triageRationale: 'Administrative trivia to omit.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'OTC / Rx', expansion: 'over-the-counter / prescription' },
    { shorthand: 'TDS / OD / BD', expansion: 'three / once / twice daily (write in full in letters)' },
    { shorthand: 'AKI', expansion: 'acute kidney injury' },
    { shorthand: 'U&Es', expansion: 'urea and electrolytes' },
    { shorthand: '10/7 / 4/12', expansion: '10 days / 4 months' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '4/12 ago', parameterLabel: 'Baseline eGFR / K+', valueText: 'eGFR 51 mL/min (CKD 3a); K+ 4.8 mmol/L', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '4/12 ago', parameterLabel: 'Usual BP', valueText: '134/78 mmHg', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '10/7 ago', parameterLabel: 'OTC Exposure', valueText: 'Started self-medicating ibuprofen 400 mg TDS', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:15', parameterLabel: 'Pharmacy BP', valueText: '106/64 mmHg (marked fall with postural dizziness)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:15', parameterLabel: 'Urine Output', valueText: 'Reduced urine volume over past 24 hours', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:20', parameterLabel: 'High-Risk Rx Audit', valueText: 'Ramipril 10 mg + furosemide 40 mg + metformin 1000 mg BD', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:25', parameterLabel: 'Temp / Alertness', valueText: 'Afebrile; alert and oriented', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Oct 2025', parameterLabel: 'Seasonal Vaccine', valueText: 'Influenza jab completed (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Helen Carter
General Practitioner
Oakridge Medical Practice
42 High Street, Leeds LS1 4AP

18 May 2026

Dear Dr. Carter,

Re: Mr. Graham Fletcher, DOB: 12/03/1956

I am writing to refer Mr. Graham Fletcher urgently for same-day renal assessment and safe analgesia review following a high-risk nephrotoxic medication interaction.

Mr. Fletcher, who has hypertension, type 2 diabetes mellitus, heart failure, and knee osteoarthritis, presented today requesting further over-the-counter ibuprofen 400 mg three times daily after taking it daily for ten days. I declined further supply because he concurrently takes ramipril 10 mg once daily, furosemide 40 mg once daily, and metformin 1000 mg twice daily, with no known drug allergies.

Concerningly, he reports two days of postural dizziness and reduced urine output since yesterday, with a pharmacy blood pressure of 106/64 mmHg compared with his usual 134/78 mmHg. His baseline eGFR four months ago was already reduced at 51 mL/min with potassium 4.8 mmol/L, placing him at elevated risk of acute kidney injury, hyperkalaemia, and metformin accumulation.

I advised permanent cessation of ibuprofen, steady oral hydration, and attendance at your surgery this afternoon, which he agreed to do. Please arrange urgent urea, electrolytes, eGFR, and potassium checks alongside renal-safe osteoarthritis pain management.

Yours sincerely,

Amina Farooq
Clinical Pharmacist`,
  modelBodyWordCount: 176,
};

const PHARM_CLARITHROMYCIN_SIMVASTATIN: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'Clarithromycin + Simvastatin Rhabdomyolysis Alert — Urgent Prescriber Review',
  patientHeaderLine: 'Mrs. Brenda Patel, DOB: 08/11/1958 (67 years)',
  recipientNameAndTitle: 'Dr. Neil Armstrong, General Practitioner',
  recipientAddressLines: [
    'Brookside Surgery',
    '19 Meadow Lane, Manchester M20 2RN',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the pharmacy clinical notes below, write an urgent letter to Dr. Neil Armstrong, General Practitioner, alerting him to a severe clarithromycin-simvastatin interaction causing new proximal myalgia and requesting urgent creatine kinase testing and antibiotic/statin adjustment for Mrs. Brenda Patel.',
  expectedPurposeVerbsAndKeywords: [
    'alert',
    'refer',
    'clarithromycin',
    'simvastatin',
    'myopathy',
    'creatine kinase',
  ],
  caseNotes: [
    {
      id: 'ph-cs-1',
      sectionHeading: 'Prescription Safety Hold',
      rawNoteText: 'Walk-in centre prescribed clarithromycin 500 mg twice daily for 7 days (Day 4 today) for chest infection alongside repeat simvastatin 40 mg nightly (contraindicated CYP3A4 interaction).',
      expectedDecision: 'keep',
      clinicalKeywords: ['clarithromycin 500 mg', 'simvastatin 40 mg', 'cyp3a4'],
      triageRationale: 'Macrolide inhibition of simvastatin metabolism causes acute myopathy/rhabdomyolysis.',
    },
    {
      id: 'ph-cs-2',
      sectionHeading: 'Presenting Myopathy Red Flags',
      rawNoteText: 'Reports 48 hours of progressive bilateral thigh and shoulder muscle aching, weakness rising from chairs, and slightly darker tea-coloured urine this morning.',
      expectedDecision: 'keep',
      clinicalKeywords: ['thigh', 'weakness', 'dark', 'urine'],
      triageRationale: 'Proximal myalgia plus dark urine requires urgent creatine kinase and renal evaluation.',
    },
    {
      id: 'ph-cs-3',
      sectionHeading: 'Immediate Pharmacist Intervention',
      rawNoteText: 'Advised immediate suspension of both simvastatin 40 mg and clarithromycin pending GP review, encouraged generous oral fluids, and gave urgent ED safety-netting.',
      expectedDecision: 'keep',
      clinicalKeywords: ['suspended', 'fluids', 'emergency'],
      triageRationale: 'Documents urgent harm-reduction measures already taken.',
    },
    {
      id: 'ph-cs-4',
      sectionHeading: 'Allergies & Other Medicines',
      rawNoteText: 'Documented penicillin allergy (widespread urticarial rash); also takes amlodipine 5 mg once daily (dose-dependent CYP3A4 caution) and aspirin 75 mg daily.',
      expectedDecision: 'keep',
      clinicalKeywords: ['penicillin', 'amlodipine 5 mg', 'aspirin 75 mg'],
      triageRationale: 'Explains why clarithromycin was chosen and guides safe doxycycline alternative.',
    },
    {
      id: 'ph-cs-5',
      sectionHeading: 'Chest Infection Progress',
      rawNoteText: 'Cough and green sputum improving steadily; afebrile today with no breathlessness at rest.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['cough', 'improving'],
      triageRationale: 'Guides whether remaining antibiotic days should switch to doxycycline.',
    },
    {
      id: 'ph-cs-6',
      sectionHeading: 'Requested GP Action',
      rawNoteText: 'Urgent same-day creatine kinase (CK), renal function/eGFR, urine dipstick, switch remaining chest-infection course to doxycycline if indicated, and future statin reassessment.',
      expectedDecision: 'keep',
      clinicalKeywords: ['creatine kinase', 'doxycycline', 'renal'],
      triageRationale: 'Clear actionable clinical steps.',
    },
    {
      id: 'ph-cs-7',
      sectionHeading: 'Medical Background',
      rawNoteText: 'Hypercholesterolaemia, hypertension, and prior transient ischaemic attack (2022).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hypertension', 'ischaemic'],
      triageRationale: 'Explains statin indication for secondary prevention.',
    },
    {
      id: 'ph-cs-8',
      sectionHeading: 'Patient Understanding',
      rawNoteText: 'Daughter driving her straight to surgery; understands not to restart simvastatin until bloods clear.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['daughter', 'restart'],
      triageRationale: 'Confirms safe same-day transfer and comprehension.',
    },
    {
      id: 'ph-cs-9',
      sectionHeading: 'Retail Detail (Distractor)',
      rawNoteText: 'Purchased sugar-free throat pastilles and hand cream.',
      expectedDecision: 'omit',
      clinicalKeywords: ['pastilles', 'hand cream'],
      triageRationale: 'Unrelated retail purchase.',
    },
    {
      id: 'ph-cs-10',
      sectionHeading: 'Remote History (Distractor)',
      rawNoteText: 'Appendicectomy aged 18; cataract surgery left eye 2021.',
      expectedDecision: 'omit',
      clinicalKeywords: ['appendicectomy', 'cataract'],
      triageRationale: 'Irrelevant distant surgical history.',
    },
    {
      id: 'ph-cs-11',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Retired librarian who volunteers at a charity bookshop on Fridays.',
      expectedDecision: 'omit',
      clinicalKeywords: ['librarian', 'bookshop'],
      triageRationale: 'Non-clinical biographical detail.',
    },
    {
      id: 'ph-cs-12',
      sectionHeading: 'Normal Past Lab (Distractor)',
      rawNoteText: 'Routine thyroid TSH 1.8 mIU/L normal 9 months ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['tsh 1.8'],
      triageRationale: 'Irrelevant historical lab.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'CYP3A4', expansion: 'cytochrome P450 3A4 hepatic enzyme pathway' },
    { shorthand: 'CK', expansion: 'creatine kinase' },
    { shorthand: 'BD / ON', expansion: 'twice daily / at night' },
    { shorthand: 'TIA', expansion: 'transient ischaemic attack' },
    { shorthand: 'U&Es', expansion: 'urea and electrolytes' },
    { shorthand: 'ED', expansion: 'Emergency Department' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '4/7 ago', parameterLabel: 'Walk-in Rx', valueText: 'Clarithromycin 500 mg BD x7/7 started alongside simvastatin 40 mg', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2/7 ago', parameterLabel: 'Symptom Onset', valueText: 'New bilateral thigh and shoulder aching', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:40', parameterLabel: 'Muscle & Urine Check', valueText: 'Weakness rising from chair; darker tea-coloured urine', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:45', parameterLabel: 'Allergy & Meds', valueText: 'Penicillin allergy (urticaria); amlodipine 5 mg; aspirin 75 mg', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:50', parameterLabel: 'Pharmacy Action', valueText: 'Suspended simvastatin & clarithromycin; oral fluids advised', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 09:50', parameterLabel: 'Respiratory Status', valueText: 'Cough improving; afebrile; nil rest dyspnoea', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '9/12 ago', parameterLabel: 'Routine TSH', valueText: '1.8 mIU/L (normal — omit)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Today 09:55', parameterLabel: 'Safe Escort', valueText: 'Daughter driving directly to GP surgery today', clinicalSignificance: 'trend_synthesize' },
  ],
  modelGradeALetter: `Dr. Neil Armstrong
General Practitioner
Brookside Surgery
19 Meadow Lane, Manchester M20 2RN

20 May 2026

Dear Dr. Armstrong,

Re: Mrs. Brenda Patel, DOB: 08/11/1958

I am writing to refer Mrs. Brenda Patel urgently for same-day creatine kinase testing and medication review following a severe clarithromycin-simvastatin interaction causing suspected statin-induced myopathy.

Mrs. Patel, who has hypertension, hypercholesterolaemia, and a prior transient ischaemic attack, was prescribed clarithromycin 500 mg twice daily at a walk-in centre four days ago for a chest infection while continuing regular simvastatin 40 mg nightly. Due to strong CYP3A4 inhibition, she has developed 48 hours of progressive bilateral thigh and shoulder myalgia, weakness rising from chairs, and dark urine this morning.

Her regular medications also include amlodipine 5 mg once daily and aspirin 75 mg daily, and she has a documented penicillin allergy causing urticaria. Encouragingly, her cough is improving steadily.

I immediately advised her to suspend both simvastatin and clarithromycin, maintain generous oral fluids, and attend emergency care if muscle pain worsens; her daughter is driving her straight to your clinic, and she understands not to restart simvastatin until cleared.

Please arrange urgent creatine kinase, renal function, and urine checks, consider switching any remaining antibiotic course to doxycycline, and reassess long-term statin therapy once resolved.

Yours sincerely,

Zainab Hassan
Clinical Pharmacist`,
  modelBodyWordCount: 184,
};

const PHARM_WARFARIN_INR58_HOLD: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'Warfarin Supratherapeutic INR 5.8 — Urgent Anticoagulation Clinic Transfer/Alert',
  patientHeaderLine: 'Mr. Bernard Walsh, DOB: 15/06/1949 (76 years)',
  recipientNameAndTitle: 'The Duty Haematology Pharmacist, Anticoagulation Clinic',
  recipientAddressLines: [
    'St. Jude Acute Hospital',
    '100 Victoria Road, Bristol BS1 5EE',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'urgent_acute_transfer',
  writingTaskInstruction:
    'Using the community pharmacy notes below, write an urgent referral letter to the Duty Haematology Pharmacist at the Anticoagulation Clinic detailing Mr. Bernard Walsh’s supratherapeutic INR of 5.8 with minor gum bleeding and requesting urgent dosing guidance and safe antibiotic coordination.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'urgent',
    'anticoagulation',
    'inr',
    'warfarin',
  ],
  caseNotes: [
    {
      id: 'ph-wf-1',
      sectionHeading: 'Point-of-Care INR Alert',
      rawNoteText: 'Point-of-care CoaguChek INR today is 5.8 (target range 2.0–3.0 for non-valvular atrial fibrillation); stable at 2.4 four weeks ago on warfarin 4 mg once daily.',
      expectedDecision: 'keep',
      clinicalKeywords: ['5.8', '2.0', 'warfarin 4 mg', 'atrial fibrillation'],
      triageRationale: 'Supratherapeutic INR > 5.0 mandates immediate dosing intervention.',
    },
    {
      id: 'ph-wf-2',
      sectionHeading: 'Bleeding Screen Today',
      rawNoteText: 'Mild gum bleeding on toothbrushing and two new forearm bruises; nil epistaxis, nil haematuria, nil melaena, nil head trauma; BP 136/78 mmHg, HR 72 bpm.',
      expectedDecision: 'keep',
      clinicalKeywords: ['gum bleeding', 'bruises', 'no major bleeding'],
      triageRationale: 'Distinguishes minor mucocutaneous bleeding from major haemorrhage.',
    },
    {
      id: 'ph-wf-3',
      sectionHeading: 'Drug Interaction Precipitant',
      rawNoteText: 'Dentist prescribed oral metronidazole 400 mg three times daily 4 days ago for dental abscess (potent CYP2C9 inhibitor raising warfarin levels).',
      expectedDecision: 'keep',
      clinicalKeywords: ['metronidazole 400 mg', 'dental', 'cyp2c9'],
      triageRationale: 'Identifies reversible antibiotic interaction driving INR spike.',
    },
    {
      id: 'ph-wf-4',
      sectionHeading: 'Pharmacist Action Taken',
      rawNoteText: 'Advised withholding tonight’s and tomorrow’s warfarin doses pending clinic review, warned against OTC NSAIDs/aspirin, and gave strict ED red-flag bleeding rules.',
      expectedDecision: 'keep',
      clinicalKeywords: ['withhold', 'nsaids', 'emergency'],
      triageRationale: 'Essential immediate anticoagulation safety measures.',
    },
    {
      id: 'ph-wf-5',
      sectionHeading: 'Medications & Renal Status',
      rawNoteText: 'Also takes bisoprolol 5 mg once daily and atorvastatin 20 mg nightly; eGFR 68 mL/min (2/12 ago); no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['bisoprolol 5 mg', '68 mL/min', 'no known drug allergies'],
      triageRationale: 'Confirms renal safety for potential future DOAC switch.',
    },
    {
      id: 'ph-wf-6',
      sectionHeading: 'Requested Anticoagulation Plan',
      rawNoteText: 'Urgent confirmation of warfarin hold duration, oral vitamin K assessment if needed, 24–48 hour repeat INR, and consideration of switching to a DOAC once stable.',
      expectedDecision: 'keep',
      clinicalKeywords: ['vitamin k', 'repeat inr', 'doac'],
      triageRationale: 'Defines exact specialist clinic decisions needed.',
    },
    {
      id: 'ph-wf-7',
      sectionHeading: 'Yellow Book Verification',
      rawNoteText: 'Patient carries his yellow oral anticoagulation booklet and lives with his supportive wife.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['booklet', 'wife'],
      triageRationale: 'Confirms safe home monitoring support.',
    },
    {
      id: 'ph-wf-8',
      sectionHeading: 'Dental Pain Status',
      rawNoteText: 'Dental swelling resolving well; using paracetamol 1 g safely for mild discomfort.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['paracetamol'],
      triageRationale: 'Confirms safe analgesia choice.',
    },
    {
      id: 'ph-wf-9',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Left knee arthroscopy in 2005 with complete recovery.',
      expectedDecision: 'omit',
      clinicalKeywords: ['arthroscopy', '2005'],
      triageRationale: 'Irrelevant remote surgery.',
    },
    {
      id: 'ph-wf-10',
      sectionHeading: 'Hobby Note (Distractor)',
      rawNoteText: 'Grows prize dahlias at his local allotment.',
      expectedDecision: 'omit',
      clinicalKeywords: ['dahlias', 'allotment'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'ph-wf-11',
      sectionHeading: 'Routine Check (Distractor)',
      rawNoteText: 'Normal routine optician review last month.',
      expectedDecision: 'omit',
      clinicalKeywords: ['optician'],
      triageRationale: 'Unrelated optometry note.',
    },
    {
      id: 'ph-wf-12',
      sectionHeading: 'Admin Note (Distractor)',
      rawNoteText: 'Arrived 10 minutes early by community minibus.',
      expectedDecision: 'omit',
      clinicalKeywords: ['minibus'],
      triageRationale: 'Transport trivia to omit.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'INR', expansion: 'international normalised ratio' },
    { shorthand: 'CYP2C9', expansion: 'hepatic enzyme metabolising S-warfarin' },
    { shorthand: 'DOAC', expansion: 'direct oral anticoagulant' },
    { shorthand: 'AF', expansion: 'atrial fibrillation' },
    { shorthand: 'TDS / OD', expansion: 'three times daily / once daily' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '4/52 ago', parameterLabel: 'Baseline INR', valueText: '2.4 (therapeutic 2.0–3.0 on warfarin 4 mg OD)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '2/12 ago', parameterLabel: 'eGFR', valueText: '68 mL/min (DOAC eligible)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '4/7 ago', parameterLabel: 'Dental Rx', valueText: 'Metronidazole 400 mg TDS started for dental abscess', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:00', parameterLabel: 'Point-of-Care INR', valueText: '5.8 (supratherapeutic)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:05', parameterLabel: 'Bleeding Screen', valueText: 'Mild gum bleeding + 2 forearm bruises; nil major bleeding', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:10', parameterLabel: 'Pharmacy Action', valueText: 'Warfarin withheld; ED bleeding red flags given', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:10', parameterLabel: 'BP / HR', valueText: 'BP 136/78 mmHg; HR 72 bpm (stable)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Last month', parameterLabel: 'Optician Review', valueText: 'Normal vision check (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `The Duty Haematology Pharmacist
Anticoagulation Clinic
St. Jude Acute Hospital
100 Victoria Road, Bristol BS1 5EE

22 May 2026

Dear Colleague,

Re: Mr. Bernard Walsh, DOB: 15/06/1949

I am writing to refer Mr. Bernard Walsh urgently for anticoagulation review and dosing management following a supratherapeutic INR of 5.8 detected today.

Mr. Walsh takes warfarin 4 mg once daily for non-valvular atrial fibrillation (target INR 2.0 to 3.0) and was therapeutic at 2.4 four weeks ago. Four days ago, his dentist initiated oral metronidazole 400 mg three times daily for a dental abscess, precipitating CYP2C9 inhibition. Today he reports mild gum bleeding on brushing and two new forearm bruises, with no major bleeding or head trauma.

His regular medications include bisoprolol 5 mg once daily, atorvastatin 20 mg nightly, and safe oral paracetamol for resolving dental discomfort. Recent renal function is reassuring (eGFR 68 mL/min), he has no known drug allergies, carries his yellow anticoagulation booklet, and lives with his supportive wife.

I advised him to withhold warfarin pending your review, avoid over-the-counter NSAIDs, and attend emergency care immediately if bleeding escalates. Please advise regarding hold duration, oral vitamin K assessment, repeat INR within 48 hours, and potential transition to a DOAC once stable.

Yours faithfully,

Imran Siddiqui
Community Pharmacist`,
  modelBodyWordCount: 176,
};

const PHARM_BLISTER_PACK_DISCHARGE: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'Polypharmacy Webster Blister-Pack & Medicines Reconciliation — Community Pharmacy Handover',
  patientHeaderLine: 'Mrs. Eleanor Shaw, DOB: 27/04/1944 (82 years)',
  recipientNameAndTitle: 'Ms. Priya Nair, Responsible Community Pharmacist',
  recipientAddressLines: [
    'Highfield Village Pharmacy',
    '7 Market Square, York YO1 8SL',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the hospital pharmacy discharge notes below, write a discharge medicines reconciliation handover letter to Ms. Priya Nair, Community Pharmacist, detailing Mrs. Eleanor Shaw’s medication changes, newly initiated 7-day blister pack, and weekly delivery coordination.',
  expectedPurposeVerbsAndKeywords: [
    'hand over',
    'discharge',
    'blister pack',
    'medication',
    'reconciliation',
  ],
  caseNotes: [
    {
      id: 'ph-bp-1',
      sectionHeading: 'Admission & Adherence Cause',
      rawNoteText: 'Discharged today after 4-day admission for orthostatic fall linked to accidental double-dosing of unsorted home tablet bottles.',
      expectedDecision: 'keep',
      clinicalKeywords: ['discharged', 'fall', 'unsorted'],
      triageRationale: 'Establishes urgent clinical reason for monitored dosage system.',
    },
    {
      id: 'ph-bp-2',
      sectionHeading: 'Medications STOPPED in Hospital',
      rawNoteText: 'STOPPED doxazosin 4 mg daily (culprit postural hypotension) and amitriptyline 25 mg nightly (anticholinergic confusion risk).',
      expectedDecision: 'keep',
      clinicalKeywords: ['stopped', 'doxazosin', 'amitriptyline'],
      triageRationale: 'Critical deprescribing changes so community pharmacy halts old repeats.',
    },
    {
      id: 'ph-bp-3',
      sectionHeading: 'Active Discharge Regimen (Blister Pack)',
      rawNoteText: 'Morning: ramipril 5 mg once daily, furosemide 40 mg once daily, apixaban 2.5 mg twice daily (dose-reduced for age > 80 and weight 54 kg); Night: atorvastatin 20 mg.',
      expectedDecision: 'keep',
      clinicalKeywords: ['ramipril 5 mg', 'furosemide 40 mg', 'apixaban 2.5 mg', 'atorvastatin 20 mg'],
      triageRationale: 'Exact reconciled regimen and clinical rationale for reduced apixaban dose.',
    },
    {
      id: 'ph-bp-4',
      sectionHeading: 'Items Excluded From Blister Pack',
      rawNoteText: 'Alendronic acid 70 mg once weekly (Sunday morning upright with plain water) supplied in original foil strip to avoid daily dosing error.',
      expectedDecision: 'keep',
      clinicalKeywords: ['alendronic acid 70 mg', 'weekly', 'original'],
      triageRationale: 'Critical patient-safety separation of weekly bisphosphonate.',
    },
    {
      id: 'ph-bp-5',
      sectionHeading: 'Supply & Weekly Delivery Plan',
      rawNoteText: 'Discharged with 14-day sealed hospital blister pack (covers until 8 June 2026); requires ongoing weekly home delivery starting 9 June.',
      expectedDecision: 'keep',
      clinicalKeywords: ['14-day', 'weekly', 'delivery'],
      triageRationale: 'Concrete handover dates preventing therapy interruption.',
    },
    {
      id: 'ph-bp-6',
      sectionHeading: 'Allergy & Carer Support',
      rawNoteText: 'Allergic to trimethoprim (severe rash); lives alone with twice-weekly niece visits; consented to New Medicine Service phone check.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['trimethoprim', 'niece', 'consented'],
      triageRationale: 'Allergy alert and follow-up consent.',
    },
    {
      id: 'ph-bp-7',
      sectionHeading: 'Renal & Weight Summary',
      rawNoteText: 'Discharge weight 54 kg, eGFR 58 mL/min, lying/standing BP now stable at 128/74 mmHg.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['54 kg', '58 mL/min'],
      triageRationale: 'Supports reduced-dose apixaban verification.',
    },
    {
      id: 'ph-bp-8',
      sectionHeading: 'GP Follow-Up',
      rawNoteText: 'GP notified to update repeat template and review BP in 2 weeks.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['gp', 'two weeks'],
      triageRationale: 'Confirms primary-care alignment.',
    },
    {
      id: 'ph-bp-9',
      sectionHeading: 'Ward Catering (Distractor)',
      rawNoteText: 'Preferred weak decaf tea and sponge pudding on the ward.',
      expectedDecision: 'omit',
      clinicalKeywords: ['sponge pudding', 'decaf tea'],
      triageRationale: 'Irrelevant catering detail.',
    },
    {
      id: 'ph-bp-10',
      sectionHeading: 'Past Distant Job (Distractor)',
      rawNoteText: 'Worked as a primary school music teacher until 2004.',
      expectedDecision: 'omit',
      clinicalKeywords: ['music teacher', '2004'],
      triageRationale: 'Non-clinical biography.',
    },
    {
      id: 'ph-bp-11',
      sectionHeading: 'Normal Ward Test (Distractor)',
      rawNoteText: 'Admission chest X-ray and urine dipstick both clear.',
      expectedDecision: 'omit',
      clinicalKeywords: ['chest x-ray', 'dipstick'],
      triageRationale: 'Normal excluded ward tests add noise.',
    },
    {
      id: 'ph-bp-12',
      sectionHeading: 'Ward Location (Distractor)',
      rawNoteText: 'Discharged from Frailty Ward 2B Bed 7 at 11:30.',
      expectedDecision: 'omit',
      clinicalKeywords: ['ward 2b', 'bed 7'],
      triageRationale: 'Internal hospital bed numbers must be omitted.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'Med rec', expansion: 'medicines reconciliation' },
    { shorthand: 'MDS', expansion: 'monitored dosage system (blister pack)' },
    { shorthand: 'NMS', expansion: 'New Medicine Service' },
    { shorthand: 'BD / OD / ON', expansion: 'twice daily / once daily / at night' },
    { shorthand: 'eGFR', expansion: 'estimated glomerular filtration rate' },
    { shorthand: 'D/C', expansion: 'discharge' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Day 0 (Adm)', parameterLabel: 'Postural BP', valueText: '144/80 lying -> 104/60 standing (doxazosin culprit)', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 1', parameterLabel: 'Deprescribing', valueText: 'Stopped doxazosin 4 mg & amitriptyline 25 mg', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 2', parameterLabel: 'Renal / Weight', valueText: 'Weight 54 kg; eGFR 58 mL/min -> apixaban 2.5 mg BD', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Active Pack Meds', valueText: 'Ramipril 5 mg, furosemide 40 mg, apixaban 2.5 mg BD, atorvastatin 20 mg', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Excluded Weekly Item', valueText: 'Alendronic acid 70 mg weekly in original pack (Sundays)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Discharge Supply', valueText: '14-day blister pack until 8 June; start weekly delivery 9 June', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Allergy Status', valueText: 'Trimethoprim allergy (severe rash)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Routine CXR / Dip', valueText: 'Clear chest X-ray; negative urine dipstick (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Ms. Priya Nair
Responsible Community Pharmacist
Highfield Village Pharmacy
7 Market Square, York YO1 8SL

25 May 2026

Dear Ms. Nair,

Re: Mrs. Eleanor Shaw, DOB: 27/04/1944

I am writing to hand over the discharge medicines reconciliation and weekly blister-pack continuity for Mrs. Eleanor Shaw, who is being discharged home today following a four-day admission for an orthostatic fall linked to unsorted tablet bottles.

During admission, doxazosin 4 mg daily and amitriptyline 25 mg nightly were permanently stopped; please cancel any outstanding repeat supplies immediately. Her reconciled blister-pack regimen comprises ramipril 5 mg once daily, furosemide 40 mg once daily, apixaban 2.5 mg twice daily (appropriately dose-reduced for age over 80 and weight 54 kg; eGFR 58 mL/min), and atorvastatin 20 mg nightly.

To prevent accidental daily administration, alendronic acid 70 mg once weekly (Sunday mornings upright with plain water) has been supplied separately in its original foil strip. Please note a documented allergy to trimethoprim causing severe rash.

Mrs. Shaw leaves with a 14-day hospital blister pack covering until 8 June 2026. She lives alone with twice-weekly niece support, has consented to a New Medicine Service follow-up call, and has a GP blood-pressure check in two weeks. Please arrange ongoing weekly home delivery commencing 9 June 2026.

Yours sincerely,

Bilal Tariq
Lead Ward Pharmacist`,
  modelBodyWordCount: 181,
};

const PHARM_SLE_PREDNISOLONE_KNOWN_GP: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'SLE Prednisolone Self-Tapering & OTC Sedative Request — Known-GP Medication Alert',
  patientHeaderLine: 'Ms. Nadia Rahman, DOB: 14/09/1988 (37 years)',
  recipientNameAndTitle: 'Dr. Simon Clarke, General Practitioner',
  recipientAddressLines: [
    'Greenfield Surgery',
    '14 Park Road, Oxford OX1 3PT',
  ],
  recipientAudience: 'known_clinician',
  letterGenre: 'known_recipient_update',
  writingTaskInstruction:
    'Using the pharmacy notes below, write an urgent update letter to Ms. Nadia Rahman’s regular GP, Dr. Simon Clarke, alerting him that she has abruptly self-tapered the oral prednisolone you prescribed from 35 mg to 5 mg daily and requested over-the-counter sedating antihistamines for insomnia.',
  expectedPurposeVerbsAndKeywords: [
    'update',
    'alert',
    'prednisolone',
    'taper',
    'adrenal',
  ],
  caseNotes: [
    {
      id: 'ph-sle-1',
      sectionHeading: 'Abrupt Self-Tapering Alert',
      rawNoteText: 'Admitted cutting oral prednisolone you prescribed from 35 mg daily down to 5 mg daily over 3 days due to facial puffiness and insomnia (high risk of adrenal crisis & SLE flare).',
      expectedDecision: 'keep',
      clinicalKeywords: ['you prescribed', '35 mg', '5 mg', 'adrenal'],
      triageRationale: 'Dangerous abrupt steroid drop requiring urgent GP review.',
    },
    {
      id: 'ph-sle-2',
      sectionHeading: 'OTC Sedative Request Declined',
      rawNoteText: 'Requested OTC diphenhydramine 50 mg tablets for steroid-induced insomnia; pharmacist declined sale and explored root steroid concern instead.',
      expectedDecision: 'keep',
      clinicalKeywords: ['diphenhydramine', 'insomnia', 'declined'],
      triageRationale: 'Explains how pharmacist uncovered unsafe self-tapering.',
    },
    {
      id: 'ph-sle-3',
      sectionHeading: 'Early Withdrawal & Flare Symptoms',
      rawNoteText: 'Reports 2 days of severe fatigue, mild nausea, lightheadedness on standing, and returning wrist joint stiffness; afebrile, BP 102/66 mmHg.',
      expectedDecision: 'keep',
      clinicalKeywords: ['fatigue', 'nausea', '102/66', 'wrist'],
      triageRationale: 'Early adrenal insufficiency and lupus rebound symptoms.',
    },
    {
      id: 'ph-sle-4',
      sectionHeading: 'Immediate Pharmacist Safety Actions',
      rawNoteText: 'Issued NHS Steroid Emergency Card, advised resuming 35 mg morning dose with food today pending your same-day taper plan, and gave urgent ED red flags (vomiting/collapse).',
      expectedDecision: 'keep',
      clinicalKeywords: ['steroid emergency card', 'morning', 'vomiting'],
      triageRationale: 'Life-saving steroid safety-netting already initiated.',
    },
    {
      id: 'ph-sle-5',
      sectionHeading: 'Other Active Medicines',
      rawNoteText: 'Continuing hydroxychloroquine 200 mg twice daily and omeprazole 20 mg daily as you prescribed; no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hydroxychloroquine', 'omeprazole'],
      triageRationale: 'Confirms adherence to background DMARD and gastroprotection.',
    },
    {
      id: 'ph-sle-6',
      sectionHeading: 'Requested Known-GP Actions',
      rawNoteText: 'Urgent review today to establish a safe supervised prednisolone taper schedule, reassure regarding reversible steroid side effects, and address morning dosing/sleep hygiene.',
      expectedDecision: 'keep',
      clinicalKeywords: ['supervised', 'taper', 'today'],
      triageRationale: 'Clear collaborative plan with her known prescriber.',
    },
    {
      id: 'ph-sle-7',
      sectionHeading: 'Known Baseline History (Omit Known Baseline)',
      rawNoteText: 'Diagnosed with SLE in 2019 (ANA positive 1:640, anti-dsDNA positive); managed jointly with your practice since diagnosis.',
      expectedDecision: 'omit',
      clinicalKeywords: ['1:640', 'anti-dsdna', '2019'],
      triageRationale: 'Known GP already holds her 2019 diagnostic serology.',
    },
    {
      id: 'ph-sle-8',
      sectionHeading: 'Known Childhood History (Distractor)',
      rawNoteText: 'Childhood chickenpox aged 5 and braces removed aged 15.',
      expectedDecision: 'omit',
      clinicalKeywords: ['chickenpox', 'braces'],
      triageRationale: 'Irrelevant childhood history.',
    },
    {
      id: 'ph-sle-9',
      sectionHeading: 'Social Occupation (Distractor)',
      rawNoteText: 'Works as a digital illustrator and cycles along the canal path.',
      expectedDecision: 'omit',
      clinicalKeywords: ['illustrator', 'canal path'],
      triageRationale: 'Non-clinical hobby/occupation detail.',
    },
    {
      id: 'ph-sle-10',
      sectionHeading: 'Retail Purchase (Distractor)',
      rawNoteText: 'Bought lavender pillow spray and lip balm.',
      expectedDecision: 'omit',
      clinicalKeywords: ['lavender', 'lip balm'],
      triageRationale: 'Retail trivia.',
    },
    {
      id: 'ph-sle-11',
      sectionHeading: 'Normal Baseline DEXA (Distractor)',
      rawNoteText: 'Bone density scan 18 months ago showed normal T-scores.',
      expectedDecision: 'omit',
      clinicalKeywords: ['dexa', 't-scores'],
      triageRationale: 'Old normal scan already known to GP.',
    },
    {
      id: 'ph-sle-12',
      sectionHeading: 'Patient Agreement',
      rawNoteText: 'Understands adrenal risk now and agreed to call your reception immediately for a same-day slot.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['same-day', 'agreed'],
      triageRationale: 'Confirms patient buy-in.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'SLE', expansion: 'systemic lupus erythematosus' },
    { shorthand: 'OTC', expansion: 'over-the-counter' },
    { shorthand: 'DMARD', expansion: 'disease-modifying antirheumatic drug' },
    { shorthand: 'BD / OD', expansion: 'twice daily / once daily' },
    { shorthand: 'ED', expansion: 'Emergency Department' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '2/52 ago', parameterLabel: 'GP Prescribed Dose', valueText: 'Prednisolone 35 mg once daily for SLE flare', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '3/7 ago', parameterLabel: 'Self-Tapered Dose', valueText: 'Patient abruptly cut prednisolone 35 mg -> 5 mg daily', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:20', parameterLabel: 'OTC Request', valueText: 'Requested diphenhydramine 50 mg for insomnia (declined)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:25', parameterLabel: 'Withdrawal Symptoms', valueText: 'Severe fatigue, mild nausea, lightheadedness, wrist stiffness', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:25', parameterLabel: 'Pharmacy BP', valueText: '102/66 mmHg (low-normal; afebrile)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:30', parameterLabel: 'Safety Card Issued', valueText: 'NHS Steroid Emergency Card + advised morning dosing with food', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:30', parameterLabel: 'Other Meds', valueText: 'Hydroxychloroquine 200 mg BD & omeprazole 20 mg OD continued', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '18/12 ago', parameterLabel: 'Prior DEXA', valueText: 'Normal T-scores (already known to GP — omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Simon Clarke
General Practitioner
Greenfield Surgery
14 Park Road, Oxford OX1 3PT

26 May 2026

Dear Dr. Clarke,

Re: Ms. Nadia Rahman, DOB: 14/09/1988

I am writing to update you urgently regarding Ms. Nadia Rahman, who presented today after abruptly reducing the oral prednisolone you prescribed from 35 mg to 5 mg daily over three days, placing her at risk of adrenal crisis and lupus rebound.

Ms. Rahman initially requested over-the-counter diphenhydramine 50 mg for steroid-related insomnia. After I declined the sale, she shared that facial puffiness and sleeplessness led her to self-taper rapidly. Over the past two days, she has developed severe fatigue, mild nausea, lightheadedness on standing, and returning wrist stiffness, with a pharmacy blood pressure of 102/66 mmHg.

She continues taking hydroxychloroquine 200 mg twice daily and omeprazole 20 mg daily as you prescribed, with no known drug allergies.

Today I issued an NHS Steroid Emergency Card, advised her to take her morning prednisolone dose with food to ease insomnia pending your review, and explained emergency warning signs including persistent vomiting or collapse. She understands the adrenal risk and agreed to contact your practice immediately for a same-day appointment.

Please review her today to arrange a safe supervised steroid taper and discuss manageable side-effect support.

Yours sincerely,

Farhan Ali
Clinical Pharmacist`,
  modelBodyWordCount: 184,
};

const PHARM_PAED_ANTIBIOTIC_LAY: OetProfessionWritingCasePacket = {
  profession: 'pharmacy',
  caseTitle: 'Paediatric Amoxicillin Suspension Reconstitution & Missed-Dose Plan — Parent Advice Letter',
  patientHeaderLine: 'Ayaan Malik, DOB: 05/04/2022 (4 years)',
  recipientNameAndTitle: 'Mrs. Saima Malik (Mother of Ayaan Malik)',
  recipientAddressLines: [
    '28 Willow Avenue',
    'Reading RG1 5LT',
  ],
  recipientAudience: 'lay_patient_or_carer',
  letterGenre: 'lay_patient_carer_advice',
  writingTaskInstruction:
    'Using the pharmacy counselling notes below, write a warm, plain-English home-care letter to Mrs. Saima Malik explaining how to measure, store, and complete Ayaan’s five-day liquid antibiotic safely, what to do if a dose is missed, and when to seek urgent medical help.',
  expectedPurposeVerbsAndKeywords: [
    'advice',
    'guidance',
    'antibiotic',
    'medicine',
    'ayaan',
  ],
  forbiddenJargonForLayLetter: [
    'otitis media',
    'reconstitution',
    'paediatric suspension',
    't.d.s.',
    'q.d.s.',
    'pyrexia',
    'anaphylaxis',
    'gastroenteritis',
  ],
  caseNotes: [
    {
      id: 'ph-lay-1',
      sectionHeading: 'Prescription & Exact Measuring',
      rawNoteText: 'Amoxicillin 125 mg/5 mL liquid mixed by pharmacist today: give 5 mL three times daily (breakfast, afternoon, bedtime) for 5 full days using the marked oral syringe, never a kitchen spoon.',
      expectedDecision: 'keep',
      clinicalKeywords: ['5 mL', 'three times', 'five', 'syringe'],
      triageRationale: 'Exact dose, timing, duration, and accurate measuring device.',
    },
    {
      id: 'ph-lay-2',
      sectionHeading: 'Shaking & Safe Storage',
      rawNoteText: 'Shake the bottle well before every dose; store in a cool cupboard out of children’s reach (discard any leftover liquid after 7 days).',
      expectedDecision: 'keep',
      clinicalKeywords: ['shake', 'cool', 'children', 'seven days'],
      triageRationale: 'Prevents uneven dosing and accidental toddler ingestion.',
    },
    {
      id: 'ph-lay-3',
      sectionHeading: 'Missed-Dose & Full-Course Rule',
      rawNoteText: 'If a dose is forgotten, give it when remembered unless almost time for the next dose—never give a double dose; finish all 5 days even if earache settles after 2 days.',
      expectedDecision: 'keep',
      clinicalKeywords: ['double dose', 'finish', 'earache'],
      triageRationale: 'Prevents accidental overdose and relapse.',
    },
    {
      id: 'ph-lay-4',
      sectionHeading: 'Comfort & Mild Side Effects',
      rawNoteText: 'May give child paracetamol for ear pain or fever; mild loose tummy is common—offer plenty of water and yoghurt.',
      expectedDecision: 'keep',
      clinicalKeywords: ['paracetamol', 'water', 'tummy'],
      triageRationale: 'Reassures parent on expected comfort and mild tummy upset.',
    },
    {
      id: 'ph-lay-5',
      sectionHeading: 'Urgent Red Flags',
      rawNoteText: 'Stop medicine and seek urgent emergency help if itchy hives, swollen lips/face, or breathing trouble develop; see family doctor if fever lasts over 48 hours or ear pain worsens.',
      expectedDecision: 'keep',
      clinicalKeywords: ['swollen', 'breathing', '48 hours', 'family doctor'],
      triageRationale: 'Unmistakable lay allergy and non-improvement safety-netting.',
    },
    {
      id: 'ph-lay-6',
      sectionHeading: 'Pharmacist Support Contact',
      rawNoteText: 'Mother welcome to call or pop back to pharmacy anytime with questions.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['call', 'pharmacy'],
      triageRationale: 'Warm open-door community pharmacy support.',
    },
    {
      id: 'ph-lay-7',
      sectionHeading: 'Clinical Ear Note (Omit Jargon)',
      rawNoteText: 'GP note states acute bilateral suppurative otitis media with tympanic erythema.',
      expectedDecision: 'omit',
      clinicalKeywords: ['suppurative', 'tympanic'],
      triageRationale: 'Raw diagnostic jargon confuses carers.',
    },
    {
      id: 'ph-lay-8',
      sectionHeading: 'Batch / Dispensing Admin (Distractor)',
      rawNoteText: 'Dispensed from Batch AX9021 using 68 mL purified water at Dispensary Bench 2.',
      expectedDecision: 'omit',
      clinicalKeywords: ['ax9021', 'bench 2'],
      triageRationale: 'Internal dispensary log must be omitted.',
    },
    {
      id: 'ph-lay-9',
      sectionHeading: 'Child Hobby (Distractor)',
      rawNoteText: 'Ayaan carried a blue toy fire engine and waved at the counter staff.',
      expectedDecision: 'omit',
      clinicalKeywords: ['fire engine'],
      triageRationale: 'Non-clinical trivia.',
    },
    {
      id: 'ph-lay-10',
      sectionHeading: 'Past Birth Detail (Distractor)',
      rawNoteText: 'Born at full term weighing 3.3 kg in 2022.',
      expectedDecision: 'omit',
      clinicalKeywords: ['3.3 kg'],
      triageRationale: 'Unrelated birth weight.',
    },
    {
      id: 'ph-lay-11',
      sectionHeading: 'Allergy Check',
      rawNoteText: 'No known allergies to penicillin; tolerates banana flavour well.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['allergies'],
      triageRationale: 'Confirms safe baseline.',
    },
    {
      id: 'ph-lay-12',
      sectionHeading: 'Parent Transport (Distractor)',
      rawNoteText: 'Walked 5 minutes from the nursery next door.',
      expectedDecision: 'omit',
      clinicalKeywords: ['nursery next door'],
      triageRationale: 'Irrelevant travel note.',
    },
  ],
  shorthandGlossary: [
    { shorthand: '5 mL', expansion: 'five millilitres measured with oral syringe' },
    { shorthand: 'TDS', expansion: 'three times daily (never write TDS to parents)' },
    { shorthand: 'OTC', expansion: 'over-the-counter' },
    { shorthand: 'GP', expansion: 'family doctor' },
    { shorthand: '48h', expansion: '48 hours' },
    { shorthand: 'NKDA', expansion: 'no known medicine allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Today', parameterLabel: 'Liquid Dose', valueText: '5 mL three times daily for 5 full days via oral syringe', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Mixing & Storage', valueText: 'Shake well before each dose; store cool out of reach; discard after 7 days', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Missed-Dose Rule', valueText: 'Give when remembered unless near next dose; never double dose', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Symptom Comfort', valueText: 'Child paracetamol for earache/fever; extra fluids for mild loose tummy', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Emergency Red Flags', valueText: 'Stop and get emergency help for rash/hives, swollen lips, or breathing trouble', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '48h Check', parameterLabel: 'GP Review Trigger', valueText: 'See family doctor if fever lasts over 48 hours or pain worsens', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Dispensary', parameterLabel: 'Batch & Bench', valueText: 'Batch AX9021, Bench 2 (omit)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: '2022', parameterLabel: 'Birth Weight', valueText: '3.3 kg full term (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Mrs. Saima Malik
28 Willow Avenue
Reading RG1 5LT

27 May 2026

Dear Mrs. Malik,

I am writing to share clear home guidance for giving Ayaan’s liquid antibiotic medicine safely for his ear infection following your visit to our pharmacy today.

Please shake the bottle well before every dose and measure exactly 5 mL using the marked oral syringe provided rather than a kitchen spoon. Give one dose three times a day—at breakfast, mid-afternoon, and bedtime—for all five days, even once his earache feels much better after a couple of days. Keep the bottle in a cool place well out of children’s reach, and safely discard any leftover liquid after seven days.

If you ever forget a dose, simply give it when you remember unless it is nearly time for the next one; please never give a double dose. You may offer child paracetamol for ear comfort, and extra water helps if his tummy becomes slightly loose. He has no known medicine allergies.

Please contact your family doctor if his fever lasts beyond 48 hours or pain worsens, and seek emergency help straight away if itchy hives, swollen lips, or breathing trouble appear. Feel free to call our pharmacy anytime.

Yours sincerely,

Hina Qureshi
Community Pharmacist`,
  modelBodyWordCount: 185,
};

/* ============================================================================
 * PART 2 — DENTISTRY WRITING CASE-NOTE PACKETS (6 Distinct Clinical Scenarios)
 * Uses official FDI two-digit tooth notation (26, 38, 45, 46) & Dentist sign-off
 * ========================================================================== */

const DENT_TOOTH26_ENDODONTIC: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Tooth 26 Periapical Radiolucency & Palatal Sinus Tract — Endodontist Referral',
  patientHeaderLine: 'Mr. Oliver Grant, DOB: 19/08/1979 (46 years)',
  recipientNameAndTitle: 'Dr. Mei-Ling Chen, Specialist Endodontist',
  recipientAddressLines: [
    'Parkview Endodontic Referral Practice',
    '15 Harley Mews, London W1G 9EF',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the dental clinical notes below, write a referral letter to Dr. Mei-Ling Chen, Specialist Endodontist, requesting specialist root-canal retreatment assessment for Mr. Oliver Grant’s symptomatic upper left first molar (tooth 26).',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'endodontic',
    'tooth 26',
    'retreatment',
    'root-canal',
  ],
  caseNotes: [
    {
      id: 'dn-26-1',
      sectionHeading: 'Presenting Complaint (Tooth 26)',
      rawNoteText: '3-week history of dull throbbing pain on biting at upper left first molar (tooth 26) and intermittent salty discharge from a small palatal gum boil.',
      expectedDecision: 'keep',
      clinicalKeywords: ['tooth 26', 'biting', 'palatal', 'three weeks'],
      triageRationale: 'Core clinical signs of chronic apical periodontitis with sinus tract.',
    },
    {
      id: 'dn-26-2',
      sectionHeading: 'Prior Endodontic History',
      rawNoteText: 'Emergency root-canal therapy performed on tooth 26 overseas 3 years ago; advised to place a definitive full-coverage crown but patient delayed and never returned for cuspal coverage.',
      expectedDecision: 'keep',
      clinicalKeywords: ['three years ago', 'crown', 'coronal'],
      triageRationale: 'Explains probable coronal microleakage and canal reinfection.',
    },
    {
      id: 'dn-26-3',
      sectionHeading: 'Clinical & Radiographic Findings',
      rawNoteText: 'Tooth 26 tender to vertical percussion; palatal sinus tract traced with gutta-percha cone; periapical radiograph shows 6 mm radiolucency around mesiobuccal root and suspected missed MB2 canal; restorable crown structure with no vertical root fracture seen.',
      expectedDecision: 'keep',
      clinicalKeywords: ['percussion', '6 mm', 'mb2', 'radiolucency'],
      triageRationale: 'Objective endodontic diagnosis confirming complex MB2 retreatment need.',
    },
    {
      id: 'dn-26-4',
      sectionHeading: 'Interim Dental Care Provided',
      rawNoteText: 'Adjusted high occlusal contact lightly, enclosed digital periapical radiograph, advised ibuprofen 400 mg or paracetamol 1 g as needed, and withheld antibiotics as no spreading cellulitis or fever.',
      expectedDecision: 'keep',
      clinicalKeywords: ['radiograph', 'antibiotics', 'occlusal'],
      triageRationale: 'Demonstrates antimicrobial stewardship and shared diagnostic imaging.',
    },
    {
      id: 'dn-26-5',
      sectionHeading: 'Medical History & Allergies',
      rawNoteText: 'Fit and well; takes no regular medications; allergic to latex (contact rash); non-smoker.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['latex', 'non-smoker'],
      triageRationale: 'Crucial rubber-dam safety alert (use nitrile dam!).',
    },
    {
      id: 'dn-26-6',
      sectionHeading: 'Requested Specialist Action',
      rawNoteText: 'CBCT assessment, specialist microscope-assisted root-canal retreatment of tooth 26 (including MB2 location), and return to our practice for definitive crown placement.',
      expectedDecision: 'keep',
      clinicalKeywords: ['cbct', 'microscope', 'crown'],
      triageRationale: 'Defines exact specialist workflow and restorative handover back.',
    },
    {
      id: 'dn-26-7',
      sectionHeading: 'Periodontal Baseline',
      rawNoteText: 'Generalised probing depths 2–3 mm with good oral hygiene and motivated to save tooth 26.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['probing', 'save'],
      triageRationale: 'Confirms favourable periodontal prognosis.',
    },
    {
      id: 'dn-26-8',
      sectionHeading: 'Patient Consent',
      rawNoteText: 'Discussed retreatment versus extraction; eager to retain tooth 26.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['retain'],
      triageRationale: 'Establishes patient preference.',
    },
    {
      id: 'dn-26-9',
      sectionHeading: 'Past Minor Fillings (Distractor)',
      rawNoteText: 'Small intact composite restorations on teeth 14 and 36 placed in 2016.',
      expectedDecision: 'omit',
      clinicalKeywords: ['teeth 14', '2016'],
      triageRationale: 'Sound unrelated restorations add clutter.',
    },
    {
      id: 'dn-26-10',
      sectionHeading: 'Social Occupation (Distractor)',
      rawNoteText: 'Architect who recently returned from a skiing trip in Austria.',
      expectedDecision: 'omit',
      clinicalKeywords: ['architect', 'austria'],
      triageRationale: 'Irrelevant travel/occupation trivia.',
    },
    {
      id: 'dn-26-11',
      sectionHeading: 'Routine Hygiene (Distractor)',
      rawNoteText: 'Booked routine hygienist polish next October.',
      expectedDecision: 'omit',
      clinicalKeywords: ['next october'],
      triageRationale: 'Unrelated future appointment.',
    },
    {
      id: 'dn-26-12',
      sectionHeading: 'Orthodontic Childhood History (Distractor)',
      rawNoteText: 'Wore fixed orthodontic braces aged 13 to 15.',
      expectedDecision: 'omit',
      clinicalKeywords: ['orthodontic braces'],
      triageRationale: 'Remote teenage orthodontics irrelevant.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'Tooth 26', expansion: 'upper left first molar (FDI two-digit notation)' },
    { shorthand: 'MB2', expansion: 'second mesiobuccal root canal' },
    { shorthand: 'TTP', expansion: 'tender to percussion' },
    { shorthand: 'PA / CBCT', expansion: 'periapical radiograph / cone-beam CT' },
    { shorthand: 'GP cone', expansion: 'gutta-percha tracing cone' },
    { shorthand: 'FDI', expansion: 'Fédération Dentaire Internationale tooth numbering' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '3y ago', parameterLabel: 'Prior Treatment (Tooth 26)', valueText: 'Root-canal therapy overseas; definitive crown never placed', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '3/52 ago', parameterLabel: 'Symptom Onset', valueText: 'Throbbing pain on biting + intermittent palatal sinus discharge', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Percussion & Mobility', valueText: 'Tooth 26 TTP+; nil mobility; probing depths 2–3 mm', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'PA Radiograph', valueText: '6 mm mesiobuccal periapical radiolucency; probable missed MB2 canal', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Restorability Check', valueText: 'Adequate coronal tooth structure; nil vertical fracture seen', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Allergy Alert', valueText: 'Latex allergy (use nitrile rubber dam)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Systemic Check', valueText: 'Afebrile; nil facial swelling -> antibiotics appropriately withheld', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2016', parameterLabel: 'Other Teeth (14, 36)', valueText: 'Intact minor composite fillings (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Mei-Ling Chen
Specialist Endodontist
Parkview Endodontic Referral Practice
15 Harley Mews, London W1G 9EF

18 May 2026

Dear Dr. Chen,

Re: Mr. Oliver Grant, DOB: 19/08/1979

I am writing to refer Mr. Oliver Grant for specialist endodontic assessment and root-canal retreatment of his upper left first molar (tooth 26).

Mr. Grant presented with a three-week history of dull throbbing pain on biting and intermittent salty discharge from a palatal sinus tract adjacent to tooth 26. He underwent emergency root-canal therapy overseas three years ago, though a recommended definitive crown was never placed, likely permitting coronal microleakage.

Clinically, tooth 26 is tender to vertical percussion with a palatal sinus tract traced by gutta-percha cone. The enclosed periapical radiograph demonstrates a 6 mm periapical radiolucency around the mesiobuccal root with a suspected missed MB2 canal. Periodontal probing depths remain healthy (2 to 3 mm) with restorable tooth structure and no vertical fracture evident.

I lightly adjusted occlusal contact and appropriately withheld antibiotics as there is no spreading infection or fever. He is a healthy non-smoker on no regular medications, though please note a latex allergy requiring a nitrile rubber dam.

Mr. Grant is keen to save and retain tooth 26. I would appreciate CBCT evaluation and microscope-assisted retreatment before returning him to our practice for definitive crown placement.

Yours sincerely,

Dr. Salman Qureshi
Dental Surgeon`,
  modelBodyWordCount: 190,
};

const DENT_TOOTH38_IMPACTED_OMFS: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Horizontally Impacted Tooth 38 Near Inferior Alveolar Nerve — OMFS Referral',
  patientHeaderLine: 'Ms. Hannah Reid, DOB: 03/05/1998 (28 years)',
  recipientNameAndTitle: 'Mr. David Thornton, Consultant Oral & Maxillofacial Surgeon',
  recipientAddressLines: [
    'Department of Oral & Maxillofacial Surgery',
    'Royal Infirmary Hospital, Edinburgh EH16 4SA',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the dental notes below, write a referral letter to Mr. David Thornton, Consultant Oral & Maxillofacial Surgeon, requesting specialist surgical assessment and possible coronectomy or extraction of Ms. Hannah Reid’s recurrently infected impacted lower left wisdom tooth (tooth 38).',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'surgical',
    'tooth 38',
    'impacted',
    'pericoronitis',
  ],
  caseNotes: [
    {
      id: 'dn-38-1',
      sectionHeading: 'Recurrent Pericoronitis History',
      rawNoteText: 'Three acute episodes of painful pericoronitis affecting partially erupted lower left third molar (tooth 38) over the past 10 months despite meticulous salt-water irrigation.',
      expectedDecision: 'keep',
      clinicalKeywords: ['three', 'pericoronitis', 'tooth 38', 'ten months'],
      triageRationale: 'Meets NICE surgical removal criteria for recurrent pericoronitis.',
    },
    {
      id: 'dn-38-2',
      sectionHeading: 'Panoramic Radiograph High-Risk Nerve Signs',
      rawNoteText: 'Enclosed OPG shows horizontally impacted tooth 38 with root-apex darkening and loss of the white cortical border of the inferior alveolar nerve canal (high IDN injury risk), plus distal caries beginning on adjacent tooth 37.',
      expectedDecision: 'keep',
      clinicalKeywords: ['horizontally impacted', 'inferior alveolar nerve', 'tooth 37', 'opg'],
      triageRationale: 'Mandates hospital OMFS CBCT and coronectomy versus surgical extraction evaluation.',
    },
    {
      id: 'dn-38-3',
      sectionHeading: 'Current Episode Stabilization',
      rawNoteText: 'Current mild flare settled after local saline irrigation and chlorhexidine 0.2% mouthwash; nil trismus, nil floor-of-mouth swelling, afebrile.',
      expectedDecision: 'keep',
      clinicalKeywords: ['saline', 'chlorhexidine', 'trismus'],
      triageRationale: 'Confirms acute infection controlled for planned outpatient surgical review.',
    },
    {
      id: 'dn-38-4',
      sectionHeading: 'Medical History & Allergies',
      rawNoteText: 'Mild intermittent asthma (uses salbutamol inhaler occasionally); non-smoker; allergic to codeine (severe nausea); no drug allergies to local anaesthetics.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['asthma', 'codeine'],
      triageRationale: 'Guides safe post-operative analgesia planning.',
    },
    {
      id: 'dn-38-5',
      sectionHeading: 'Requested OMFS Action',
      rawNoteText: 'Hospital CBCT evaluation of nerve proximity and surgical management (extraction versus coronectomy) of tooth 38 to prevent further pericoronitis and protect tooth 37.',
      expectedDecision: 'keep',
      clinicalKeywords: ['cbct', 'coronectomy', 'extraction'],
      triageRationale: 'Explicit specialist surgical deliverables.',
    },
    {
      id: 'dn-38-6',
      sectionHeading: 'Patient Preference',
      rawNoteText: 'Anxious regarding nerve numbness; aware of potential coronectomy option and keen for specialist discussion.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['numbness'],
      triageRationale: 'Prepares surgeon for informed consent conversation.',
    },
    {
      id: 'dn-38-7',
      sectionHeading: 'Opposing Arch Check',
      rawNoteText: 'Upper left wisdom tooth (tooth 28) is absent congenitally; other third molars 18 and 48 fully erupted and symptom-free.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['tooth 28', 'symptom-free'],
      triageRationale: 'Confirms surgical scope is isolated to tooth 38.',
    },
    {
      id: 'dn-38-8',
      sectionHeading: 'Oral Hygiene',
      rawNoteText: 'Good plaque control elsewhere with low bleeding on probing.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['hygiene'],
      triageRationale: 'Confirms surgical suitability.',
    },
    {
      id: 'dn-38-9',
      sectionHeading: 'Past Childhood Note (Distractor)',
      rawNoteText: 'Fissure sealants placed on first molars aged 8.',
      expectedDecision: 'omit',
      clinicalKeywords: ['fissure sealants'],
      triageRationale: 'Irrelevant childhood preventive note.',
    },
    {
      id: 'dn-38-10',
      sectionHeading: 'Lifestyle Trivia (Distractor)',
      rawNoteText: 'Trains for half-marathons and plays cello in an amateur orchestra.',
      expectedDecision: 'omit',
      clinicalKeywords: ['half-marathons', 'cello'],
      triageRationale: 'Personal hobbies add clutter.',
    },
    {
      id: 'dn-38-11',
      sectionHeading: 'Cosmetic Note (Distractor)',
      rawNoteText: 'Completed home tray tooth-whitening 2 years ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['whitening'],
      triageRationale: 'Irrelevant cosmetic history.',
    },
    {
      id: 'dn-38-12',
      sectionHeading: 'Admin Note (Distractor)',
      rawNoteText: 'Requested Thursday appointments after 14:00.',
      expectedDecision: 'omit',
      clinicalKeywords: ['thursday'],
      triageRationale: 'Scheduling trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'Tooth 38 / 37', expansion: 'lower left third / second molar (FDI notation)' },
    { shorthand: 'OPG', expansion: 'orthopantomogram (panoramic dental X-ray)' },
    { shorthand: 'IDN / IAN', expansion: 'inferior dental / alveolar nerve' },
    { shorthand: 'CBCT', expansion: 'cone-beam computed tomography' },
    { shorthand: 'OMFS', expansion: 'Oral & Maxillofacial Surgery' },
    { shorthand: 'CHX', expansion: 'chlorhexidine mouthwash' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '10/12 ago', parameterLabel: 'Pericoronitis #1', valueText: 'Acute left retromolar pain; settled with saline irrigation', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '5/12 ago', parameterLabel: 'Pericoronitis #2', valueText: 'Recurrent episode requiring topical irrigation', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Pericoronitis #3', valueText: 'Mild localized flare; nil trismus or swelling; CHX 0.2% given', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'OPG Radiograph', valueText: 'Horizontally impacted tooth 38; root darkening + lost canal border', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Adjacent Tooth 37', valueText: 'Early distal caries adjacent to impacted 38 crown', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Other Wisdom Teeth', valueText: 'Tooth 28 absent; teeth 18 & 48 erupted and symptom-free', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Medical & Allergy', valueText: 'Mild asthma (PRN salbutamol); codeine allergy (nausea)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2y ago', parameterLabel: 'Cosmetic Note', valueText: 'Home tray whitening (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Mr. David Thornton
Consultant Oral & Maxillofacial Surgeon
Department of Oral & Maxillofacial Surgery
Royal Infirmary Hospital, Edinburgh EH16 4SA

20 May 2026

Dear Mr. Thornton,

Re: Ms. Hannah Reid, DOB: 03/05/1998

I am writing to refer Ms. Hannah Reid for specialist surgical assessment and management of a horizontally impacted lower left third molar (tooth 38) causing recurrent pericoronitis.

Over the past ten months, Ms. Reid has experienced three episodes of painful pericoronitis at partially erupted tooth 38 despite good oral hygiene. The current mild flare settled with saline irrigation and chlorhexidine 0.2% mouthwash, with no trismus or facial swelling. Tooth 28 is congenitally absent, while teeth 18 and 48 remain symptom-free.

The enclosed OPG demonstrates horizontally impacted tooth 38 with root-apex darkening and loss of the white cortical border of the inferior alveolar nerve canal, alongside early distal caries on adjacent tooth 37.

Medically, Ms. Reid is a non-smoker with mild asthma using occasional salbutamol and has a documented allergy to codeine causing severe nausea. She is understandably anxious about temporary or permanent nerve numbness and is already aware of potential coronectomy options.

I would greatly appreciate hospital CBCT assessment and specialist surgical management (coronectomy versus extraction) of tooth 38 to resolve recurrent infection and protect adjacent tooth 37.

Yours sincerely,

Dr. Ayesha Mahmood
Dentist`,
  modelBodyWordCount: 178,
};

const DENT_TONGUE_ULCER_2WW: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Non-Healing Lateral Tongue Ulcer (4 Weeks) — Urgent 2-Week-Wait OMFS Referral',
  patientHeaderLine: 'Mr. Tariq Anwar, DOB: 07/02/1962 (64 years)',
  recipientNameAndTitle: 'The Urgent Oral Cancer Triage Team, Oral & Maxillofacial Surgery',
  recipientAddressLines: [
    'Northern Teaching Hospital',
    '85 University Road, Sheffield S10 2TH',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'urgent_acute_transfer',
  writingTaskInstruction:
    'Using the dental clinical notes below, write an urgent two-week-wait referral letter to the Urgent Oral Cancer Triage Team requesting rapid biopsy and specialist evaluation of Mr. Tariq Anwar’s persistent indurated right lateral tongue ulcer.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'urgent',
    'two-week',
    'tongue ulcer',
    'biopsy',
  ],
  caseNotes: [
    {
      id: 'dn-tu-1',
      sectionHeading: 'Suspicious Oral Lesion',
      rawNoteText: '14 mm x 10 mm painless, non-healing ulcer on right posterior lateral border of tongue present for 4 weeks with firm rolled indurated margins and patchy surrounding erythroleukoplakia.',
      expectedDecision: 'keep',
      clinicalKeywords: ['14 mm', 'four weeks', 'indurated', 'erythroleukoplakia'],
      triageRationale: 'Classic high-risk red-flag lesion meeting urgent 2WW oral cancer referral criteria.',
    },
    {
      id: 'dn-tu-2',
      sectionHeading: 'Elimination of Local Trauma',
      rawNoteText: 'Smoothed slightly sharp lingual cusp of tooth 46 two weeks ago, yet ulcer failed to shrink and margins became firmer on review today.',
      expectedDecision: 'keep',
      clinicalKeywords: ['tooth 46', 'two weeks ago', 'failed to'],
      triageRationale: 'Confirms lesion persisted despite removing local dental trauma.',
    },
    {
      id: 'dn-tu-3',
      sectionHeading: 'Lymph Node & Risk Profile',
      rawNoteText: 'Palpable, firm, non-tender 1.5 cm right submandibular lymph node; 35 pack-year smoking history (15 cigarettes/day) and regular betel quid (paan) chewing for 20 years; nil weight loss or dysphagia.',
      expectedDecision: 'keep',
      clinicalKeywords: ['submandibular', 'smoking', 'betel'],
      triageRationale: 'Regional lymphadenopathy plus tobacco/areca-nut risk strongly elevates urgency.',
    },
    {
      id: 'dn-tu-4',
      sectionHeading: 'Medical History & Allergies',
      rawNoteText: 'Type 2 diabetes (metformin 500 mg twice daily) and hypertension (amlodipine 5 mg once daily); no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['metformin 500 mg', 'amlodipine 5 mg', 'no known drug allergies'],
      triageRationale: 'Essential baseline for biopsy/surgical planning.',
    },
    {
      id: 'dn-tu-5',
      sectionHeading: 'Patient Communication & Consent',
      rawNoteText: 'Informed candidly that persistent ulcer requires urgent hospital biopsy to rule out serious disease including oral cancer; clinical photograph enclosed; supportive wife aware and able to attend.',
      expectedDecision: 'keep',
      clinicalKeywords: ['informed', 'photograph', 'wife'],
      triageRationale: 'Mandatory 2WW safety communication so hospital knows patient expects urgent biopsy.',
    },
    {
      id: 'dn-tu-6',
      sectionHeading: 'Requested Urgent Action',
      rawNoteText: 'Urgent two-week-wait specialist examination, incisional biopsy, and regional staging assessment.',
      expectedDecision: 'keep',
      clinicalKeywords: ['two-week-wait', 'biopsy'],
      triageRationale: 'Explicit urgent clinical action.',
    },
    {
      id: 'dn-tu-7',
      sectionHeading: 'Cessation Counselling',
      rawNoteText: 'Strongly advised tobacco and betel quid cessation with GP support referral offered.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['cessation'],
      triageRationale: 'Appropriate preventive intervention.',
    },
    {
      id: 'dn-tu-8',
      sectionHeading: 'Dentition Baseline',
      rawNoteText: 'Remaining dentition stable without acute periapical infection.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['dentition'],
      triageRationale: 'Confirms no acute dental abscess needing pre-biopsy extraction.',
    },
    {
      id: 'dn-tu-9',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Extraction of tooth 18 twenty years ago without complication.',
      expectedDecision: 'omit',
      clinicalKeywords: ['tooth 18', 'extraction of tooth 18'],
      triageRationale: 'Irrelevant distant extraction.',
    },
    {
      id: 'dn-tu-10',
      sectionHeading: 'Occupation Trivia (Distractor)',
      rawNoteText: 'Runs a neighbourhood grocery shop and enjoys watching football.',
      expectedDecision: 'omit',
      clinicalKeywords: ['grocery shop', 'football'],
      triageRationale: 'Non-clinical trivia.',
    },
    {
      id: 'dn-tu-11',
      sectionHeading: 'Routine Scaling Note (Distractor)',
      rawNoteText: 'Completed routine ultrasonic scale and polish 6 months ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['ultrasonic'],
      triageRationale: 'Irrelevant routine prophylaxis.',
    },
    {
      id: 'dn-tu-12',
      sectionHeading: 'Clinic Logistics (Distractor)',
      rawNoteText: 'Seen in Surgery Room 3 at 15:10.',
      expectedDecision: 'omit',
      clinicalKeywords: ['surgery room 3'],
      triageRationale: 'Internal room log to omit.',
    },
  ],
  shorthandGlossary: [
    { shorthand: '2WW', expansion: 'urgent two-week-wait suspected cancer pathway' },
    { shorthand: 'Tooth 46', expansion: 'lower right first molar (FDI notation)' },
    { shorthand: 'LN', expansion: 'lymph node' },
    { shorthand: 'BD / OD', expansion: 'twice daily / once daily' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
    { shorthand: 'OMFS', expansion: 'Oral & Maxillofacial Surgery' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '4/52 ago', parameterLabel: 'Ulcer Onset', valueText: 'Painless sore patch noted on right lateral tongue', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '2/52 ago', parameterLabel: 'Trauma Removal', valueText: 'Smoothed sharp lingual cusp of tooth 46; reviewed in 14 days', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Lesion Dimensions', valueText: '14 mm x 10 mm indurated ulcer + erythroleukoplakia (no healing)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Neck Palpation', valueText: 'Firm, non-tender 1.5 cm right submandibular lymph node', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Risk Factors', valueText: '35 pack-year smoker + 20-year betel quid chewing', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Medications', valueText: 'Metformin 500 mg BD; amlodipine 5 mg OD; NKDA', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Patient Awareness', valueText: 'Informed of urgent cancer rule-out biopsy; clinical photo enclosed', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '6/12 ago', parameterLabel: 'Routine Hygiene', valueText: 'Ultrasonic scale & polish (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `The Urgent Oral Cancer Triage Team
Oral & Maxillofacial Surgery
Northern Teaching Hospital
85 University Road, Sheffield S10 2TH

22 May 2026

Dear Colleague,

Re: Mr. Tariq Anwar, DOB: 07/02/1962

I am writing to refer Mr. Tariq Anwar under the urgent two-week-wait pathway for specialist assessment and biopsy of a persistent, indurated right lateral tongue ulcer.

Mr. Anwar first noticed this painless ulcer four weeks ago. Two weeks ago, I smoothed a mildly sharp lingual cusp on tooth 46 to exclude local trauma, yet review today showed that the lesion failed to heal, measuring 14 mm by 10 mm with firm rolled indurated margins and surrounding erythroleukoplakia. Extra-oral examination revealed a firm, non-tender 1.5 cm right submandibular lymph node; his remaining dentition is stable.

Significant risk factors include a 35 pack-year smoking history and twenty years of regular betel quid chewing; cessation counselling was provided today. His medical background comprises type 2 diabetes mellitus (metformin 500 mg twice daily) and hypertension (amlodipine 5 mg once daily), with no known drug allergies.

I have informed Mr. Anwar candidly regarding the urgent biopsy needed to exclude malignancy, enclosed a clinical photograph, and confirmed his wife can accompany him. Your urgent two-week-wait review and incisional biopsy would be greatly appreciated.

Yours faithfully,

Dr. Nadia Siddiqui
Dental Surgeon`,
  modelBodyWordCount: 177,
};

const DENT_ANTICOAG_EXTRACTION_GP: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Anticoagulated Extraction of Tooth 46 (Warfarin INR 2.8) — GP Continuity Handover',
  patientHeaderLine: 'Mr. Kenneth Davies, DOB: 11/10/1951 (74 years)',
  recipientNameAndTitle: 'Dr. Rachel Evans, General Practitioner',
  recipientAddressLines: [
    'Meadowbank Medical Centre',
    '22 Station Road, Cardiff CF10 1AA',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the dental clinical notes below, write a handover letter to Dr. Rachel Evans, General Practitioner, updating her on the uncomplicated extraction of tooth 46 performed under SDCEP anticoagulation guidelines (without interrupting warfarin) and requesting routine INR monitoring and safe analgesia continuity.',
  expectedPurposeVerbsAndKeywords: [
    'hand over',
    'update',
    'extraction',
    'tooth 46',
    'warfarin',
  ],
  caseNotes: [
    {
      id: 'dn-ac-1',
      sectionHeading: 'Procedure Completed (SDCEP Compliant)',
      rawNoteText: 'Uncomplicated extraction of non-restorable fractured lower right first molar (tooth 46) completed today under local anaesthetic without interrupting warfarin (24-hour pre-op INR 2.8, safely <= 4.0 per SDCEP guidelines).',
      expectedDecision: 'keep',
      clinicalKeywords: ['tooth 46', 'warfarin', '2.8', 'sdcep'],
      triageRationale: 'Core surgical and anticoagulation safety summary.',
    },
    {
      id: 'dn-ac-2',
      sectionHeading: 'Local Haemostasis Achieved',
      rawNoteText: 'Socket packed with oxidised regenerated cellulose haemostatic sponge and closed with resorbable 3-0 vicryl suture; firm haemostasis confirmed after 30 minutes gauze pressure.',
      expectedDecision: 'keep',
      clinicalKeywords: ['haemostatic', 'suture', 'haemostasis'],
      triageRationale: 'Documents local bleeding-control measures for GP awareness.',
    },
    {
      id: 'dn-ac-3',
      sectionHeading: 'Post-Operative Analgesia Safety',
      rawNoteText: 'Advised oral paracetamol 1 g four times daily as required and strict avoidance of ibuprofen/aspirin due to warfarin bleeding interaction; no antibiotics required.',
      expectedDecision: 'keep',
      clinicalKeywords: ['paracetamol 1 g', 'ibuprofen', 'antibiotics'],
      triageRationale: 'Prevents inadvertent NSAID prescribing during post-extraction recovery.',
    },
    {
      id: 'dn-ac-4',
      sectionHeading: 'Anticoagulation & Medical Background',
      rawNoteText: 'Takes warfarin 3 mg daily for atrial fibrillation (target INR 2.0–3.0) and bisoprolol 2.5 mg daily; penicillin allergic (rash).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['atrial fibrillation', 'penicillin'],
      triageRationale: 'Relevant indication and allergy alert if socket infection develops.',
    },
    {
      id: 'dn-ac-5',
      sectionHeading: 'Written Safety-Netting Provided',
      rawNoteText: 'Issued written post-extraction bleeding instructions (bite damp gauze x20 min, avoid vigorous rinsing/hot drinks/smoking x24h) and 24-hour emergency dental contact; accompanied home by son.',
      expectedDecision: 'keep',
      clinicalKeywords: ['gauze', '24 hours', 'son'],
      triageRationale: 'Confirms patient safety education and safe escort.',
    },
    {
      id: 'dn-ac-6',
      sectionHeading: 'Requested GP Continuity',
      rawNoteText: 'Continue regular warfarin without dose interruption, maintain routine scheduled INR check next week, and avoid NSAIDs or interacting macrolides if post-op discomfort arises.',
      expectedDecision: 'keep',
      clinicalKeywords: ['inr', 'nsaids', 'next week'],
      triageRationale: 'Clear primary-care continuity steps.',
    },
    {
      id: 'dn-ac-7',
      sectionHeading: 'Dental Follow-Up',
      rawNoteText: 'Booked dental socket review in 7 days and future partial-denture discussion once healed.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['seven days'],
      triageRationale: 'Confirms closed-loop dental review.',
    },
    {
      id: 'dn-ac-8',
      sectionHeading: 'Pre-Op Vital Check',
      rawNoteText: 'BP 134/78 mmHg and pulse 70 bpm prior to procedure.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['134/78'],
      triageRationale: 'Brief reassuring baseline.',
    },
    {
      id: 'dn-ac-9',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Right shoulder rotator-cuff physiotherapy in 2015.',
      expectedDecision: 'omit',
      clinicalKeywords: ['rotator-cuff', '2015'],
      triageRationale: 'Unrelated old musculoskeletal note.',
    },
    {
      id: 'dn-ac-10',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Sings baritone in the local male-voice choir.',
      expectedDecision: 'omit',
      clinicalKeywords: ['baritone', 'choir'],
      triageRationale: 'Personal hobby distractor.',
    },
    {
      id: 'dn-ac-11',
      sectionHeading: 'Routine Check (Distractor)',
      rawNoteText: 'Routine flu jab completed last winter.',
      expectedDecision: 'omit',
      clinicalKeywords: ['flu jab'],
      triageRationale: 'Irrelevant routine immunisation.',
    },
    {
      id: 'dn-ac-12',
      sectionHeading: 'Admin Note (Distractor)',
      rawNoteText: 'Parked in Blue Badge Bay 2 outside clinic.',
      expectedDecision: 'omit',
      clinicalKeywords: ['blue badge'],
      triageRationale: 'Parking trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'Tooth 46', expansion: 'lower right first molar (FDI notation)' },
    { shorthand: 'SDCEP', expansion: 'Scottish Dental Clinical Effectiveness Programme' },
    { shorthand: 'INR', expansion: 'international normalised ratio' },
    { shorthand: 'LA', expansion: 'local anaesthetic' },
    { shorthand: 'QDS / PRN', expansion: 'four times daily / as required' },
    { shorthand: 'AF', expansion: 'atrial fibrillation' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '24h Pre-Op', parameterLabel: 'Pre-Extraction INR', valueText: 'INR 2.8 (safely <= 4.0 — warfarin NOT interrupted)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:00', parameterLabel: 'Pre-Op BP / HR', valueText: '134/78 mmHg; HR 70 bpm', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today 10:20', parameterLabel: 'Extraction (Tooth 46)', valueText: 'Atraumatic removal under LA; haemostatic sponge + 3-0 vicryl suture', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:50', parameterLabel: 'Haemostasis Check', valueText: 'Stable clot confirmed after 30 min gauze pressure', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 10:55', parameterLabel: 'Analgesia & Allergy', valueText: 'Paracetamol 1 g QDS PRN; avoid NSAIDs; penicillin allergy', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today 11:00', parameterLabel: 'Discharge Safety', valueText: 'Written socket-bleed sheet + 24h emergency line; escorted by son', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 7', parameterLabel: 'Dental Review', valueText: 'Booked socket check in 7 days', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '2015', parameterLabel: 'Old Shoulder Note', valueText: 'Rotator-cuff physio (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Rachel Evans
General Practitioner
Meadowbank Medical Centre
22 Station Road, Cardiff CF10 1AA

24 May 2026

Dear Dr. Evans,

Re: Mr. Kenneth Davies, DOB: 11/10/1951

I am writing to hand over post-operative continuity following today’s uncomplicated extraction of Mr. Kenneth Davies’s non-restorable lower right first molar (tooth 46) performed safely without interrupting his warfarin therapy.

In accordance with SDCEP anticoagulation guidelines, Mr. Davies’s 24-hour pre-operative INR was 2.8 (well below the 4.0 threshold for safe outpatient extraction; atrial fibrillation target 2.0 to 3.0) with pre-procedure blood pressure 134/78 mmHg. Following atraumatic removal under local anaesthetic, the socket was packed with an oxidised cellulose haemostatic sponge and closed with a resorbable suture, achieving firm haemostasis after 30 minutes of gauze pressure.

No antibiotics were indicated. I advised oral paracetamol 1 g four times daily as required and strict avoidance of ibuprofen or aspirin to prevent bleeding interactions; please note a documented penicillin allergy. He received written 24-hour bleeding precautions, emergency dental contact details, and was escorted home by his son ahead of our dental review in seven days.

Please continue his regular warfarin regimen unchanged, maintain his scheduled INR check next week, and avoid prescribing NSAIDs or interacting antibiotics if post-operative discomfort arises.

Yours sincerely,

Dr. Omar Tariq
Dentist`,
  modelBodyWordCount: 177,
};

const DENT_MRONJ_BISPHOSPHONATE_KNOWN_GP: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Suspected MRONJ at Tooth 45 Socket (Alendronate) — Known-GP Update & OMFS Coordination',
  patientHeaderLine: 'Mrs. Joan Whitaker, DOB: 04/12/1947 (78 years)',
  recipientNameAndTitle: 'Dr. Vikram Patel, General Practitioner',
  recipientAddressLines: [
    'Greenfield Surgery',
    '29 Manor Road, Birmingham B15 2TT',
  ],
  recipientAudience: 'known_clinician',
  letterGenre: 'known_recipient_update',
  writingTaskInstruction:
    'Using the dental notes below, write an update letter to Mrs. Joan Whitaker’s regular GP, Dr. Vikram Patel, alerting him to a suspected medication-related osteonecrosis of the jaw (MRONJ) lesion at tooth 45 following long-term oral alendronic acid you prescribed, outlining our concurrent OMFS referral.',
  expectedPurposeVerbsAndKeywords: [
    'update',
    'alert',
    'mronj',
    'osteonecrosis',
    'tooth 45',
    'alendronic acid',
  ],
  caseNotes: [
    {
      id: 'dn-mr-1',
      sectionHeading: 'Exposed Bone Finding (Tooth 45)',
      rawNoteText: '9-week non-healing socket at lower right second premolar (tooth 45) showing 5 mm area of exposed necrotic alveolar bone with mild gingival tenderness and halitosis — meets diagnostic criteria for Stage 1/2 MRONJ.',
      expectedDecision: 'keep',
      clinicalKeywords: ['tooth 45', '5 mm', 'exposed', 'mronj'],
      triageRationale: 'Exposed jaw bone > 8 weeks defines MRONJ.',
    },
    {
      id: 'dn-mr-2',
      sectionHeading: 'Bisphosphonate Risk Context',
      rawNoteText: 'Has taken oral alendronic acid 70 mg weekly you prescribed for 7 years; advised NOT to stop alendronate unilaterally until you and OMFS review fracture risk together.',
      expectedDecision: 'keep',
      clinicalKeywords: ['you prescribed', 'alendronic acid 70 mg', 'seven years'],
      triageRationale: 'Direct known-GP awareness + avoids unsafe abrupt drug holiday without prescriber review.',
    },
    {
      id: 'dn-mr-3',
      sectionHeading: 'Concurrent Dental & OMFS Action',
      rawNoteText: 'Urgent OMFS referral submitted today with enclosed OPG radiograph; initiated chlorhexidine 0.2% mouthwash twice daily and atraumatic oral hygiene; nil spreading cellulitis or fever.',
      expectedDecision: 'keep',
      clinicalKeywords: ['omfs', 'chlorhexidine', 'opg'],
      triageRationale: 'Shows immediate conservative care and specialist escalation.',
    },
    {
      id: 'dn-mr-4',
      sectionHeading: 'Requested Known-GP Coordination',
      rawNoteText: 'Review whether ongoing alendronic acid remains indicated (versus drug holiday) in liaison with OMFS/bone clinic, and notify us before initiating any parenteral antiresorptive such as denosumab.',
      expectedDecision: 'keep',
      clinicalKeywords: ['drug holiday', 'denosumab'],
      triageRationale: 'Actionable shared-care medical decision for her known GP.',
    },
    {
      id: 'dn-mr-5',
      sectionHeading: 'Allergy & Safety Check',
      rawNoteText: 'No known drug allergies; non-smoker; pain well managed with paracetamol.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['paracetamol', 'no known drug allergies'],
      triageRationale: 'Brief safety context.',
    },
    {
      id: 'dn-mr-6',
      sectionHeading: 'Patient Counselling',
      rawNoteText: 'Reassured calmly regarding conservative management and advised urgent review if facial swelling or fever occurs.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['swelling', 'fever'],
      triageRationale: 'Confirms red-flag safety netting.',
    },
    {
      id: 'dn-mr-7',
      sectionHeading: 'Known Osteoporosis Baseline (Omit Known Baseline)',
      rawNoteText: 'Diagnosed with post-menopausal osteoporosis by your practice in 2019 (femoral neck T-score -2.8).',
      expectedDecision: 'omit',
      clinicalKeywords: ['t-score -2.8', '2019'],
      triageRationale: 'Her GP already holds her 2019 DEXA baseline.',
    },
    {
      id: 'dn-mr-8',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Knits baby blankets for charity and walks her spaniel daily.',
      expectedDecision: 'omit',
      clinicalKeywords: ['blankets', 'spaniel'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'dn-mr-9',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Cholecystectomy in 1998 with no ongoing issues.',
      expectedDecision: 'omit',
      clinicalKeywords: ['cholecystectomy', '1998'],
      triageRationale: 'Irrelevant distant surgery.',
    },
    {
      id: 'dn-mr-10',
      sectionHeading: 'Unrelated Dental Note (Distractor)',
      rawNoteText: 'Wears well-fitting upper cobalt-chrome partial denture made 6 years ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['partial denture'],
      triageRationale: 'Unrelated upper-arch prosthesis.',
    },
    {
      id: 'dn-mr-11',
      sectionHeading: 'Admin Note (Distractor)',
      rawNoteText: 'Daughter dropped her off at reception.',
      expectedDecision: 'omit',
      clinicalKeywords: ['reception'],
      triageRationale: 'Logistical trivia.',
    },
    {
      id: 'dn-mr-12',
      sectionHeading: 'Preventive Dental Plan',
      rawNoteText: 'Scheduled 3-monthly preventive dental maintenance to avoid future extractions.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['preventive'],
      triageRationale: 'Long-term risk minimization.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'MRONJ', expansion: 'medication-related osteonecrosis of the jaw' },
    { shorthand: 'Tooth 45', expansion: 'lower right second premolar (FDI notation)' },
    { shorthand: 'OMFS', expansion: 'Oral & Maxillofacial Surgery' },
    { shorthand: 'OPG', expansion: 'panoramic dental radiograph' },
    { shorthand: 'CHX', expansion: 'chlorhexidine mouthwash' },
    { shorthand: 'NKDA', expansion: 'no known drug allergies' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '7y Duration', parameterLabel: 'Antiresorptive Rx', valueText: 'Oral alendronic acid 70 mg weekly (long-term MRONJ risk)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '9/52 ago', parameterLabel: 'Tooth 45 Extraction', valueText: 'Routine removal of fractured lower right premolar', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Socket Exam', valueText: '5 mm exposed necrotic alveolar bone (> 8 weeks -> MRONJ)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Systemic Check', valueText: 'Afebrile; nil spreading cellulitis; mild tenderness only', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Dental Action', valueText: 'Urgent OMFS referral + OPG sent; CHX 0.2% BD initiated', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Medication Continuity', valueText: 'Alendronate NOT stopped unilaterally; awaiting GP/OMFS decision', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2019', parameterLabel: 'Old DEXA Score', valueText: 'T-score -2.8 (already known to GP — omit)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: '1998', parameterLabel: 'Past Surgery', valueText: 'Cholecystectomy (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Vikram Patel
General Practitioner
Greenfield Surgery
29 Manor Road, Birmingham B15 2TT

26 May 2026

Dear Dr. Patel,

Re: Mrs. Joan Whitaker, DOB: 04/12/1947

I am writing to update you regarding Mrs. Joan Whitaker, who presented today with suspected medication-related osteonecrosis of the jaw (MRONJ) at the socket of her lower right second premolar (tooth 45) following seven years of oral alendronic acid 70 mg weekly that you prescribed.

Nine weeks after extraction of tooth 45, examination revealed a 5 mm area of exposed alveolar bone with mild local tenderness and no spreading cellulitis or fever. I have submitted an urgent Oral and Maxillofacial Surgery referral with an enclosed OPG radiograph, commenced chlorhexidine 0.2% mouthwash twice daily, and scheduled regular preventive dental reviews to avoid future extractions.

Mrs. Whitaker is a non-smoker with no known drug allergies currently managing mild local discomfort with simple paracetamol. I advised her not to stop alendronic acid unilaterally and to seek urgent medical review if facial swelling or fever develops.

I would be grateful if you could review her ongoing bisphosphonate indication—including potential drug holiday suitability—in liaison with OMFS, and inform our practice before considering injectable antiresorptive therapy such as denosumab.

Yours sincerely,

Dr. Tariq Mehmood
Dental Surgeon`,
  modelBodyWordCount: 173,
};

const DENT_POST_EXTRACTION_LAY: OetProfessionWritingCasePacket = {
  profession: 'dentistry',
  caseTitle: 'Post-Extraction Socket Care & Dry-Socket Prevention — Patient Advice Letter',
  patientHeaderLine: 'Mr. Daniel Cooper, DOB: 22/06/1992 (33 years)',
  recipientNameAndTitle: 'Mr. Daniel Cooper',
  recipientAddressLines: [
    '11 Riverside Terrace',
    'Bristol BS3 1LP',
  ],
  recipientAudience: 'lay_patient_or_carer',
  letterGenre: 'lay_patient_carer_advice',
  writingTaskInstruction:
    'Using the dental notes below, write a clear, reassuring plain-English aftercare letter to Mr. Daniel Cooper following removal of his lower right wisdom tooth, explaining how to protect the healing blood clot, manage soreness safely, and recognise warning signs requiring prompt dental review.',
  expectedPurposeVerbsAndKeywords: [
    'advice',
    'guidance',
    'aftercare',
    'extraction',
    'healing',
  ],
  forbiddenJargonForLayLetter: [
    'alveolar osteitis',
    'haemostasis',
    'analgesia',
    'trismus',
    'pyrexia',
    'q.d.s.',
    'prn',
    'erythema',
  ],
  caseNotes: [
    {
      id: 'dn-lay-1',
      sectionHeading: 'Protecting the Healing Blood Clot (First 24 Hours)',
      rawNoteText: 'Do not rinse forcefully, spit repeatedly, drink through a straw, drink very hot drinks, or smoke for at least 24 hours (ideally 48–72 hours for smoking) to prevent painful dry socket.',
      expectedDecision: 'keep',
      clinicalKeywords: ['24 hours', 'rinsing', 'smoking', 'dry socket'],
      triageRationale: 'Primary prevention of alveolar osteitis.',
    },
    {
      id: 'dn-lay-2',
      sectionHeading: 'Gentle Cleaning From Tomorrow',
      rawNoteText: 'From tomorrow morning, gently bathe the mouth with warm salt water (half a teaspoon of salt in warm water) after meals for 5 days; brush other teeth gently as normal.',
      expectedDecision: 'keep',
      clinicalKeywords: ['salt water', 'five days', 'brush'],
      triageRationale: 'Simple evidence-based hygiene steps.',
    },
    {
      id: 'dn-lay-3',
      sectionHeading: 'Comfort, Swelling & Bleeding Control',
      rawNoteText: 'Mild oozing and jaw stiffness are normal for 2–3 days; bite firmly on clean damp gauze for 20 minutes if fresh bleeding starts; take paracetamol or ibuprofen as directed on the packet and eat soft cool foods.',
      expectedDecision: 'keep',
      clinicalKeywords: ['gauze', '20 minutes', 'paracetamol', 'soft'],
      triageRationale: 'Practical self-care reassuring normal recovery.',
    },
    {
      id: 'dn-lay-4',
      sectionHeading: 'Urgent Warning Signs',
      rawNoteText: 'Call our clinic promptly if worsening deep throbbing pain develops 3 to 5 days later with bad taste (dry socket), bleeding will not stop after firm pressure, fever appears, or swelling spreads to the eye or neck.',
      expectedDecision: 'keep',
      clinicalKeywords: ['throbbing pain', 'bad taste', 'fever', 'swelling'],
      triageRationale: 'Clear plain-English dry-socket and infection red flags.',
    },
    {
      id: 'dn-lay-5',
      sectionHeading: 'Dissolving Stitches & Support',
      rawNoteText: 'Dissolving stitches disappear naturally within 7 to 14 days; contact our reception anytime if worried.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['stitches', '14 days'],
      triageRationale: 'Avoids unnecessary worry about sutures.',
    },
    {
      id: 'dn-lay-6',
      sectionHeading: 'Rest Today',
      rawNoteText: 'Avoid heavy gym exercise today and keep head slightly propped up on an extra pillow tonight.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['pillow', 'exercise'],
      triageRationale: 'Minimizes overnight oozing.',
    },
    {
      id: 'dn-lay-7',
      sectionHeading: 'Surgical Log (Omit Clinical Jargon)',
      rawNoteText: 'Tooth 48 elevated via buccal mucoperiosteal flap under 2.2 mL 2% lidocaine with 1:80,000 adrenaline.',
      expectedDecision: 'omit',
      clinicalKeywords: ['mucoperiosteal', '1:80,000'],
      triageRationale: 'Operative surgical jargon confuses patients.',
    },
    {
      id: 'dn-lay-8',
      sectionHeading: 'Patient Hobby (Distractor)',
      rawNoteText: 'Plays five-a-side football on Wednesdays.',
      expectedDecision: 'omit',
      clinicalKeywords: ['five-a-side'],
      triageRationale: 'Non-clinical trivia.',
    },
    {
      id: 'dn-lay-9',
      sectionHeading: 'Past Childhood Note (Distractor)',
      rawNoteText: 'Chipped front tooth aged 9, repaired smoothly.',
      expectedDecision: 'omit',
      clinicalKeywords: ['aged 9'],
      triageRationale: 'Remote unrelated dental event.',
    },
    {
      id: 'dn-lay-10',
      sectionHeading: 'Room Admin (Distractor)',
      rawNoteText: 'Treated in Dental Suite 1 by afternoon team.',
      expectedDecision: 'omit',
      clinicalKeywords: ['suite 1'],
      triageRationale: 'Internal suite number to omit.',
    },
    {
      id: 'dn-lay-11',
      sectionHeading: 'Medical Baseline',
      rawNoteText: 'Healthy with no medicine allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['allergies'],
      triageRationale: 'Confirms standard over-the-counter pain relief safety.',
    },
    {
      id: 'dn-lay-12',
      sectionHeading: 'Payment Admin (Distractor)',
      rawNoteText: 'Paid NHS Band 2 fee by contactless card.',
      expectedDecision: 'omit',
      clinicalKeywords: ['band 2', 'contactless'],
      triageRationale: 'Billing trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'Tooth 48', expansion: 'lower right wisdom tooth (use plain wording to patients)' },
    { shorthand: 'Dry socket', expansion: 'painful exposed jawbone if the healing clot dislodges' },
    { shorthand: '24h', expansion: '24 hours' },
    { shorthand: 'LA', expansion: 'local numbing injection' },
    { shorthand: 'PRN', expansion: 'as needed (never use PRN in patient letters)' },
    { shorthand: 'OTC', expansion: 'over-the-counter' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'First 24h', parameterLabel: 'Clot Protection', valueText: 'No vigorous rinsing, straws, very hot drinks, or smoking', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 2–6', parameterLabel: 'Warm Salt Baths', valueText: 'Gentle warm salt-water rinse after meals for 5 days', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Days 1–3', parameterLabel: 'Expected Recovery', valueText: 'Mild swelling/stiffness normal; soft cool foods; extra pillow tonight', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'If Oozing', parameterLabel: 'Gauze Pressure', valueText: 'Bite firmly on clean damp gauze for 20 minutes', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Days 7–14', parameterLabel: 'Dissolving Stitches', valueText: 'Dissolve naturally without needing removal', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Red Flags', parameterLabel: 'Urgent Return Signs', valueText: 'Worsening throbbing pain Day 3–5 + bad taste, fever, spreading swelling, or persistent bleeding', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Operative', parameterLabel: 'Anaesthetic Log', valueText: '2.2 mL lidocaine 1:80,000 in Suite 1 (omit)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Billing', parameterLabel: 'Payment Record', valueText: 'Band 2 contactless card (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Mr. Daniel Cooper
11 Riverside Terrace
Bristol BS3 1LP

27 May 2026

Dear Mr. Cooper,

I am writing to provide simple aftercare guidance following the removal of your lower right wisdom tooth today so your gum heals comfortably and smoothly.

During the first 24 hours, protecting the healing blood clot inside the gap is the best way to prevent a painful dry socket. Please avoid forceful rinsing, spitting, drinking through a straw, very hot drinks, heavy exercise, and smoking (ideally avoiding smoking for 48 to 72 hours). Tonight, choose soft cool foods and rest with your head propped on an extra pillow.

From tomorrow morning, gently bathe your mouth with warm salt water after meals for five days while continuing to brush your other teeth carefully. Mild oozing and jaw stiffness are normal for two to three days. If fresh bleeding starts, bite firmly on clean damp gauze for 20 minutes. As you have no medicine allergies, paracetamol or ibuprofen taken as directed on the packet works well for soreness. Your dissolving stitches will disappear naturally within 14 days.

Please contact our clinic promptly if worsening deep throbbing pain and a bad taste start after three days, bleeding continues despite pressure, or fever or spreading swelling develops.

Yours sincerely,

Dr. Hannah Brooks
Dentist`,
  modelBodyWordCount: 192,
};

/* ============================================================================
 * PART 3 — PHYSIOTHERAPY WRITING CASE-NOTE PACKETS (6 Distinct Clinical Scenarios)
 * Uses objective ROM degrees, MRC power, TUG/6MWT, zero embellishment & Physio sign-off
 * ========================================================================== */

const PHYSIO_MCP_RA_SCREEN: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'Symmetrical MCP Swelling & Morning Stiffness > 75 Min — GP Inflammatory Arthritis Referral',
  patientHeaderLine: 'Mrs. Sonia Verma, DOB: 16/07/1976 (49 years)',
  recipientNameAndTitle: 'Dr. Andrew Patel, General Practitioner',
  recipientAddressLines: [
    'Westfield Health Centre',
    '33 Station Avenue, Leicester LE2 1AA',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'new_specialist_referral',
  writingTaskInstruction:
    'Using the physiotherapy assessment notes below, write a referral letter to Dr. Andrew Patel, General Practitioner, detailing Mrs. Sonia Verma’s symmetrical MCP joint synovitis and prolonged morning stiffness, and requesting rheumatoid blood investigations, hand X-rays, and rheumatology consideration without overstepping physiotherapy diagnostic scope.',
  expectedPurposeVerbsAndKeywords: [
    'refer',
    'inflammatory',
    'blood',
    'hand',
    'morning stiffness',
  ],
  caseNotes: [
    {
      id: 'pt-ra-1',
      sectionHeading: 'Presenting Inflammatory Pattern',
      rawNoteText: 'Referred for "wrist tendonitis", but 10-week history of symmetrical bilateral 2nd/3rd MCP and PIP joint swelling with morning stiffness lasting 75 to 90 minutes easing gradually with warm movement.',
      expectedDecision: 'keep',
      clinicalKeywords: ['symmetrical', 'mcp', '75', 'ten weeks'],
      triageRationale: 'Classic clinical flags of early inflammatory polyarthritis requiring medical work-up.',
    },
    {
      id: 'pt-ra-2',
      sectionHeading: 'Objective Physiotherapy Assessment',
      rawNoteText: 'Positive bilateral MCP squeeze test, boggy synovitis over right/left 2nd–3rd MCP joints, grip strength reduced to 12 kg bilaterally (MRC 4/5), and active wrist extension limited to 45° bilaterally.',
      expectedDecision: 'keep',
      clinicalKeywords: ['squeeze test', 'synovitis', '12 kg', '45°'],
      triageRationale: 'Objective measurable physio findings without diagnostic over-claiming.',
    },
    {
      id: 'pt-ra-3',
      sectionHeading: 'Functional Impact',
      rawNoteText: 'Struggling to open jars, fasten buttons, and type for longer than 15 minutes at work; reports persistent afternoon fatigue.',
      expectedDecision: 'keep',
      clinicalKeywords: ['jars', 'buttons', 'fatigue'],
      triageRationale: 'Establishes urgent ADL and occupational disability.',
    },
    {
      id: 'pt-ra-4',
      sectionHeading: 'Interim Physiotherapy Care',
      rawNoteText: 'Provided gentle non-resisted range-of-motion exercises, warm-water morning hand dips, lightweight wrist resting splints, and paused heavy strengthening pending medical review.',
      expectedDecision: 'keep',
      clinicalKeywords: ['splints', 'range-of-motion', 'paused'],
      triageRationale: 'Shows safe joint-protection scope while awaiting medical clearance.',
    },
    {
      id: 'pt-ra-5',
      sectionHeading: 'Medical & Family History',
      rawNoteText: 'Maternal aunt has rheumatoid arthritis; ex-smoker (quit 4 years ago); taking occasional ibuprofen 400 mg with partial relief; no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['aunt', 'ibuprofen', 'no known drug allergies'],
      triageRationale: 'Relevant family history and current analgesia.',
    },
    {
      id: 'pt-ra-6',
      sectionHeading: 'Requested GP Actions',
      rawNoteText: 'Medical evaluation for suspected inflammatory arthritis including rheumatoid factor, anti-CCP, ESR/CRP blood panel, bilateral hand X-rays, and early rheumatology referral if confirmed.',
      expectedDecision: 'keep',
      clinicalKeywords: ['anti-ccp', 'crp', 'x-rays', 'rheumatology'],
      triageRationale: 'Clear medical investigation request respecting physiotherapy scope.',
    },
    {
      id: 'pt-ra-7',
      sectionHeading: 'Cervical Screen',
      rawNoteText: 'Full pain-free cervical ROM and intact upper-limb sensation (excludes radiculopathy).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['cervical'],
      triageRationale: 'Confirms neurological screen performed cleanly.',
    },
    {
      id: 'pt-ra-8',
      sectionHeading: 'Follow-Up Agreement',
      rawNoteText: 'Will review splints in 4 weeks once your medical work-up is underway.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['four weeks'],
      triageRationale: 'Closed-loop collaborative care.',
    },
    {
      id: 'pt-ra-9',
      sectionHeading: 'Remote Injury (Distractor)',
      rawNoteText: 'Sprained right ankle playing badminton in 2014.',
      expectedDecision: 'omit',
      clinicalKeywords: ['badminton', '2014'],
      triageRationale: 'Resolved old ankle sprain.',
    },
    {
      id: 'pt-ra-10',
      sectionHeading: 'Hobby Trivia (Distractor)',
      rawNoteText: 'Enjoys baking cardamom cakes and gardening.',
      expectedDecision: 'omit',
      clinicalKeywords: ['cardamom cakes'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'pt-ra-11',
      sectionHeading: 'Routine Screening (Distractor)',
      rawNoteText: 'Normal routine eye check 3 months ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['eye check'],
      triageRationale: 'Unrelated optometry note.',
    },
    {
      id: 'pt-ra-12',
      sectionHeading: 'Clinic Admin (Distractor)',
      rawNoteText: 'Attended Physio Cubicle 4 after bus delay.',
      expectedDecision: 'omit',
      clinicalKeywords: ['cubicle 4', 'bus delay'],
      triageRationale: 'Administrative trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'MCP / PIP', expansion: 'metacarpophalangeal / proximal interphalangeal joints' },
    { shorthand: 'ROM', expansion: 'range of motion' },
    { shorthand: 'MRC 4/5', expansion: 'Medical Research Council muscle power grade 4 of 5' },
    { shorthand: 'RF / anti-CCP', expansion: 'rheumatoid factor / anti-cyclic citrullinated peptide' },
    { shorthand: 'ESR / CRP', expansion: 'inflammatory blood markers' },
    { shorthand: 'ADL', expansion: 'activities of daily living' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '10/52 ago', parameterLabel: 'Symptom Onset', valueText: 'Gradual symmetrical aching across bilateral 2nd/3rd MCP & PIP joints', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Morning Stiffness', valueText: '75 to 90 minutes daily; eases slowly with warmth', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'MCP Squeeze & Synovitis', valueText: 'Positive bilateral MCP squeeze test; boggy synovitis', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Grip Strength / Power', valueText: '12 kg bilaterally (MRC 4/5); wrist extension 45° bilaterally', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Cervical / Neuro Screen', valueText: 'Full pain-free cervical ROM; intact dermatomes', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Today', parameterLabel: 'Functional Impact', valueText: 'Difficulty with jars, buttons, and > 15 min typing; fatigue', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Interim Physio Plan', valueText: 'Gentle ROM, resting wrist splints; heavy loading paused', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2014', parameterLabel: 'Old Ankle Note', valueText: 'Badminton ankle sprain (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Andrew Patel
General Practitioner
Westfield Health Centre
33 Station Avenue, Leicester LE2 1AA

18 May 2026

Dear Dr. Patel,

Re: Mrs. Sonia Verma, DOB: 16/07/1976

I am writing to refer Mrs. Sonia Verma for medical assessment, inflammatory blood investigations, and bilateral hand X-rays regarding suspected early inflammatory arthritis.

Although originally referred for wrist tendonitis, Mrs. Verma presents with a ten-week history of symmetrical bilateral second and third MCP and PIP joint swelling accompanied by morning stiffness lasting 75 to 90 minutes and afternoon fatigue. Objective physiotherapy assessment revealed a positive bilateral MCP squeeze test, boggy synovitis, reduced grip strength (12 kg bilaterally; MRC 4/5), and active wrist extension limited to 45° bilaterally, alongside a normal cervical screen.

Functionally, she struggles to open jars, fasten buttons, and type for more than fifteen minutes without hand pain. Notably, her maternal aunt has rheumatoid arthritis; she takes occasional ibuprofen with partial symptom relief and has no known drug allergies.

Pending your medical evaluation, I have paused heavy strengthening and provided lightweight resting splints and gentle range-of-motion exercises, with splint review planned in four weeks.

I would greatly appreciate rheumatoid factor, anti-CCP, ESR, and CRP blood testing, bilateral hand X-rays, and early rheumatology referral consideration.

Yours sincerely,

Tariq Mahmood
Senior Physiotherapist`,
  modelBodyWordCount: 176,
};

const PHYSIO_POST_TKR_KINESIOPHOBIA: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'Post-TKR Knee Flexion 68°, TUG 22s & Kinesiophobia — Community Rehab Handover',
  patientHeaderLine: 'Mr. Peter Collins, DOB: 09/01/1955 (71 years)',
  recipientNameAndTitle: 'Ms. Claire Hughes, Senior Community Physiotherapist',
  recipientAddressLines: [
    'Oakwood Community Rehabilitation Team',
    '12 Park Drive, Nottingham NG1 5BL',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the inpatient physiotherapy notes below, write a discharge handover letter to Ms. Claire Hughes, Senior Community Physiotherapist, detailing Mr. Peter Collins’s post-total knee replacement range of motion, quadriceps strength, mobility metrics, kinesiophobia barrier, and home rehabilitation priorities.',
  expectedPurposeVerbsAndKeywords: [
    'hand over',
    'rehabilitation',
    'knee',
    'flexion',
    'physiotherapy',
  ],
  caseNotes: [
    {
      id: 'pt-tkr-1',
      sectionHeading: 'Surgical Summary',
      rawNoteText: 'Discharged home today Day 5 post uncomplicated left total knee replacement (TKR) for severe osteoarthritis; wound clean with 20 staples (removal Day 14 by district nurse).',
      expectedDecision: 'keep',
      clinicalKeywords: ['total knee replacement', 'day 5', 'discharged'],
      triageRationale: 'Defines exact post-op stage and surgical baseline.',
    },
    {
      id: 'pt-tkr-2',
      sectionHeading: 'Objective ROM & Muscle Power',
      rawNoteText: 'Active left knee ROM today: flexion 68° (target 90° by Week 3) and extension lag -8°; left quadriceps strength MRC 3+/5 with mild suprapatellar effusion.',
      expectedDecision: 'keep',
      clinicalKeywords: ['68°', '-8°', 'mrc 3+/5', '90°'],
      triageRationale: 'Core measurable physiotherapy baselines guiding urgent stiffness prevention.',
    },
    {
      id: 'pt-tkr-3',
      sectionHeading: 'Functional Mobility & TUG Score',
      rawNoteText: 'Mobilises 15 m indoors with two elbow crutches (supervision needed on turns); Timed Up and Go (TUG) 22 seconds (elevated falls risk); struggles stepping onto a 15 cm practice stair due to fear.',
      expectedDecision: 'keep',
      clinicalKeywords: ['elbow crutches', '22 seconds', 'stair'],
      triageRationale: 'Quantifies mobility aid, falls risk, and home stair barrier.',
    },
    {
      id: 'pt-tkr-4',
      sectionHeading: 'Kinesiophobia & Analgesia Timing',
      rawNoteText: 'Marked kinesiophobia — avoids bending knee fearing normal muscular ache means prosthesis damage; performs noticeably better when regular paracetamol 1 g and oxycodone 5 mg are timed 45 minutes pre-exercise plus post-session ice pack.',
      expectedDecision: 'keep',
      clinicalKeywords: ['kinesiophobia', '45 minutes', 'ice'],
      triageRationale: 'Key behavioural and analgesia-timing lever for community rehab success.',
    },
    {
      id: 'pt-tkr-5',
      sectionHeading: 'Home Environment & Support',
      rawNoteText: 'Lives in two-storey home with 12 stairs (single right handrail) and downstairs bed temporarily set up; attentive wife keen to assist heel-slide exercises.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['12 stairs', 'handrail', 'wife'],
      triageRationale: 'Directly shapes home stair-retraining goals.',
    },
    {
      id: 'pt-tkr-6',
      sectionHeading: 'Requested Community Physio Priorities',
      rawNoteText: 'Domiciliary visit within 72 hours for graded knee flexion toward 90° and full extension, quadriceps strengthening, fear-avoidance reassurance, and safe stair retraining ahead of 6-week orthopaedic clinic.',
      expectedDecision: 'keep',
      clinicalKeywords: ['72 hours', 'extension', 'stair', 'six-week'],
      triageRationale: 'Concrete timed community physiotherapy deliverables.',
    },
    {
      id: 'pt-tkr-7',
      sectionHeading: 'VTE Prophylaxis & Allergies',
      rawNoteText: 'Taking oral apixaban 2.5 mg twice daily x14 days for VTE prophylaxis; no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['apixaban', 'no known drug allergies'],
      triageRationale: 'Relevant bruising/swelling safety context.',
    },
    {
      id: 'pt-tkr-8',
      sectionHeading: 'Home Exercise Sheet',
      rawNoteText: 'Issued illustrated heel-slides, inner-range quads, and ankle-pump sheet.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['heel-slides'],
      triageRationale: 'Confirms current HEP baseline.',
    },
    {
      id: 'pt-tkr-9',
      sectionHeading: 'Theatre Trivia (Distractor)',
      rawNoteText: 'Operated in Theatre 4 for 95 minutes under spinal block.',
      expectedDecision: 'omit',
      clinicalKeywords: ['theatre 4', '95 minutes'],
      triageRationale: 'Operating room logistics add clutter.',
    },
    {
      id: 'pt-tkr-10',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Builds wooden model ships and follows county cricket.',
      expectedDecision: 'omit',
      clinicalKeywords: ['model ships', 'county cricket'],
      triageRationale: 'Non-clinical hobbies.',
    },
    {
      id: 'pt-tkr-11',
      sectionHeading: 'Normal Pre-Op Labs (Distractor)',
      rawNoteText: 'Pre-operative ECG and chest X-ray completely unremarkable.',
      expectedDecision: 'omit',
      clinicalKeywords: ['chest x-ray'],
      triageRationale: 'Normal pre-op tests add noise.',
    },
    {
      id: 'pt-tkr-12',
      sectionHeading: 'Ward Catering (Distractor)',
      rawNoteText: 'Enjoyed ward roast chicken dinner on Sunday.',
      expectedDecision: 'omit',
      clinicalKeywords: ['roast chicken'],
      triageRationale: 'Irrelevant catering detail.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'TKR', expansion: 'total knee replacement' },
    { shorthand: 'ROM', expansion: 'range of motion' },
    { shorthand: 'MRC 3+/5', expansion: 'Medical Research Council muscle power 3+ of 5' },
    { shorthand: 'TUG', expansion: 'Timed Up and Go mobility/falls test' },
    { shorthand: 'HEP', expansion: 'home exercise programme' },
    { shorthand: 'VTE', expansion: 'venous thromboembolism' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Day 1 Post-Op', parameterLabel: 'Knee Flexion ROM', valueText: '42° active flexion; -14° extension lag', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 3 Post-Op', parameterLabel: 'Knee Flexion ROM', valueText: '56° active flexion; 10 m frame walk', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'Knee ROM Today', valueText: '68° flexion (target 90° Wk 3); -8° extension lag', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'Quad Power / Effusion', valueText: 'Left quadriceps MRC 3+/5; mild suprapatellar effusion', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'Timed Up & Go (TUG)', valueText: '22 seconds with 2 elbow crutches (elevated falls risk)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'Behavioural Barrier', valueText: 'Marked kinesiophobia on stairs; improves with analgesia 45m pre-session + ice', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'VTE & Allergy', valueText: 'Apixaban 2.5 mg BD x14/7; NKDA', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Pre-Op', parameterLabel: 'ECG / CXR', valueText: 'Normal pre-op screen (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Ms. Claire Hughes
Senior Community Physiotherapist
Oakwood Community Rehabilitation Team
12 Park Drive, Nottingham NG1 5BL

20 May 2026

Dear Ms. Hughes,

Re: Mr. Peter Collins, DOB: 09/01/1955

I am writing to hand over the community physiotherapy rehabilitation of Mr. Peter Collins, who is being discharged home today on Day 5 following an uncomplicated left total knee replacement for osteoarthritis.

Objective discharge measurements demonstrate active left knee flexion of 68° (targeting 90° by Week 3), an extension lag of -8°, mild suprapatellar effusion, and left quadriceps power of MRC 3+/5. He mobilises 15 m indoors with two elbow crutches and supervision on turns, scoring 22 seconds on the Timed Up and Go test.

A key rehabilitation barrier is marked kinesiophobia: Mr. Collins avoids deeper knee bending and stairs fearing normal muscular soreness indicates implant damage. Exercise tolerance improves noticeably when analgesia is timed 45 minutes pre-session followed by icing. He takes apixaban 2.5 mg twice daily for prophylaxis with no known drug allergies and received a heel-slides home programme.

He lives with his supportive wife in a two-storey home with 12 stairs (single handrail) and a temporary downstairs bed. Please arrange a home visit within 72 hours to progress flexion toward 90°, address full extension, build quadriceps strength, and deliver graded stair retraining before his six-week orthopaedic review.

Yours sincerely,

Sana Qureshi
Inpatient Orthopaedic Physiotherapist`,
  modelBodyWordCount: 190,
};

const PHYSIO_CAUDA_EQUINA_ED: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'Suspected Acute Cauda Equina Syndrome — Urgent Emergency Department Transfer',
  patientHeaderLine: 'Mr. David Brooks, DOB: 24/03/1982 (44 years)',
  recipientNameAndTitle: 'The Admitting Doctor, Emergency Department',
  recipientAddressLines: [
    'St. Thomas Acute Hospital',
    '40 Westminster Bridge Road, London SE1 7EH',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'urgent_acute_transfer',
  writingTaskInstruction:
    'Using the outpatient physiotherapy triage notes below, write an urgent emergency transfer letter to the Admitting Doctor in the Emergency Department detailing Mr. David Brooks’s acute cauda equina red flags and requesting immediate MRI lumbar spine and neurosurgical assessment.',
  expectedPurposeVerbsAndKeywords: [
    'transfer',
    'refer',
    'urgent',
    'cauda equina',
    'mri',
  ],
  caseNotes: [
    {
      id: 'pt-ces-1',
      sectionHeading: 'Cauda Equina Red Flags (24 Hours)',
      rawNoteText: 'Referred for 6-week right sciatica, but over past 24 hours developed bilateral radiating leg pain, new numbness across perineal/saddle area when wiping after toileting, and painless difficulty initiating urination since last night.',
      expectedDecision: 'keep',
      clinicalKeywords: ['bilateral', 'saddle', 'urination', '24 hours'],
      triageRationale: 'Pathognomonic acute cauda equina red flags requiring emergency MRI within hours.',
    },
    {
      id: 'pt-ces-2',
      sectionHeading: 'Objective Neurological Findings',
      rawNoteText: 'Bilateral S1 ankle reflexes absent, left ankle dorsiflexion power dropped to MRC 3/5 (new foot-drop tendency), reduced pinprick sensation across L5/S1 dermatomes, and straight-leg raise restricted to 30° bilaterally.',
      expectedDecision: 'keep',
      clinicalKeywords: ['mrc 3/5', 'reflexes', '30°', 'l5/s1'],
      triageRationale: 'Objective progressive bilateral myotomal/dermatomal deficit.',
    },
    {
      id: 'pt-ces-3',
      sectionHeading: 'Immediate Physiotherapy Safety Action',
      rawNoteText: 'Ceased physical therapy immediately, advised strict nil by mouth in case urgent surgical decompression is needed, and arranged immediate emergency ambulance transfer accompanied by his wife.',
      expectedDecision: 'keep',
      clinicalKeywords: ['nil by mouth', 'ambulance', 'wife'],
      triageRationale: 'Crucial pre-surgical safety measures already taken.',
    },
    {
      id: 'pt-ces-4',
      sectionHeading: 'Current Medications & Allergies',
      rawNoteText: 'Taking naproxen 500 mg twice daily, omeprazole 20 mg daily, and amitriptyline 10 mg nightly; allergic to tramadol (dizziness/vomiting); no anticoagulant use.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['naproxen 500 mg', 'tramadol', 'anticoagulant'],
      triageRationale: 'Informs emergency analgesia and confirms no anticoagulation barrier to urgent surgery.',
    },
    {
      id: 'pt-ces-5',
      sectionHeading: 'Requested Emergency Action',
      rawNoteText: 'Immediate post-void bladder scan, formal neurological and PR tone examination, urgent MRI lumbar spine, and emergency neurosurgical decompression review.',
      expectedDecision: 'keep',
      clinicalKeywords: ['bladder scan', 'mri', 'neurosurgical'],
      triageRationale: 'Exact time-critical ED pathway.',
    },
    {
      id: 'pt-ces-6',
      sectionHeading: 'Baseline Health',
      rawNoteText: 'Previously fit warehouse supervisor; non-smoker; afebrile (excludes spinal epidural abscess fever cue, though infection still requires exclusion).',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['afebrile'],
      triageRationale: 'Brief clinical context.',
    },
    {
      id: 'pt-ces-7',
      sectionHeading: 'Pain Score',
      rawNoteText: 'Severe lumbar and bilateral leg pain rated 8/10 on visual analogue scale.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['8/10'],
      triageRationale: 'Indicates urgent analgesia need on arrival.',
    },
    {
      id: 'pt-ces-8',
      sectionHeading: 'GP Notified',
      rawNoteText: 'Practice GP telephoned to confirm urgent ED escalation.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['gp'],
      triageRationale: 'Confirms primary-care communication.',
    },
    {
      id: 'pt-ces-9',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Left collarbone fracture aged 14 playing school rugby.',
      expectedDecision: 'omit',
      clinicalKeywords: ['collarbone', 'aged 14'],
      triageRationale: 'Irrelevant childhood fracture.',
    },
    {
      id: 'pt-ces-10',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Restores vintage motorbikes in his garage.',
      expectedDecision: 'omit',
      clinicalKeywords: ['motorbikes', 'garage'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'pt-ces-11',
      sectionHeading: 'Routine Check (Distractor)',
      rawNoteText: 'Normal routine blood pressure check at occupational health 1 year ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['occupational health'],
      triageRationale: 'Old normal screening.',
    },
    {
      id: 'pt-ces-12',
      sectionHeading: 'Admin Note (Distractor)',
      rawNoteText: 'Booked via online self-referral portal last Tuesday.',
      expectedDecision: 'omit',
      clinicalKeywords: ['self-referral portal'],
      triageRationale: 'Admin trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'CES', expansion: 'cauda equina syndrome' },
    { shorthand: 'SLR', expansion: 'straight-leg raise neural tension test' },
    { shorthand: 'MRC 3/5', expansion: 'active movement against gravity only (weakness)' },
    { shorthand: 'NBM', expansion: 'nil by mouth' },
    { shorthand: 'VAS', expansion: 'visual analogue pain scale (0–10)' },
    { shorthand: 'PR', expansion: 'per-rectal tone examination' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: '6/52 ago', parameterLabel: 'Initial Sciatica', valueText: 'Unilateral right L5/S1 sciatica only; normal bladder', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Past 24h', parameterLabel: 'Bilateral & Saddle Flags', valueText: 'Bilateral leg pain (VAS 8/10) + perineal saddle numbness on wiping', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Last Night', parameterLabel: 'Bladder Dysfunction', valueText: 'New painless difficulty initiating urination', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Myotomes & Reflexes', valueText: 'Left ankle dorsiflexion MRC 3/5; bilateral S1 reflexes absent', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Dermatomes & SLR', valueText: 'Reduced L5/S1 pinprick; bilateral SLR restricted to 30°', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Immediate Action', valueText: 'Physio halted; strict NBM; emergency ambulance + wife escort', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Today', parameterLabel: 'Meds & Allergy', valueText: 'Naproxen 500 mg BD, omeprazole 20 mg, amitriptyline 10 mg; tramadol allergy', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: '1y ago', parameterLabel: 'Routine Occ Health', valueText: 'Normal BP check (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `The Admitting Doctor
Emergency Department
St. Thomas Acute Hospital
40 Westminster Bridge Road, London SE1 7EH

22 May 2026

Dear Doctor,

Re: Mr. David Brooks, DOB: 24/03/1982

I am writing to arrange the urgent emergency transfer of Mr. David Brooks for immediate MRI lumbar spine and neurosurgical assessment of suspected acute cauda equina syndrome.

Mr. Brooks originally attended physiotherapy for six weeks of right-sided sciatica, but over the past 24 hours developed severe bilateral leg pain (8/10), new perineal saddle numbness noticed when wiping, and painless difficulty initiating urination since last night.

Objective neurological examination today demonstrated absent bilateral S1 ankle reflexes, newly reduced left ankle dorsiflexion power (MRC 3/5), diminished sensation across L5/S1 dermatomes, and bilateral straight-leg raise restricted to 30°. He is afebrile.

I immediately ceased physiotherapy, kept him strictly nil by mouth ahead of possible surgical decompression, notified his GP, and arranged urgent ambulance transfer accompanied by his wife. Current medications comprise naproxen 500 mg twice daily, omeprazole 20 mg daily, and amitriptyline 10 mg nightly, with no anticoagulant use and a documented allergy to tramadol.

Please perform an immediate post-void bladder scan, formal neurological and per-rectal tone assessment, urgent lumbar MRI scan, and emergency neurosurgical decompression evaluation without delay.

Yours faithfully,

Aisha Siddiqui
Musculoskeletal Triage Physiotherapist`,
  modelBodyWordCount: 176,
};

const PHYSIO_COPD_PULM_REHAB_KNOWN_GP: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'COPD Pulmonary Rehab 6-Minute-Walk Update & Exertional Desaturation — Known-GP Update',
  patientHeaderLine: 'Mr. Arthur Green, DOB: 15/02/1953 (73 years)',
  recipientNameAndTitle: 'Dr. Sarah Jenkins, General Practitioner',
  recipientAddressLines: [
    'Oakridge Family Practice',
    '19 Church Lane, Exeter EX1 1QA',
  ],
  recipientAudience: 'known_clinician',
  letterGenre: 'known_recipient_update',
  writingTaskInstruction:
    'Using the pulmonary rehabilitation notes below, write an update letter to Mr. Arthur Green’s regular GP, Dr. Sarah Jenkins, summarising his 6-week pulmonary rehabilitation progress (6-minute walk and breathlessness gains) while alerting her to reproducible exertional oxygen desaturation to 86% requiring medical assessment for ambulatory oxygen.',
  expectedPurposeVerbsAndKeywords: [
    'update',
    'pulmonary rehabilitation',
    'desaturation',
    '86%',
    'oxygen',
  ],
  caseNotes: [
    {
      id: 'pt-cp-1',
      sectionHeading: '6-Week Functional Gains',
      rawNoteText: 'Completed 11 of 12 sessions of your pulmonary rehabilitation referral; 6-minute walk distance improved from 210 m to 275 m (+65 m — clinically meaningful gain) and CAT symptom score improved from 26 to 19.',
      expectedDecision: 'keep',
      clinicalKeywords: ['210 m', '275 m', '19'],
      triageRationale: 'Objective rehab progress metrics validating programme benefit.',
    },
    {
      id: 'pt-cp-2',
      sectionHeading: 'Exertional Desaturation Alert',
      rawNoteText: 'Despite improved endurance, pulse oximetry dropped reproducibly from 93% at rest to 86% during brisk walking (recovering to 92% within 2 minutes of pursed-lip breathing rest).',
      expectedDecision: 'keep',
      clinicalKeywords: ['93%', '86%', 'pursed-lip'],
      triageRationale: 'Clinical threshold (SpO2 <= 88% on exertion) requiring GP/respiratory oxygen assessment.',
    },
    {
      id: 'pt-cp-3',
      sectionHeading: 'Airway Clearance & Inhaler Technique',
      rawNoteText: 'Mastered Active Cycle of Breathing Techniques (ACBT) for morning sputum clearance and consistently uses the tiotropium/olodaterol inhaler you prescribed with good coordination.',
      expectedDecision: 'keep',
      clinicalKeywords: ['acbt', 'you prescribed', 'inhaler'],
      triageRationale: 'Confirms respiratory self-management and known-GP awareness.',
    },
    {
      id: 'pt-cp-4',
      sectionHeading: 'Home Maintenance Plan',
      rawNoteText: 'Continuing daily 15-minute paced corridor walks and seated leg strengthening at home with written pacing chart; nil recent infective exacerbations.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['home', 'exacerbations'],
      triageRationale: 'Confirms sustained post-programme activity plan.',
    },
    {
      id: 'pt-cp-5',
      sectionHeading: 'Requested Known-GP Action',
      rawNoteText: 'Review reproducible exertional desaturation (86%) and consider referral to the Home Oxygen Assessment Service alongside ongoing routine COPD review.',
      expectedDecision: 'keep',
      clinicalKeywords: ['home oxygen', 'desaturation'],
      triageRationale: 'Clear medical escalation within physio scope.',
    },
    {
      id: 'pt-cp-6',
      sectionHeading: 'Smoking & Safety Status',
      rawNoteText: 'Remains smoke-free (vital prerequisite for safe home oxygen evaluation) with no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['smoke-free'],
      triageRationale: 'Mandatory safety prerequisite for ambulatory oxygen.',
    },
    {
      id: 'pt-cp-7',
      sectionHeading: 'Known Baseline COPD (Omit Known Baseline)',
      rawNoteText: 'Diagnosed with GOLD Stage III COPD by your surgery in 2018 (FEV1 42% predicted on 2018 spirometry).',
      expectedDecision: 'omit',
      clinicalKeywords: ['fev1 42%', '2018'],
      triageRationale: 'Known GP already holds his 2018 spirometry baseline.',
    },
    {
      id: 'pt-cp-8',
      sectionHeading: 'Remote Surgery (Distractor)',
      rawNoteText: 'Appendicectomy in 1974.',
      expectedDecision: 'omit',
      clinicalKeywords: ['appendicectomy', '1974'],
      triageRationale: 'Irrelevant distant history.',
    },
    {
      id: 'pt-cp-9',
      sectionHeading: 'Social Hobby (Distractor)',
      rawNoteText: 'Enjoys pigeon racing and crossword magazines.',
      expectedDecision: 'omit',
      clinicalKeywords: ['pigeon racing', 'crossword'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'pt-cp-10',
      sectionHeading: 'Gym Admin (Distractor)',
      rawNoteText: 'Attended Tuesday and Thursday afternoon Rehab Gym B.',
      expectedDecision: 'omit',
      clinicalKeywords: ['gym b'],
      triageRationale: 'Internal room trivia.',
    },
    {
      id: 'pt-cp-11',
      sectionHeading: 'Routine Vaccine (Distractor)',
      rawNoteText: 'Completed pneumococcal vaccine 4 years ago.',
      expectedDecision: 'omit',
      clinicalKeywords: ['pneumococcal'],
      triageRationale: 'Old routine vaccination already on GP record.',
    },
    {
      id: 'pt-cp-12',
      sectionHeading: 'Patient Engagement',
      rawNoteText: 'Very motivated and consented to oxygen-assessment discussion with you.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['consented'],
      triageRationale: 'Confirms patient buy-in.',
    },
  ],
  shorthandGlossary: [
    { shorthand: '6MWT', expansion: '6-minute walk test distance' },
    { shorthand: 'CAT', expansion: 'COPD Assessment Test symptom score' },
    { shorthand: 'ACBT', expansion: 'Active Cycle of Breathing Techniques' },
    { shorthand: 'SpO2', expansion: 'peripheral oxygen saturation' },
    { shorthand: 'HOAS', expansion: 'Home Oxygen Assessment Service' },
    { shorthand: 'PR', expansion: 'pulmonary rehabilitation' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Week 1', parameterLabel: '6-Minute Walk Test', valueText: '210 m; CAT score 26; resting SpO2 93%', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Week 3', parameterLabel: 'Exercise Oximetry', valueText: 'Transient dip to 87% on brisk walking', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Week 6 (Final)', parameterLabel: '6-Minute Walk Test', valueText: '275 m (+65 m gain); CAT improved to 19', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Week 6 (Final)', parameterLabel: 'Exertional SpO2', valueText: 'Reproducible drop 93% -> 86% on brisk walk (recovers to 92% in 2 min)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Week 6 (Final)', parameterLabel: 'Airway Clearance', valueText: 'Independent ACBT + accurate tiotropium/olodaterol inhaler use', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Week 6 (Final)', parameterLabel: 'Smoking Safety', valueText: 'Confirmed smoke-free (safe for oxygen assessment)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: '2018', parameterLabel: 'Baseline FEV1', valueText: '42% predicted (known to GP — omit)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Week 6', parameterLabel: 'Gym Room', valueText: 'Rehab Gym B (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Dr. Sarah Jenkins
General Practitioner
Oakridge Family Practice
19 Church Lane, Exeter EX1 1QA

25 May 2026

Dear Dr. Jenkins,

Re: Mr. Arthur Green, DOB: 15/02/1953

I am writing to update you following Mr. Arthur Green’s completion of pulmonary rehabilitation and to alert you to reproducible exertional oxygen desaturation to 86% requiring medical assessment for ambulatory oxygen.

Mr. Green attended 11 of 12 sessions and achieved clinically meaningful functional gains: his 6-minute walk distance improved from 210 m to 275 m, while his COPD Assessment Test score improved from 26 to 19 with no recent exacerbations. He now independently uses Active Cycle of Breathing Techniques (ACBT) for morning sputum clearance and demonstrates accurate technique with the tiotropium/olodaterol inhaler you prescribed.

However, during brisk walking his peripheral oxygen saturation dropped reproducibly from 93% at rest to 86%, recovering to 92% within two minutes using pursed-lip breathing. Encouragingly, he remains smoke-free and has consented to discuss oxygen testing with you.

He is continuing a paced home exercise programme of daily 15-minute corridor walks and seated leg strengthening with a written pacing guide. I would greatly appreciate your clinical review of his exertional desaturation and consideration of referral to the Home Oxygen Assessment Service.

Yours sincerely,

Imran Malik
Cardiorespiratory Physiotherapist`,
  modelBodyWordCount: 175,
};

const PHYSIO_STROKE_GAIT_HANDOVER: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'Post-Stroke Left Hemiplegic Gait (MRC 3+/5, TUG 24s, AFO) — Community Neuro-Rehab Handover',
  patientHeaderLine: 'Mrs. Fatima Al-Mansoor, DOB: 10/08/1958 (67 years)',
  recipientNameAndTitle: 'Ms. Rebecca Shaw, Lead Community Neuro-Physiotherapist',
  recipientAddressLines: [
    'Early Supported Discharge Stroke Service',
    '50 Civic Way, Coventry CV1 2GF',
  ],
  recipientAudience: 'peer_clinician',
  letterGenre: 'discharge_continuity_handover',
  writingTaskInstruction:
    'Using the stroke ward physiotherapy notes below, write a discharge handover letter to Ms. Rebecca Shaw, Lead Community Neuro-Physiotherapist, detailing Mrs. Fatima Al-Mansoor’s hemiplegic gait metrics, AFO splint safety, shoulder subluxation precautions, and home rehabilitation goals.',
  expectedPurposeVerbsAndKeywords: [
    'hand over',
    'neuro-rehabilitation',
    'stroke',
    'gait',
    'physiotherapy',
  ],
  caseNotes: [
    {
      id: 'pt-st-1',
      sectionHeading: 'Stroke & Discharge Context',
      rawNoteText: 'Discharged home today 18 days post right MCA ischaemic stroke causing mild-to-moderate left hemiparesis; medically stable and cognitively intact.',
      expectedDecision: 'keep',
      clinicalKeywords: ['18 days', 'ischaemic stroke', 'left hemiparesis'],
      triageRationale: 'Establishes neurological lesion and acute recovery phase.',
    },
    {
      id: 'pt-st-2',
      sectionHeading: 'Objective Power & Gait Metrics',
      rawNoteText: 'Left ankle dorsiflexion MRC 3+/5 and hip abductors MRC 3+/5; mobilises 20 m indoors with quad stick and off-the-shelf left ankle-foot orthosis (AFO) under close supervision; Timed Up and Go 24 seconds.',
      expectedDecision: 'keep',
      clinicalKeywords: ['mrc 3+/5', 'quad stick', 'afo', '24 seconds'],
      triageRationale: 'Exact neuro-physio strength, orthotic, and falls-risk baselines.',
    },
    {
      id: 'pt-st-3',
      sectionHeading: 'Left Shoulder Subluxation Precaution',
      rawNoteText: 'Mild 1-finger inferior left shoulder subluxation with active shoulder elevation limited to 70°; uses foam arm trough on armchair — strict no-pull handling precautions taught to family.',
      expectedDecision: 'keep',
      clinicalKeywords: ['subluxation', '70°', 'no-pull'],
      triageRationale: 'Prevents painful hemiplegic shoulder injury during home transfers.',
    },
    {
      id: 'pt-st-4',
      sectionHeading: 'AFO Skin Check & Fatigue Pacing',
      rawNoteText: 'Intact skin over left malleoli (family shown daily red-mark check under AFO); experiences marked afternoon post-stroke fatigue requiring morning rehab slots.',
      expectedDecision: 'keep',
      clinicalKeywords: ['skin', 'fatigue', 'morning'],
      triageRationale: 'Prevents orthotic pressure sore and optimizes therapy timing.',
    },
    {
      id: 'pt-st-5',
      sectionHeading: 'Home Setup & Family Support',
      rawNoteText: 'Lives with retired husband and adult daughter in bungalow with 2 front entry steps (handrail fitted by OT); motivated to regain independent kitchen walking.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['husband', 'bungalow', 'kitchen'],
      triageRationale: 'Patient-centered functional goal and home support context.',
    },
    {
      id: 'pt-st-6',
      sectionHeading: 'Requested Community Neuro-Physio Plan',
      rawNoteText: 'Early Supported Discharge visit within 24–48 hours for task-specific gait progression, left dorsiflexor/hip strengthening, AFO fit monitoring, and upper-limb subluxation protection.',
      expectedDecision: 'keep',
      clinicalKeywords: ['48 hours', 'gait', 'strengthening'],
      triageRationale: 'Concrete timed ESD handover priorities.',
    },
    {
      id: 'pt-st-7',
      sectionHeading: 'Medications & Swallow Status',
      rawNoteText: 'Takes clopidogrel 75 mg daily and atorvastatin 40 mg nightly; passed SLT swallow screen on normal diet; no known drug allergies.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['clopidogrel', 'swallow'],
      triageRationale: 'Confirms secondary prevention and safe hydration during exercise.',
    },
    {
      id: 'pt-st-8',
      sectionHeading: 'Transfers',
      rawNoteText: 'Independent sit-to-stand from raised armchair with verbal cueing for left foot placement.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['sit-to-stand'],
      triageRationale: 'Documents safe transfer baseline.',
    },
    {
      id: 'pt-st-9',
      sectionHeading: 'Ward Admin (Distractor)',
      rawNoteText: 'Stayed in Stroke Unit Bay 3 Bed 8.',
      expectedDecision: 'omit',
      clinicalKeywords: ['bay 3', 'bed 8'],
      triageRationale: 'Internal bed trivia.',
    },
    {
      id: 'pt-st-10',
      sectionHeading: 'Past Remote History (Distractor)',
      rawNoteText: 'Tonsillectomy aged 10.',
      expectedDecision: 'omit',
      clinicalKeywords: ['tonsillectomy'],
      triageRationale: 'Irrelevant childhood history.',
    },
    {
      id: 'pt-st-11',
      sectionHeading: 'Hobbies (Distractor)',
      rawNoteText: 'Enjoys embroidery and watching cooking shows.',
      expectedDecision: 'omit',
      clinicalKeywords: ['embroidery', 'cooking shows'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'pt-st-12',
      sectionHeading: 'Normal Routine Labs (Distractor)',
      rawNoteText: 'Discharge FBC and electrolytes within normal limits.',
      expectedDecision: 'omit',
      clinicalKeywords: ['electrolytes'],
      triageRationale: 'Unremarkable routine bloods add noise.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'MCA CVA', expansion: 'middle cerebral artery ischaemic stroke' },
    { shorthand: 'AFO', expansion: 'ankle-foot orthosis splint' },
    { shorthand: 'ESD', expansion: 'Early Supported Discharge' },
    { shorthand: 'MRC 3+/5', expansion: 'muscle power 3+ of 5' },
    { shorthand: 'TUG', expansion: 'Timed Up and Go' },
    { shorthand: 'OT / SLT', expansion: 'occupational therapy / speech & language therapy' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Day 3', parameterLabel: 'Early Mobility', valueText: '2-assist stand; left dorsiflexion MRC 2/5', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 12', parameterLabel: 'Orthotic Fit', valueText: 'Off-the-shelf left AFO fitted -> improved toe clearance', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Lower-Limb Power', valueText: 'Left ankle dorsiflexion & hip abductors MRC 3+/5', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Gait & TUG Score', valueText: '20 m indoors with quad stick + AFO (supervision); TUG 24 seconds', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Left Shoulder', valueText: '1-finger inferior subluxation; active elevation 70°; no-pull taught', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Skin & Fatigue', valueText: 'Malleolar skin intact; marked afternoon fatigue (prefer mornings)', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Swallow & Rx', valueText: 'Normal diet cleared; clopidogrel 75 mg + atorvastatin 40 mg; NKDA', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Day 18 (D/C)', parameterLabel: 'Routine Bloods', valueText: 'Normal FBC & electrolytes (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Ms. Rebecca Shaw
Lead Community Neuro-Physiotherapist
Early Supported Discharge Stroke Service
50 Civic Way, Coventry CV1 2GF

28 May 2026

Dear Ms. Shaw,

Re: Mrs. Fatima Al-Mansoor, DOB: 10/08/1958

I am writing to hand over the Early Supported Discharge neuro-rehabilitation of Mrs. Fatima Al-Mansoor, who is returning home today 18 days after a right middle cerebral artery ischaemic stroke causing left hemiparesis.

Current physiotherapy findings show left ankle dorsiflexion and hip abductor strength of MRC 3+/5. She performs sit-to-stand independently with cueing and mobilises 20 m indoors using a quad stick and left ankle-foot orthosis (AFO) under close supervision, with a Timed Up and Go score of 24 seconds. Malleolar skin remains intact, and family members were taught daily AFO skin checks.

Her left upper limb shows mild inferior shoulder subluxation with active elevation limited to 70°; she uses a supportive arm trough, and strict no-pull handling precautions have been taught. She takes clopidogrel 75 mg daily, cleared swallow screening, and experiences afternoon fatigue, so morning sessions suit her best.

She lives in a bungalow with her supportive husband and daughter, aiming for independent kitchen mobility. Please arrange a home visit within 48 hours to progress task-specific gait retraining, lower-limb strengthening, daily AFO monitoring, and left shoulder protection.

Yours sincerely,

Zara Hussain
Senior Stroke Physiotherapist`,
  modelBodyWordCount: 179,
};

const PHYSIO_HOME_EXERCISE_LAY: OetProfessionWritingCasePacket = {
  profession: 'physiotherapy',
  caseTitle: 'Gentle Knee Home-Exercise & Flare-Up Pacing Plan — Patient Advice Letter',
  patientHeaderLine: 'Mrs. Pauline Adams, DOB: 19/05/1960 (66 years)',
  recipientNameAndTitle: 'Mrs. Pauline Adams',
  recipientAddressLines: [
    '9 Orchard Close',
    'Bath BA1 2DE',
  ],
  recipientAudience: 'lay_patient_or_carer',
  letterGenre: 'lay_patient_carer_advice',
  writingTaskInstruction:
    'Using the physiotherapy clinic notes below, write a warm, encouraging plain-English letter to Mrs. Pauline Adams outlining her daily knee-strengthening home plan, safe soreness vs. flare-up pacing rules, and simple warning signs to contact the clinic.',
  expectedPurposeVerbsAndKeywords: [
    'advice',
    'guidance',
    'home',
    'exercises',
    'knee',
  ],
  forbiddenJargonForLayLetter: [
    'kinesiophobia',
    'patellofemoral crepitus',
    'isometric quadriceps',
    'effusion',
    'analgesia',
    'ambulate',
    'b.d.',
    'prn',
  ],
  caseNotes: [
    {
      id: 'pt-lay-1',
      sectionHeading: 'Simple Daily Home Exercises',
      rawNoteText: 'Do three gentle exercises twice daily: seated knee straighteners (10 slow lifts each leg), mini sit-to-stands from a sturdy dining chair (8 reps), and a comfortable 10-minute flat walk.',
      expectedDecision: 'keep',
      clinicalKeywords: ['twice a day', 'chair', '10-minute', 'walk'],
      triageRationale: 'Clear, manageable plain-English exercise routine.',
    },
    {
      id: 'pt-lay-2',
      sectionHeading: 'Normal Ache vs Flare-Up Traffic Light',
      rawNoteText: 'Mild muscle ache (up to 3 out of 10) that settles within 24 hours is completely safe and shows muscles getting stronger—not joint damage; if swelling or sharper pain lingers next morning, ease back by a few repetitions for two days rather than stopping completely.',
      expectedDecision: 'keep',
      clinicalKeywords: ['3 out of 10', '24 hours', 'damage', 'ease back'],
      triageRationale: 'Directly reduces fear-avoidance and supports sustainable pacing.',
    },
    {
      id: 'pt-lay-3',
      sectionHeading: 'Comfort & Footwear Tips',
      rawNoteText: 'Wear cushioned lace-up trainers for walks, use a wrapped cool pack for 15 minutes if the knee feels warm after activity, and keep using the handrail on stairs.',
      expectedDecision: 'keep',
      clinicalKeywords: ['trainers', '15 minutes', 'handrail'],
      triageRationale: 'Practical everyday comfort strategies.',
    },
    {
      id: 'pt-lay-4',
      sectionHeading: 'When to Call or Seek Review',
      rawNoteText: 'Contact our clinic or your family doctor promptly if the knee suddenly locks completely, becomes very hot and red, gives way repeatedly, or calf swelling develops; follow-up physiotherapy check booked in 3 weeks.',
      expectedDecision: 'keep',
      clinicalKeywords: ['locks', 'hot and red', 'calf swelling', 'three weeks'],
      triageRationale: 'Unmistakable lay red flags and closed follow-up.',
    },
    {
      id: 'pt-lay-5',
      sectionHeading: 'Encouragement',
      rawNoteText: 'Knee clicks without sharp pain are harmless—movement keeps joint fluid healthy.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['clicks', 'harmless'],
      triageRationale: 'Reassures common osteoarthritis worry.',
    },
    {
      id: 'pt-lay-6',
      sectionHeading: 'Support Contact',
      rawNoteText: 'Welcome to telephone our physiotherapy reception if any exercise feels unclear.',
      expectedDecision: 'synthesize',
      clinicalKeywords: ['call'],
      triageRationale: 'Supportive open communication.',
    },
    {
      id: 'pt-lay-7',
      sectionHeading: 'Clinical X-Ray Term (Omit Jargon)',
      rawNoteText: 'GP X-ray report states Kellgren-Lawrence Grade 2 medial compartment osteophytes.',
      expectedDecision: 'omit',
      clinicalKeywords: ['kellgren-lawrence', 'osteophytes'],
      triageRationale: 'Scary radiographic jargon worsens fear-avoidance.',
    },
    {
      id: 'pt-lay-8',
      sectionHeading: 'Clinic Measurements (Omit Raw Clinical Codes)',
      rawNoteText: 'Measured Oxford Knee Score 28/48 in Gym Bay 2.',
      expectedDecision: 'omit',
      clinicalKeywords: ['oxford knee score', 'gym bay 2'],
      triageRationale: 'Raw numeric instrument score unnecessary for patient advice.',
    },
    {
      id: 'pt-lay-9',
      sectionHeading: 'Hobby Note (Distractor)',
      rawNoteText: 'Enjoys watercolour sketching in Bath Botanical Gardens.',
      expectedDecision: 'omit',
      clinicalKeywords: ['watercolour', 'botanical'],
      triageRationale: 'Non-clinical hobby.',
    },
    {
      id: 'pt-lay-10',
      sectionHeading: 'Past Surgery (Distractor)',
      rawNoteText: 'Appendicectomy aged 19.',
      expectedDecision: 'omit',
      clinicalKeywords: ['appendicectomy'],
      triageRationale: 'Irrelevant distant surgery.',
    },
    {
      id: 'pt-lay-11',
      sectionHeading: 'Family Note (Distractor)',
      rawNoteText: 'Son lives in Bristol and visits on Sundays.',
      expectedDecision: 'omit',
      clinicalKeywords: ['sundays'],
      triageRationale: 'Irrelevant family trivia.',
    },
    {
      id: 'pt-lay-12',
      sectionHeading: 'Parking Note (Distractor)',
      rawNoteText: 'Used Park & Ride bus to attend clinic.',
      expectedDecision: 'omit',
      clinicalKeywords: ['park & ride'],
      triageRationale: 'Transport trivia.',
    },
  ],
  shorthandGlossary: [
    { shorthand: 'OA', expansion: 'wear-and-tear joint stiffness (use plain wording to patients)' },
    { shorthand: 'ROM', expansion: 'bending and straightening movement' },
    { shorthand: 'HEP', expansion: 'home exercise plan' },
    { shorthand: '3/10', expansion: 'mild ache level 3 out of 10' },
    { shorthand: 'BD', expansion: 'twice a day (never write BD to patients)' },
    { shorthand: 'GP', expansion: 'family doctor' },
  ],
  serialLabOrVitalRows: [
    { timestampLabel: 'Daily Plan', parameterLabel: 'Home Exercises', valueText: 'Seated leg lifts (10), chair stands (8), 10-min flat walk twice daily', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Pacing Rule', parameterLabel: 'Safe Soreness Guide', valueText: 'Mild ache <= 3/10 settling within 24h is safe; ease back if lingering', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Comfort', parameterLabel: 'Shoes & Cooling', valueText: 'Cushioned trainers, wrapped cool pack x15 min, use stair handrail', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Reassurance', parameterLabel: 'Noisy Joints', valueText: 'Painless knee clicks are harmless; gentle movement nourishes joint', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'Red Flags', parameterLabel: 'When to Contact', valueText: 'Knee locking, very hot/red joint, repeated giving way, or calf swelling', clinicalSignificance: 'critical_keep' },
    { timestampLabel: 'Week 3', parameterLabel: 'Follow-Up', valueText: 'Physiotherapy check booked in 3 weeks', clinicalSignificance: 'trend_synthesize' },
    { timestampLabel: 'X-Ray Log', parameterLabel: 'Radiology Code', valueText: 'Kellgren-Lawrence Grade 2 osteophytes (omit jargon)', clinicalSignificance: 'normal_omit' },
    { timestampLabel: 'Clinic Log', parameterLabel: 'Score & Bay', valueText: 'Oxford Knee Score 28/48 in Gym Bay 2 (omit)', clinicalSignificance: 'normal_omit' },
  ],
  modelGradeALetter: `Mrs. Pauline Adams
9 Orchard Close
Bath BA1 2DE

27 May 2026

Dear Mrs. Adams,

I am writing to share your gentle home knee exercise plan and pacing guidance following your physiotherapy visit today.

To build steady support around your knee, please aim to complete three simple movements twice a day: ten slow seated knee straighteners, eight controlled stands from a sturdy dining chair, and a comfortable 10-minute walk on level ground wearing cushioned trainers. Remember that painless knee clicks are completely harmless and regular gentle movement keeps your joint well lubricated.

Feeling a mild muscular ache up to 3 out of 10 that settles within 24 hours is normal and shows your leg muscles strengthening—not causing joint damage. If soreness or mild swelling lingers the next morning, simply ease back by a few repetitions for two days rather than stopping completely. A wrapped cool pack for 15 minutes after walks and holding the handrail on stairs can also keep you comfortable.

Please call our clinic or your family doctor promptly if your knee locks completely, turns very hot and red, gives way repeatedly, or if calf swelling develops. I look forward to reviewing your progress in three weeks.

Yours sincerely,

Claire Bennett
Physiotherapist`,
  modelBodyWordCount: 184,
};

/* ============================================================================
 * PART 4 — ALLIED SPEAKING OSCE ROLE-PLAY CARDS (13 Distinct Trust-Gated Cards)
 * ========================================================================== */

const PHARM_OSCE_SORE_THROAT_NG197: OetProfessionRolePlayCard = {
  profession: 'pharmacy',
  cardTitle: 'Pharmacy OSCE · NICE NG197 Viral Sore-Throat OTC Antibiotic Refusal',
  clinicalSetting: 'Community Pharmacy Consultation Room',
  patientPersonaName: 'Mr. Jason Turner, 35',
  patientGender: 'male',
  relationshipType: 'new_patient',
  candidateBackgroundText:
    'Mr. Jason Turner asks to buy amoxicillin over the counter for a 2-day scratchy sore throat and runny nose. FeverPAIN score is 1 (afebrile, runny nose, cough, no pus on tonsils — likely viral). Explain empathetically why antibiotics cannot be sold and will not help viral colds per NICE NG197, coach soothing self-care, and give clear red flags.',
  candidateTaskBullets: [
    'Greet warmly, gather focused symptom history (single open question), and explore why he hoped for antibiotics today.',
    'Validate his busy work concern empathetically before explaining plainly why viral sore throats do not respond to antibiotics (NICE NG197).',
    'Recommend practical pharmacy relief (paracetamol/ibuprofen, medicated lozenges, warm honey-lemon drinks) using collaborative graded modals.',
    'Deliver clear red-flag safety-netting (difficulty swallowing saliva, spreading neck swelling, high fever) and check understanding.',
  ],
  interlocutorSecretBrief:
    'You are Jason Turner, 35, an electrician starting a huge contract tomorrow. You asked for amoxicillin because your brother once took leftover antibiotics and felt better. You are worried about losing a week’s pay if this turns into tonsillitis. Soften once the pharmacist validates your work pressure and gives strong practical relief.',
  forbiddenUnexplainedJargon: [
    'antimicrobial stewardship',
    'feverpain criteria',
    'pharyngitis',
    'pyrexia',
    'dysphagia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'ph-st-ice-1',
      cueLabel: 'Hidden Expectation: Brother took leftover antibiotics once and wants a fast fix',
      trustThreshold: 0.55,
      topicProbeKeywords: ['antibiotic', 'amoxicillin', 'before', 'brother', 'expect', 'hoped'],
      guardedHesitationReply:
        'I just figured antibiotics clear throat bugs fastest, so I popped in to grab a pack before work.',
      unlockedDisclosureText:
        'Honestly, my brother took leftover amoxicillin when his throat hurt last winter and seemed fine in two days, so I hoped I could just buy a pack quickly here.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'ph-st-ice-2',
      cueLabel: 'Livelihood Stress: Self-employed electrician starting a major contract tomorrow',
      trustThreshold: 0.68,
      topicProbeKeywords: ['work', 'job', 'tomorrow', 'pay', 'worried', 'busy'],
      guardedHesitationReply:
        'I just really cannot afford to be stuck in bed this week, that is all.',
      unlockedDisclosureText:
        'I am a self-employed electrician starting a huge contract tomorrow morning, and I am terrified of losing a full week’s pay if this turns into nasty tonsillitis.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'ph-st-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Opening & Single-Stem Symptom Exploration (A1 / C1 / D1)',
      targetIndicatorCodes: ['A1', 'C1', 'D1'],
      patientCueText:
        'Hi there, my throat feels like sandpaper since yesterday and I have got a runny nose. Can I just buy a short course of amoxicillin to knock it on the head quickly?',
      patientHiddenContextForCoop: 'Slightly hurried; opens up if asked calmly about symptoms and work pressure.',
      expectedTaskGoal: 'Greet warmly, signpost a quick symptom check, and ask a single open question to understand his symptoms and concern.',
      requiredTaskKeywords: ['throat', 'symptoms', 'help', 'tell'],
      gradeBPlusClinicianModel:
        'Good morning, Mr. Turner, welcome into our consultation room. I can hear how rough your throat feels right now, and first let us check your symptoms carefully so we find the quickest safe relief for you. Could you tell me a little more about what has been bothering you most since yesterday?',
    },
    {
      id: 'ph-st-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy & Plain NICE NG197 Viral Explanation (A2 / B2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
      patientCueText:
        'Mostly the scratchy pain and a mild cough — no fever. I start a huge electrical job tomorrow so I really cannot afford a week off! Surely antibiotics are the fastest cure?',
      patientHiddenContextForCoop: 'Responds well when the pharmacist validates his job pressure and explains viral vs bacterial simply.',
      expectedTaskGoal: 'Validate his work worry warmly, explain clearly why antibiotics cannot be sold and do not treat viral colds, and check how that sounds.',
      requiredTaskKeywords: ['understandable', 'virus', 'antibiotics', 'sense'],
      gradeBPlusClinicianModel:
        'It is completely understandable to want fast relief when you have a big electrical job starting tomorrow. Because you have a runny nose, mild cough, and no fever, all the signs point to a viral cold rather than a bacterial infection. Antibiotics only treat bacteria, so they would not speed up recovery and can actually cause tummy upset — which is why we keep them strictly for bacterial infections. Does that explanation make sense so far?',
    },
    {
      id: 'ph-st-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Collaborative Relief Plan & Red-Flag Teach-Back (A4 / E4 / E5)',
      targetIndicatorCodes: ['A4', 'E4', 'E5'],
      patientCueText:
        'Fair enough, I definitely do not want an upset stomach on site tomorrow. What can I actually take to get through the next few days, and when would I need a doctor?',
      patientHiddenContextForCoop: 'Cooperative and appreciative of practical relief + clear safety-netting.',
      expectedTaskGoal: 'Recommend safe OTC relief using graded modals, outline unmistakable red flags, and verify understanding.',
      requiredTaskKeywords: ['paracetamol', 'lozenges', 'swallowing', 'questions'],
      gradeBPlusClinicianModel:
        'One really practical option would be regular paracetamol or ibuprofen for throat soreness alongside numbing lozenges and warm honey-and-lemon drinks, which usually settle symptoms nicely within a week. Please seek urgent medical care straight away if you ever struggle to swallow saliva, notice swelling on one side of your neck, or develop a high fever. How does that plan sound, and are there any other questions I can help with today?',
    },
  ],
};

const PHARM_OSCE_EPIPEN_SPACER: OetProfessionRolePlayCard = {
  profession: 'pharmacy',
  cardTitle: 'Pharmacy OSCE · 4-Step Adrenaline Auto-Injector (EpiPen) & Asthma Spacer Teach-Back',
  clinicalSetting: 'Community Pharmacy Counselling Room',
  patientPersonaName: 'Mrs. Priya Kapoor, 36 (Mother of 7-year-old Aarav)',
  patientGender: 'female',
  relationshipType: 'anxious_carer_or_relative',
  candidateBackgroundText:
    'Mrs. Kapoor is collecting her 7-year-old son’s first adrenaline auto-injector (EpiPen Junior 150 mcg) for peanut allergy alongside his asthma spacer. She is terrified of accidentally injecting her own thumb or using the pen wrongly in an emergency.',
  candidateTaskBullets: [
    'Validate her nervousness warmly and check what the hospital allergy clinic already showed her.',
    'Coach the plain-English 4-step outer-thigh pen technique ("Blue to the sky, orange to the thigh", hold 3–10 seconds, call ambulance immediately, always carry 2 pens).',
    'Reassure her about keeping both pens in-date and explain how the spacer helps asthma reliever reach the lungs quickly.',
    'Use shame-free active Teach-Back so she feels confident demonstrating the steps.',
  ],
  interlocutorSecretBrief:
    'You are Priya Kapoor, 36. You panicked watching Aarav’s lips swell last week and feel terrified your hands will shake so badly you inject your own thumb or hurt his leg. Feel deeply reassured once the pharmacist guides you step by step without jargon.',
  forbiddenUnexplainedJargon: [
    'anaphylactic shock pathophysiology',
    'intramuscular vasoconstriction',
    'bronchospasm',
    'biphasic reaction',
    'corticosteroid',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'ph-ep-ice-1',
      cueLabel: 'Technique Fear: Terrified of accidentally injecting her own thumb during panic',
      trustThreshold: 0.55,
      topicProbeKeywords: ['thumb', 'needle', 'hold', 'wrong', 'scared', 'inject'],
      guardedHesitationReply:
        'I watched the nurse show me quickly at the hospital, though holding the real pen feels daunting.',
      unlockedDisclosureText:
        'Honestly, I am terrified my hands will shake so badly in an emergency that I will hold it upside down and jab my own thumb instead of helping Aarav.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'ph-ep-ice-2',
      cueLabel: 'School Worry: Unsure whether school teachers know when to give a second pen',
      trustThreshold: 0.68,
      topicProbeKeywords: ['school', 'second', 'teacher', 'two', 'carry', 'ambulance'],
      guardedHesitationReply:
        'We will keep one in his backpack for school once we figure out the paperwork.',
      unlockedDisclosureText:
        'What keeps me awake at night is sending him back to primary school — what if his reaction returns after five minutes and nobody remembers to carry two pens or call an ambulance straight away?',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'ph-ep-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Empathy & Checking Prior Clinic Understanding (A1 / A2 / E1)',
      targetIndicatorCodes: ['A1', 'A2', 'E1'],
      patientCueText:
        'Hello, I am picking up Aarav’s adrenaline pens after his peanut reaction last week. Honestly, just holding this box makes my heart race.',
      patientHiddenContextForCoop: 'Anxious mother; opens up warmly when fear is normalized.',
      expectedTaskGoal: 'Acknowledge her fright warmly, set a calm step-by-step agenda, and ask what the allergy clinic already demonstrated.',
      requiredTaskKeywords: ['frightening', 'step by step', 'shown', 'already'],
      gradeBPlusClinicianModel:
        'Hello Mrs. Kapoor, thank you for coming in today. I can hear how frightening last week’s reaction must have been, and it is completely natural to feel nervous holding a new emergency pen. First, let us walk through this slowly step by step with a practice trainer — what have the allergy team already shown you so far?',
    },
    {
      id: 'ph-ep-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · 4-Step Plain-English Outer-Thigh Coaching & Chunk-Check (C2 / E2 / E3)',
      targetIndicatorCodes: ['C2', 'E2', 'E3'],
      patientCueText:
        'They went quite fast! I am terrified I will inject my own thumb or forget how long to hold it against his leg.',
      patientHiddenContextForCoop: 'Relieved by the simple rhyme "Blue to the sky, orange to the thigh" and closed-fist grip.',
      expectedTaskGoal: 'Teach the 4-step outer-thigh technique cleanly (fist grip keeping thumb away, blue cap off, orange tip firmly into outer mid-thigh through clothes, hold and call 999) and check how that feels.',
      requiredTaskKeywords: ['orange', 'outer thigh', 'ambulance', 'make sense'],
      gradeBPlusClinicianModel:
        'That is a very common worry, and a simple trick prevents thumb slips completely: wrap your whole fist around the middle of the pen, remembering "blue to the sky, orange to the thigh". Pull off the blue safety cap, press the orange tip firmly into the outer middle thigh—right through clothing—until it clicks, hold steady, and call an ambulance straight away while lying Aarav flat. Does that four-step sequence make sense so far?',
    },
    {
      id: 'ph-ep-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Two-Pen Safety, Spacer Tip & Active Teach-Back (A4 / E3 / E5)',
      targetIndicatorCodes: ['A4', 'E3', 'E5'],
      patientCueText:
        '"Blue to the sky, orange to the thigh" is so much easier to remember! Should he always carry two pens to school alongside his asthma spacer?',
      patientHiddenContextForCoop: 'Confident and eager to repeat back the core steps.',
      expectedTaskGoal: 'Confirm carrying 2 in-date pens (second dose after 5 min if no improvement), note spacer delivers asthma reliever deeply, and invite brief teach-back.',
      requiredTaskKeywords: ['two pens', 'five minutes', 'spacer', 'own words'],
      gradeBPlusClinicianModel:
        'Yes — we always recommend carrying two in-date pens everywhere, including school, so a second dose can be given after five minutes if breathing does not improve, while his clear spacer helps his blue asthma inhaler reach deep into his lungs cleanly. Just to make sure I have explained clearly, could you walk me through in your own words the main steps if a reaction ever starts?',
    },
  ],
};

const PHARM_OSCE_SABA_OVERUSE: OetProfessionRolePlayCard = {
  profession: 'pharmacy',
  cardTitle: 'Pharmacy OSCE · Blue Salbutamol Reliever Overuse (3 Canisters/Month) Counselling',
  clinicalSetting: 'Community Pharmacy Consultation Room',
  patientPersonaName: 'Mr. Owen Hughes, 42',
  patientGender: 'male',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mr. Owen Hughes is collecting his third blue salbutamol inhaler in four weeks while leaving his brown preventer uncollected for five months. Explore his symptoms and beliefs non-judgementally, explain plainly why needing the blue puffer daily signals hidden airway swelling, and collaboratively arrange an urgent asthma review.',
  candidateTaskBullets: [
    'Open warmly without lecturing and ask a single open question about how his breathing has been day and night.',
    'Explore why he stopped collecting his brown preventer empathetically without blaming.',
    'Explain simply how the blue puffer only opens tight airways briefly while the daily brown preventer calms underlying inflammation.',
    'Collaboratively agree restarting the brown preventer and booking a GP/asthma nurse review, checking understanding.',
  ],
  interlocutorSecretBrief:
    'You are Owen Hughes, 42. You wake up wheezing twice a week and puff your blue reliever four times a day because it feels instant. You stopped the brown inhaler because you felt no immediate rush from it and worried about paying two prescription fees. Open up once the pharmacist asks kindly without scolding.',
  forbiddenUnexplainedJargon: [
    'saba overuse mortality',
    'bronchoconstriction',
    'inhaled corticosteroid prophylaxis',
    'eosinophilic inflammation',
    'spirometry',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'ph-sb-ice-1',
      cueLabel: 'Hidden Symptom Escalation: Waking twice a week wheezing and using blue puffer 4x/day',
      trustThreshold: 0.55,
      topicProbeKeywords: ['night', 'waking', 'often', 'breathing', 'wheeze', 'puffs'],
      guardedHesitationReply:
        'My chest gets a bit tight on cold mornings, nothing I cannot sort with a quick blue puff.',
      unlockedDisclosureText:
        'To be honest, I have been waking up wheezing at least twice a week lately and taking four puffs of the blue inhaler most days just to keep going.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'ph-sb-ice-2',
      cueLabel: 'Cost & Belief Barrier: Stopped brown inhaler because no instant effect & double prescription fee',
      trustThreshold: 0.68,
      topicProbeKeywords: ['brown', 'preventer', 'cost', 'stopped', 'pay', 'why'],
      guardedHesitationReply:
        'I just felt like the brown one was not really doing much for me.',
      unlockedDisclosureText:
        'Honestly, I did not feel an instant open-up from the brown puffer, and paying two separate prescription charges every month felt pointless when the blue one works straight away.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'ph-sb-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Non-Judgemental Opening & Single Open Question (A1 / A3 / D1)',
      targetIndicatorCodes: ['A1', 'A3', 'D1'],
      patientCueText:
        'Hi, I am just picking up my repeat blue asthma inhaler — I seem to get through these pretty fast lately.',
      patientHiddenContextForCoop: 'Expects a scolding; relaxes when pharmacist shows genuine curiosity.',
      expectedTaskGoal: 'Greet warmly, frame a supportive 3-minute breathing check, and ask one open question about how his chest has been feeling.',
      requiredTaskKeywords: ['breathing', 'check', 'chest', 'how'],
      gradeBPlusClinicianModel:
        'Hello Mr. Hughes, welcome in. I noticed you have needed a few blue inhalers recently, so I just wanted to check in briefly to make sure your breathing is staying comfortable. How has your chest been feeling during the day and overnight over the past few weeks?',
    },
    {
      id: 'ph-sb-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy for Cost/Belief & Plain Preventer Explanation (A2 / B2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
      patientCueText:
        'Truthfully I wake up wheezing a couple of nights a week. I stopped the brown one months ago because I could not feel it working straight away and paying for two prescriptions felt expensive.',
      patientHiddenContextForCoop: 'Appreciates hearing about prepayment savings and how the brown preventer actually prevents flare-ups.',
      expectedTaskGoal: 'Validate his cost concern warmly, explain simply why blue reliever only gives short relief while brown preventer calms daily swelling, and check understanding.',
      requiredTaskKeywords: ['understandable', 'swelling', 'preventer', 'sense'],
      gradeBPlusClinicianModel:
        'Thank you for being so honest — it is completely understandable to question paying extra for an inhaler that does not give an instant feeling. Think of the blue inhaler as quick emergency relief that relaxes tight muscles briefly, whereas the brown preventer works quietly every day to calm hidden swelling so you stop waking up wheezing. Does that difference make sense so far?',
    },
    {
      id: 'ph-sb-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Collaborative Action Plan & Prepayment/Review Solution (A4 / C3 / E5)',
      targetIndicatorCodes: ['A4', 'C3', 'E5'],
      patientCueText:
        'That actually explains why my chest keeps tightening right back up! How can we get this sorted without costing a fortune?',
      patientHiddenContextForCoop: 'Motivated to restart brown preventer and book an asthma nurse check.',
      expectedTaskGoal: 'Suggest prescription prepayment savings, collaboratively agree restarting brown preventer + GP/asthma nurse review, give emergency red flags, and check comfort.',
      requiredTaskKeywords: ['prepayment', 'review', 'four hours', 'sound'],
      gradeBPlusClinicianModel:
        'One really practical option is a prescription prepayment certificate, which caps your monthly cost cleanly across all inhalers. Could we restart your daily brown preventer alongside booking a quick GP asthma nurse review this week, and seek urgent help if your blue puffer ever lasts under four hours? How does that plan sound to you?',
    },
  ],
};

const PHARM_OSCE_METRONIDAZOLE_ALCOHOL: OetProfessionRolePlayCard = {
  profession: 'pharmacy',
  cardTitle: 'Pharmacy OSCE · Metronidazole 48-Hour Alcohol Rule & Missed-Dose Coaching',
  clinicalSetting: 'Community Pharmacy Counselling Counter',
  patientPersonaName: 'Ms. Claire Walsh, 29',
  patientGender: 'female',
  relationshipType: 'new_patient',
  candidateBackgroundText:
    'Ms. Claire Walsh is collecting oral metronidazole 400 mg three times daily for 5 days for a dental infection. She has her best friend’s wedding reception on Saturday night (1 day after her final tablet) and tends to forget midday work doses.',
  candidateTaskBullets: [
    'Open warmly and check what her dentist already told her about the tablets.',
    'Explain clearly in plain English why alcohol must be avoided during the 5-day course AND for 48 full hours after the last dose (severe nausea/flushing reaction), taking doses with food.',
    'Coach a practical midday reminder and the safe missed-dose rule (never double up) using collaborative graded modals.',
    'Confirm understanding with brief Teach-Back and safety red flags.',
  ],
  interlocutorSecretBrief:
    'You are Claire Walsh, 29. You are bridesmaid at your best friend’s wedding Saturday night—the day after your last tablet—and planned to toast with champagne. You also worry you will forget the afternoon tablet during busy office meetings. Engage happily once the pharmacist explains the 48-hour rule kindly and suggests sparkling mocktails.',
  forbiddenUnexplainedJargon: [
    'disulfiram-like reaction',
    'acetaldehyde dehydrogenase inhibition',
    't.d.s.',
    'gastrointestinal intolerance',
    'anaerobic bactericidal',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.38 },
  gatedIceSecrets: [
    {
      id: 'ph-mt-ice-1',
      cueLabel: 'Adherence Barrier: Busy afternoon office meetings make midday doses easy to miss',
      trustThreshold: 0.54,
      topicProbeKeywords: ['forget', 'miss', 'midday', 'work', 'three times', 'routine'],
      guardedHesitationReply:
        'I will try to space them out during the day as best I can.',
      unlockedDisclosureText:
        'Honestly, I am terrible at remembering afternoon tablets during back-to-back office meetings — if I forget the lunchtime one, should I just take two together at dinner?',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'ph-mt-ice-2',
      cueLabel: 'Social Event Risk: Bridesmaid at wedding Saturday (24h post-course) planning champagne toast',
      trustThreshold: 0.67,
      topicProbeKeywords: ['alcohol', 'wine', 'wedding', 'weekend', 'drink', 'party', '48 hours'],
      guardedHesitationReply:
        'I do not really drink on weekdays anyway, so that should be easy enough.',
      unlockedDisclosureText:
        'Wait — I am bridesmaid at my best friend’s wedding on Saturday night, the day after my last tablet! Could I really not have even one glass of champagne for the toast?',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'ph-mt-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Opening & Checking Prior Advice (A1 / C1 / E1)',
      targetIndicatorCodes: ['A1', 'C1', 'E1'],
      patientCueText:
        'Hi, my dentist just sent through a five-day antibiotic for my tooth infection — is there anything special I need to know about taking it?',
      patientHiddenContextForCoop: 'Friendly and chatty; opens up when asked about her week and routine.',
      expectedTaskGoal: 'Greet warmly, signpost two quick key safety points, and ask what her dentist already shared about metronidazole.',
      requiredTaskKeywords: ['metronidazole', 'dentist', 'food', 'told'],
      gradeBPlusClinicianModel:
        'Hello Ms. Walsh, I am glad we can get this started for your tooth infection today. First, let us go over a couple of important tips so metronidazole works comfortably and safely. Before I explain, what did your dentist already mention about taking these tablets with food or around alcohol?',
    },
    {
      id: 'ph-mt-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Plain 48-Hour Alcohol Rule & Empathetic Wedding Coaching (A2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'E2', 'E3'],
      patientCueText:
        'They just said take three a day! Wait — I am bridesmaid at my best friend’s wedding on Saturday night, the day after my last tablet. Surely one champagne toast will be fine?',
      patientHiddenContextForCoop: 'Appreciates warm empathy for the wedding toast and clear explanation why 48h matters.',
      expectedTaskGoal: 'Validate her excitement for the wedding warmly, explain plainly that metronidazole stays active for 48 hours after the last tablet causing severe sickness/flushing with even one drink, and check how that sounds.',
      requiredTaskKeywords: ['48 hours', 'sickness', 'food', 'sound'],
      gradeBPlusClinicianModel:
        'I can hear how special being bridesmaid on Saturday is, and I would hate for your evening to be ruined. Because metronidazole stays in your body for 48 full hours after your very last tablet, even a single glass of champagne can trigger sudden severe nausea, flushing, and throbbing headache. Taking each tablet with food helps protect your tummy, and a sparkling alcohol-free toast keeps you feeling great all night. How does that sound so far?',
    },
    {
      id: 'ph-mt-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Missed-Dose Rule & Active Teach-Back (A4 / E3 / E5)',
      targetIndicatorCodes: ['A4', 'E3', 'E5'],
      patientCueText:
        'Oh thank goodness you warned me — sparkling elderflower it is! Also, what if I forget my afternoon tablet during a meeting — should I take two at dinner?',
      patientHiddenContextForCoop: 'Grateful and ready to summarize back the key safety rules.',
      expectedTaskGoal: 'Explain never to double dose, suggest a phone alarm, note completing all 5 days + allergy red flags, and ask brief teach-back.',
      requiredTaskKeywords: ['double dose', 'alarm', 'five days', 'own words'],
      gradeBPlusClinicianModel:
        'Great question — please never take a double dose. If you miss an afternoon tablet, take it as soon as you remember unless it is nearly dinner time, then simply carry on normally; setting a quick phone alarm helps many people stay on track across all five days. Just to make sure I have explained everything clearly, could you recap in your own words the alcohol window and missed-dose rule?',
    },
  ],
};

const PHARM_OSCE_CD_WAIT_DEESCALATION: OetProfessionRolePlayCard = {
  profession: 'pharmacy',
  cardTitle: 'Pharmacy OSCE · Frustrated Carer Waiting on Controlled-Drug Prescription Verification',
  clinicalSetting: 'Community Pharmacy Consultation Room',
  patientPersonaName: 'Mr. Paul Bennett, 56 (Husband of Oncology Patient)',
  patientGender: 'male',
  relationshipType: 'anxious_carer_or_relative',
  candidateBackgroundText:
    'Mr. Paul Bennett has waited 35 minutes for his wife’s palliative morphine prescription because the GP omitted the legal written quantity in words and figures. De-escalate his understandable frustration sincerely, explain the legal safety check transparently without blaming the GP, and confirm immediate action so his wife gets pain relief promptly.',
  candidateTaskBullets: [
    'Invite him privately into the consultation room, apologise sincerely for the wait, and validate his worry for his wife’s pain.',
    'Explain transparently in plain English why the missing quantity wording requires quick GP confirmation for legal safety—without blaming the doctor.',
    'Give a concrete action update (direct urgent call to GP surgery already placed; expected completion within 15 minutes; offer delivery if he needs to return to her).',
    'Check his remaining worries and confirm clear follow-up.',
  ],
  interlocutorSecretBrief:
    'You are Paul Bennett, 56. Your wife is at home in severe cancer pain and you feel furious standing at a pharmacy counter for 35 minutes thinking red tape is delaying her morphine. Soften deeply once the pharmacist apologises sincerely, explains they are already speaking to the GP urgently, and offers free home delivery.',
  forbiddenUnexplainedJargon: [
    'misuse of drugs regulations schedule 2',
    'controlled drug statutory compliance',
    'opioid titration',
    'breakthrough nociception',
    'dispensing governance',
  ],
  initialPatientState: { trust: 0.38, frustration: 0.48 },
  gatedIceSecrets: [
    {
      id: 'ph-cd-ice-1',
      cueLabel: 'Home Urgency: Wife left alone at home crying in severe pain — wants to get back fast',
      trustThreshold: 0.55,
      topicProbeKeywords: ['wife', 'home', 'pain', 'alone', 'hurry', 'worried'],
      guardedHesitationReply:
        'I just need these tablets dispensed right now, not another ten minutes of paperwork!',
      unlockedDisclosureText:
        'My wife is lying at home alone crying in pain and I promised I would be back in fifteen minutes — standing here watching the clock feels unbearable.',
      targetIndicatorCode: 'A2',
    },
    {
      id: 'ph-cd-ice-2',
      cueLabel: 'Hidden Fear: Worries pharmacy suspects them of misusing strong painkillers',
      trustThreshold: 0.68,
      topicProbeKeywords: ['legal', 'check', 'doctor', 'think', 'suspect', 'wrong', 'rules'],
      guardedHesitationReply:
        'Every time we pick up strong pain relief it feels like an obstacle course.',
      unlockedDisclosureText:
        'Honestly, when nobody explained the delay, I started worrying you thought we were doing something wrong asking for morphine.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'ph-cd-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Sincere Apology & Private Empathy Validation (A2 / B1 / B2)',
      targetIndicatorCodes: ['A2', 'B1', 'B2'],
      patientCueText:
        'I have been waiting thirty-five minutes for my wife’s morphine! Why are you holding onto a doctor’s prescription while she is sitting at home in agony?',
      patientHiddenContextForCoop: 'Angry from fear for wife; softens when met with sincere apology and zero defensiveness.',
      expectedTaskGoal: 'Apologise sincerely for the frustrating 35-minute wait, validate his distress for his wife, and ask how she is managing right now.',
      requiredTaskKeywords: ['sorry', 'wait', 'wife', 'pain'],
      gradeBPlusClinicianModel:
        'Mr. Bennett, please step into our private room — I am truly sorry for this thirty-five-minute wait and for not updating you sooner. It sounds really distressing knowing your wife is at home in pain while you are waiting here. How is she managing right now, and has she got anyone with her?',
    },
    {
      id: 'ph-cd-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Transparent Legal Safety Explanation Without Blame (A3 / E2 / E3)',
      targetIndicatorCodes: ['A3', 'E2', 'E3'],
      patientCueText:
        'She is by herself and in tears! Do you think we are doing something wrong — why can you not just hand over the box?',
      patientHiddenContextForCoop: 'Relieved knowing it is a routine wording safety check and NOT suspicion.',
      expectedTaskGoal: 'Reassure him warmly there is zero suspicion, explain plainly the legal quantity wording check, confirm urgent direct GP contact is underway, and check if that reassures him.',
      requiredTaskKeywords: ['wrong', 'quantity', 'doctor', 'minutes', 'reassure'],
      gradeBPlusClinicianModel:
        'Please let me reassure you straight away that nobody thinks you have done anything wrong. By law, strong pain medicines need the total tablet quantity written in both words and numbers for safety, and that line was missed. I have already called the surgery duty doctor urgently and expect the corrected script within fifteen minutes. Does that make sense so far?',
    },
    {
      id: 'ph-cd-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Practical Delivery Solution & Supportive Closure (A4 / C3 / E4)',
      targetIndicatorCodes: ['A4', 'C3', 'E4'],
      patientCueText:
        'Thank you for explaining properly — I just hate leaving her alone another minute. What is the fastest way I can get this to her?',
      patientHiddenContextForCoop: 'Deeply relieved when offered priority home delivery or instant text alert.',
      expectedTaskGoal: 'Offer collaborative options (return straight to his wife while pharmacist arranges urgent priority delivery, or wait 15 min) and confirm direct contact.',
      requiredTaskKeywords: ['delivery', 'home', 'call', 'sound'],
      gradeBPlusClinicianModel:
        'It would really help if you head straight home to your wife right now, and the moment the script arrives we could send our priority driver straight to your door and call you when they leave. How does that sound, and is there anything else I can support you with today?',
    },
  ],
};

/* ============================================================================
 * PART 5 — DENTISTRY SPEAKING OSCE ROLE-PLAY CARDS (4 Distinct Trust-Gated Cards)
 * ========================================================================== */

const DENT_OSCE_SDCEP_ANTICOAG: OetProfessionRolePlayCard = {
  profession: 'dentistry',
  cardTitle: 'Dentistry OSCE · SDCEP 2nd-Ed Anticoagulated Extraction Counselling (INR <= 4.0)',
  clinicalSetting: 'General Dental Practice Surgery',
  patientPersonaName: 'Mrs. Margaret Clarke, 72',
  patientGender: 'female',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mrs. Margaret Clarke needs extraction of a fractured lower molar next week. She takes warfarin (INR 2.6, safely <= 4.0) for atrial fibrillation and plans to stop her blood thinner for 5 days beforehand because a friend told her she might bleed to death in the chair. Counsel her per SDCEP 2nd-Edition guidance: do NOT stop warfarin or apixaban when INR <= 4.0, explain local socket control (sponge, stitches, 30–60 min gauze pressure), paracetamol analgesia, and 24-hour precautions.',
  candidateTaskBullets: [
    'Open warmly and explore what she has heard or feels worried about regarding her blood thinner and tooth removal.',
    'Validate her fear of bleeding empathetically and explain clearly per SDCEP why stopping warfarin carries a much higher stroke risk while local socket packing controls bleeding safely when INR is 4.0 or below.',
    'Outline post-extraction care simply (30–60 min gauze pressure, paracetamol instead of ibuprofen, avoid vigorous rinsing, hot drinks, and smoking for 24 hours).',
    'Verify safety understanding using active Teach-Back and confirm her 24-hour pre-op INR check.',
  ],
  interlocutorSecretBrief:
    'You are Margaret Clarke, 72. Your neighbour told you to stop taking warfarin five days before getting a tooth pulled so you do not bleed out in the dentist chair. You are genuinely frightened of uncontrolled bleeding, yet also terrified of having a stroke. Soften warmly once the dentist explains local socket control clearly.',
  forbiddenUnexplainedJargon: [
    'thromboembolic cerebrovascular risk',
    'oxidised regenerated cellulose haemostasis',
    'alveolar osteitis',
    'anticoagulant interruption protocol',
    'analgesia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'dn-sd-ice-1',
      cueLabel: 'Dangerous Plan: Intends to stop warfarin 5 days before extraction on neighbour’s advice',
      trustThreshold: 0.55,
      topicProbeKeywords: ['warfarin', 'blood thinner', 'stop', 'tablets', 'before', 'plan'],
      guardedHesitationReply:
        'I brought my yellow booklet along, Doctor — I know blood thinners make extractions tricky.',
      unlockedDisclosureText:
        'Actually, Doctor, my neighbour told me I should stop taking my warfarin five days before next week’s extraction so I do not bleed nonstop in the chair — I was planning to skip tonight’s dose.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'dn-sd-ice-2',
      cueLabel: 'Hidden Fear: Lives alone — terrified of bleeding starting at midnight after clinic closes',
      trustThreshold: 0.68,
      topicProbeKeywords: ['alone', 'night', 'bleeding', 'home', 'emergency', 'scared'],
      guardedHesitationReply:
        'I just want to be sure everything stops properly before I walk out the door.',
      unlockedDisclosureText:
        'Since my husband passed away I live alone, and honestly I am terrified that the gum will start pouring blood at midnight when the dental clinic is shut.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'dn-sd-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Opening & Exploring Blood-Thinner Beliefs (A1 / C1 / B1)',
      targetIndicatorCodes: ['A1', 'C1', 'B1'],
      patientCueText:
        'Good morning, Doctor. I am quite nervous about having this broken back tooth taken out next week because of my warfarin tablets.',
      patientHiddenContextForCoop: 'Nervous; discloses her plan to stop warfarin when asked openly.',
      expectedTaskGoal: 'Greet warmly, normalize her worry, and ask one open question about what she has heard or planned regarding her warfarin.',
      requiredTaskKeywords: ['understandable', 'warfarin', 'thoughts', 'heard'],
      gradeBPlusClinicianModel:
        'Good morning, Mrs. Clarke, thank you for coming in to plan this carefully with me. It is completely understandable to feel nervous about tooth removal while taking a blood thinner. Before I talk through how we keep you safe, what have you heard or been wondering about your warfarin ahead of next week?',
    },
    {
      id: 'dn-sd-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · SDCEP Guidance (Do NOT Stop When INR <= 4.0) & Chunk-Check (A2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'E2', 'E3'],
      patientCueText:
        'My neighbour said I should stop my warfarin five days beforehand so I do not bleed to death! And living alone, I worry it will bleed at midnight.',
      patientHiddenContextForCoop: 'Relieved learning stroke protection stays intact and local packing/stitches control oozing.',
      expectedTaskGoal: 'Validate her fear warmly, explain clearly NOT to stop warfarin when INR <= 4.0 (preventing stroke) while local dissolvable packing, stitches, and firm gauze pressure control bleeding safely, and check understanding.',
      requiredTaskKeywords: ['not stop', 'stroke', '4.0', 'stitches', 'sense'],
      gradeBPlusClinicianModel:
        'I can hear how frightening that sounds, especially living on your own, and I am really glad you told me before skipping any doses. Under national dental safety guidelines, we strongly recommend you do not stop warfarin as long as your INR check is 4.0 or below — stopping risks a stroke, whereas we control gum bleeding right here using a small dissolvable packing sponge, gentle stitches, and 30 to 60 minutes of firm gauze pressure. Does that explanation make sense and reassure you a little?',
    },
    {
      id: 'dn-sd-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Home Aftercare, Safe Pain Relief & Teach-Back (A4 / E4 / E5)',
      targetIndicatorCodes: ['A4', 'E4', 'E5'],
      patientCueText:
        'Oh that takes a huge weight off my mind! What should I do at home afterwards, and which painkillers are safe?',
      patientHiddenContextForCoop: 'Calm and ready to recap the key aftercare steps.',
      expectedTaskGoal: 'Advise paracetamol (avoid ibuprofen), avoid vigorous rinsing/hot drinks/smoking for 24h, provide spare gauze + 24h out-of-hours number, and invite teach-back.',
      requiredTaskKeywords: ['paracetamol', 'rinsing', 'gauze', 'own words'],
      gradeBPlusClinicianModel:
        'For comfort at home, paracetamol is safest rather than ibuprofen, and avoiding vigorous rinsing, hot drinks, or smoking for 24 hours protects the healing clot. We will send you home with spare gauze packs and our 24-hour emergency dental number just in case. Just to make sure I have explained clearly, could you tell me in your own words your plan for your warfarin and first evening home?',
    },
  ],
};

const DENT_OSCE_TONGUE_PIERCING: OetProfessionRolePlayCard = {
  profession: 'dentistry',
  cardTitle: 'Dentistry OSCE · Tongue-Piercing Gingival Recession & Chipped Molar Harm-Reduction',
  clinicalSetting: 'General Dental Practice Check-Up',
  patientPersonaName: 'Ms. Zoe Evans, 21',
  patientGender: 'female',
  relationshipType: 'new_patient',
  candidateBackgroundText:
    'Ms. Zoe Evans chipped a lower molar biting down on her metal tongue-bar barbell, and examination shows early gum recession behind her lower front teeth. She loves her piercing and resists being ordered to take it out. Use non-judgemental autonomy-respecting harm reduction (explaining risks plainly and offering options like switching to a shorter soft plastic/acrylic ball or removing during sport/sleep).',
  candidateTaskBullets: [
    'Open warmly without lecturing or judging her piercing, and share the exam findings clearly in plain English.',
    'Explore what her piercing means to her and check her thoughts on the chipped tooth and receding gum.',
    'Negotiate practical harm-reduction options collaboratively (removing it ideally, or switching to a shorter soft plastic/acrylic bar and avoiding clicking it against teeth).',
    'Agree repair of the chipped molar and a monitoring check-up collaboratively.',
  ],
  interlocutorSecretBrief:
    'You are Zoe Evans, 21, art student. Your metal tongue stud is part of your personal identity and your previous dentist scolded you harshly. You resist flat orders to remove it, yet happily consider switching to a shorter soft acrylic ball and stopping the clicking habit once the dentist respects your choice.',
  forbiddenUnexplainedJargon: [
    'lingual gingival recession',
    'enamel micro-fracture',
    'periodontal attachment loss',
    'occlusal trauma',
    'prosthodontic restoration',
  ],
  initialPatientState: { trust: 0.40, frustration: 0.42 },
  gatedIceSecrets: [
    {
      id: 'dn-tp-ice-1',
      cueLabel: 'Unconscious Habit: Clicks metal barbell against lower front teeth while studying',
      trustThreshold: 0.55,
      topicProbeKeywords: ['click', 'play', 'habit', 'stud', 'teeth', 'chip'],
      guardedHesitationReply:
        'I barely even notice the bar is there anymore, honestly — biting it was just a fluke.',
      unlockedDisclosureText:
        'Actually, now that you mention the gum rubbing, I do unconsciously tap and click the metal ball against the back of my bottom teeth whenever I am stressed studying.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'dn-tp-ice-2',
      cueLabel: 'Autonomy Barrier: Previous dentist lectured her rudely — piercing is key to her identity',
      trustThreshold: 0.67,
      topicProbeKeywords: ['remove', 'take out', 'keep', 'choice', 'feel', 'identity'],
      guardedHesitationReply:
        'Look, I really do not want a lecture about taking my piercing out today.',
      unlockedDisclosureText:
        'My last dentist rolled his eyes and told me I was ruining my mouth — I love this piercing and am not ready to let the hole close completely, so I avoided dentists for two years.',
      targetIndicatorCode: 'A4',
    },
  ],
  exchanges: [
    {
      id: 'dn-tp-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Non-Judgemental Findings & Exploring Perspective (A1 / A3 / B1)',
      targetIndicatorCodes: ['A1', 'A3', 'B1'],
      patientCueText:
        'Hi Doctor, I chipped my back tooth slightly last week — I know you are probably going to tell me off about my tongue piercing.',
      patientHiddenContextForCoop: 'Defensive at first; immediately relaxes when met with respect and zero scolding.',
      expectedTaskGoal: 'Reassure her she is never judged here, explain the small molar chip and gentle gum wear plainly, and ask how she feels about protecting her teeth.',
      requiredTaskKeywords: ['judge', 'chip', 'gum', 'feel'],
      gradeBPlusClinicianModel:
        'Welcome in, Zoe — I promise I am not here to judge or tell you off, and every choice about your body is yours. Looking today, there is a small chip on your lower back tooth and early gum thinning behind your bottom front teeth where the metal ball taps. How do you feel about that, and what matters most to you?',
    },
    {
      id: 'dn-tp-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Collaborative Harm-Reduction Options (A2 / A4 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'A4', 'E2', 'E3'],
      patientCueText:
        'Honestly I love my piercing and do not want the hole to close, though I did not realise clicking it while studying was pushing my gums back.',
      patientHiddenContextForCoop: 'Excited to hear about soft plastic/acrylic balls and shorter bar lengths.',
      expectedTaskGoal: 'Validate her choice warmly, outline practical harm-reduction compromises (ideal removal vs switching to a shorter soft plastic/acrylic ball and avoiding tooth tapping), and check what feels realistic.',
      requiredTaskKeywords: ['plastic', 'shorter', 'realistic', 'option'],
      gradeBPlusClinicianModel:
        'I can hear how much your piercing means to you, and it sounds really understandable that you want to keep it. While removal protects teeth most, one realistic option we could try is switching to a shorter bar with soft plastic balls and avoiding tapping your teeth. How does that sound so far?',
    },
    {
      id: 'dn-tp-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Repair Plan & Collaborative Monitoring Closure (C3 / E4 / E5)',
      targetIndicatorCodes: ['C3', 'E4', 'E5'],
      patientCueText:
        'Switching to a shorter soft plastic ball sounds totally doable! Can we smooth out this chipped tooth and keep an eye on the gum?',
      patientHiddenContextForCoop: 'Happy, trusting, and committed to returning for regular checks.',
      expectedTaskGoal: 'Confirm smoothing/filling the chipped molar, note signs to watch (sensitivity/bleeding), and book a supportive 6-month gum review.',
      requiredTaskKeywords: ['smooth', 'six months', 'sensitivity', 'questions'],
      gradeBPlusClinicianModel:
        'That sounds like a brilliant step. It would really help if we smooth and repair that small molar chip today and check your gums again in six months. Please call sooner if you notice cold sensitivity or bleeding. Does that feel clear, and are there any other questions today?',
    },
  ],
};

const DENT_OSCE_PHOBIA_STOP_SIGNAL: OetProfessionRolePlayCard = {
  profession: 'dentistry',
  cardTitle: 'Dentistry OSCE · Severe Needle/Drill Dental Phobia & Trauma-Informed Stop-Signal Agenda',
  clinicalSetting: 'General Dental Practice Consultation Room',
  patientPersonaName: 'Mr. Sam Patel, 32',
  patientGender: 'male',
  relationshipType: 'new_patient',
  candidateBackgroundText:
    'Mr. Sam Patel avoided dentists for 8 years due to a painful childhood extraction without enough numbing. He came in only because a molar aches when drinking cold water. Reassure him calmly that today can be a look-only chat if he wishes, co-create a raised-hand stop signal, explain modern numbing gel + slow painless anaesthetic, and restore his sense of control.',
  candidateTaskBullets: [
    'Acknowledge his courage for walking through the door and explore what feels hardest about dental visits.',
    'Validate his childhood trauma empathetically without minimizing and guarantee zero surprise procedures today.',
    'Introduce a clear control agreement (raised left-hand stop signal, numbing gel before any future injection, headphones/breaks).',
    'Agree a gentle look-only step first and confirm he feels in charge.',
  ],
  interlocutorSecretBrief:
    'You are Sam Patel, 32. When you were nine, a dentist drilled before the numbing worked and ignored you crying. Your palms are sweating and you feel embarrassed being a grown man terrified of the chair. Melt with relief once the dentist promises zero drilling today and gives you a strict hand-raise stop signal.',
  forbiddenUnexplainedJargon: [
    'inferior alveolar nerve block',
    'reversible pulpitis',
    'topical benzocaine mucosa',
    'odontophobia',
    'cariogenic cavitation',
  ],
  initialPatientState: { trust: 0.38, frustration: 0.44 },
  gatedIceSecrets: [
    {
      id: 'dn-ph-ice-1',
      cueLabel: 'Childhood Trauma: Aged 9 a dentist drilled before numbing worked and ignored him crying',
      trustThreshold: 0.55,
      topicProbeKeywords: ['past', 'before', 'childhood', 'happened', 'experience', 'scared'],
      guardedHesitationReply:
        'I just hate the smell and the sound of dental clinics, Doctor — I have stayed away for eight years.',
      unlockedDisclosureText:
        'When I was nine, a dentist started drilling before the numbing kicked in and kept going even when I cried — ever since then sitting back in that chair makes my chest tighten.',
      targetIndicatorCode: 'B2',
    },
    {
      id: 'dn-ph-ice-2',
      cueLabel: 'Embarrassment Cue: Feels ashamed being a 32-year-old man terrified of needles',
      trustThreshold: 0.68,
      topicProbeKeywords: ['embarrassed', 'needle', 'injection', 'drill', 'control', 'stop'],
      guardedHesitationReply:
        'I know it sounds silly at my age, I just really dread injections.',
      unlockedDisclosureText:
        'Honestly, I feel really embarrassed being a thirty-two-year-old man with sweaty palms over a tiny needle, and I only came in because cold water shoots pain through my back tooth.',
      targetIndicatorCode: 'A2',
    },
  ],
  exchanges: [
    {
      id: 'dn-ph-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Trauma-Informed Welcome & Zero-Pressure Agenda (A1 / A2 / C1)',
      targetIndicatorCodes: ['A1', 'A2', 'C1'],
      patientCueText:
        'Hi Doctor — I have not been near a dentist in eight years and my hands are shaking just sitting here. Please tell me you are not going to drill anything today.',
      patientHiddenContextForCoop: 'Visibly tense; relaxes dramatically when promised zero drilling today.',
      expectedTaskGoal: 'Praise his courage warmly, promise zero drilling or injections today, and ask what worries him most.',
      requiredTaskKeywords: ['courage', 'nothing', 'chat', 'worries'],
      gradeBPlusClinicianModel:
        'Welcome in, Sam — thank you for coming today, because walking through the door after eight years takes real courage. I promise you right now that we will do zero drilling and zero injections today; we can simply chat at your pace. What part of dental visits worries you most?',
    },
    {
      id: 'dn-ph-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy Validation & Raised-Hand Stop Signal (A2 / B2 / A4)',
      targetIndicatorCodes: ['A2', 'B2', 'A4'],
      patientCueText:
        'When I was nine, a dentist kept drilling before I was numb even when I cried. I feel embarrassed admitting I am terrified of losing control in the chair.',
      patientHiddenContextForCoop: 'Feels deeply respected by the stop-signal contract and numbing gel explanation.',
      expectedTaskGoal: 'Normalize his reaction without judgement, introduce the raised left-hand instant stop signal and painless numbing gel for any future visit, and check how that feels.',
      requiredTaskKeywords: ['sorry', 'understandable', 'hand', 'stop', 'feel'],
      gradeBPlusClinicianModel:
        'I am really sorry you went through that as a child, and there is nothing to feel embarrassed about — anyone who felt trapped in pain like that would feel anxious. Here, you stay completely in charge: if you raise your left hand at any second, we stop immediately, no questions asked. If we ever need treatment later, we use numbing gel first and always test gently so you feel zero pain. How would you feel about trying just a quick mirror look today?',
    },
    {
      id: 'dn-ph-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Agreed Gentle Next Step & Shared Closure (C3 / E3 / E4)',
      targetIndicatorCodes: ['C3', 'E3', 'E4'],
      patientCueText:
        'Knowing I can raise my hand to stop and that today is only a gentle mirror look actually makes my shoulders drop. Let us have a quick look.',
      patientHiddenContextForCoop: 'Calm, smiling slightly, and trusting.',
      expectedTaskGoal: 'Confirm step-by-step narration during the gentle look, remind him of the hand signal, and check if he is comfortable starting.',
      requiredTaskKeywords: ['explain', 'hand', 'breaks', 'ready'],
      gradeBPlusClinicianModel:
        'Wonderful — I will keep the chair upright at a comfortable angle, explain every tiny step before I do it, and we can take breaks whenever you wish. Remember, raise your left hand anytime and I pause straight away. Are you comfortable for me to gently look with just the small mirror now?',
    },
  ],
};

const DENT_OSCE_RCT_VS_EXTRACTION: OetProfessionRolePlayCard = {
  profession: 'dentistry',
  cardTitle: 'Dentistry OSCE · Root-Canal vs Extraction Shared Consent & Cost Transparency',
  clinicalSetting: 'General Dental Practice Treatment Discussion',
  patientPersonaName: 'Mrs. Nadia Khan, 48',
  patientGender: 'female',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mrs. Nadia Khan has an infected upper premolar (tooth 25) that is restorable with root-canal treatment + crown (higher upfront cost/visits, saves natural tooth) OR removable via simple extraction (lower cost/single visit, leaves a visible gap unless replaced later). Share both options neutrally, explore her priorities, and support informed shared consent without pressure.',
  candidateTaskBullets: [
    'Explain clearly in plain English why the nerve inside tooth 25 is infected and needs treatment.',
    'Present both realistic options neutrally (saving the tooth via root canal vs removing it), including time, comfort, and honest costs.',
    'Explore her priorities (smile appearance, comfort, budget) with a single open question.',
    'Check understanding and agree next steps collaboratively without rushing her.',
  ],
  interlocutorSecretBrief:
    'You are Nadia Khan, 48. You worry a gap in your upper smile will show when you laugh at your son’s graduation, yet you are terrified a root canal will hurt badly and strain your household budget. Engage warmly once the dentist compares both choices calmly and mentions phased payments.',
  forbiddenUnexplainedJargon: [
    'necrotic pulp extirpation',
    'periapical periodontitis',
    'prosthodontic bridge',
    'endodontic obturation',
    'analgesia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.38 },
  gatedIceSecrets: [
    {
      id: 'dn-rc-ice-1',
      cueLabel: 'Pain Myth: Believes root-canal treatment is excruciatingly painful',
      trustThreshold: 0.55,
      topicProbeKeywords: ['pain', 'hurt', 'root canal', 'scared', 'comfortable'],
      guardedHesitationReply:
        'Everyone I know winces whenever they hear the words root canal, Doctor.',
      unlockedDisclosureText:
        'Honestly, I have heard horror stories that root-canal treatment is agony, so part of me wondered if just pulling the tooth would be less painful.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'dn-rc-ice-2',
      cueLabel: 'Smile & Budget Tension: Son’s graduation photos soon, yet tight household budget',
      trustThreshold: 0.68,
      topicProbeKeywords: ['cost', 'budget', 'gap', 'smile', 'money', 'graduation'],
      guardedHesitationReply:
        'I just want to make a sensible decision without rushing.',
      unlockedDisclosureText:
        'My son graduates in two months and I would hate having a visible gap in our family photos, yet paying for a root canal and crown all in one go feels really tight for our budget right now.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'dn-rc-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Clear Diagnosis & Neutral Options Overview (C1 / E2 / E3)',
      targetIndicatorCodes: ['C1', 'E2', 'E3'],
      patientCueText:
        'Doctor, the X-ray showed infection under my upper tooth — does it definitely have to come out, or can it be saved?',
      patientHiddenContextForCoop: 'Wants honest plain-English comparison without feeling sold to.',
      expectedTaskGoal: 'Explain simply that the tooth nerve is infected, outline saving it (root canal + protective cap) versus removing it neutrally, and ask what matters most to her.',
      requiredTaskKeywords: ['save', 'remove', 'options', 'matters'],
      gradeBPlusClinicianModel:
        'The good news is the tooth does not automatically have to come out — you have two clear options. Option one is root-canal treatment to gently clean out the infected nerve and save your natural tooth; option two is simply removing the tooth in one quicker visit, which leaves a small space. Before we go into details, what matters most to you when weighing those two choices?',
    },
    {
      id: 'dn-rc-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy for Pain Myth & Budget Clarity (A2 / B2 / E2)',
      targetIndicatorCodes: ['A2', 'B2', 'E2'],
      patientCueText:
        'I really do not want a gap for my son’s graduation photos, yet I heard root canals hurt terribly and cost a fortune all at once.',
      patientHiddenContextForCoop: 'Relieved hearing modern numbing feels like a normal filling and payments can be staged.',
      expectedTaskGoal: 'Validate both her graduation smile wish and budget worry warmly, reassure that thorough local numbing makes root-canal feel like a longer filling, explain staged appointments/payments, and check how that feels.',
      requiredTaskKeywords: ['understandable', 'numb', 'filling', 'stages', 'feel'],
      gradeBPlusClinicianModel:
        'Congratulations on your son’s graduation — it is completely understandable to want a confident smile without financial shock or pain. With modern numbing, a root canal feels very much like having a longer routine filling, and because we complete cleaning and protective capping in stages, we can spread payments out gently too. How would you feel about looking at a written quote for both options?',
    },
    {
      id: 'dn-rc-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Pressure-Free Written Consent & Closure (A4 / C3 / E4)',
      targetIndicatorCodes: ['A4', 'C3', 'E4'],
      patientCueText:
        'Spreading it in stages and knowing it stays completely numb makes saving the tooth feel so much more achievable. Can I take the written plan home to chat with my husband?',
      patientHiddenContextForCoop: 'Feels respected and ready to book once she confirms at home.',
      expectedTaskGoal: 'Encourage taking the written comparison home, advise interim pain safety, and check if she has any remaining questions.',
      requiredTaskKeywords: ['written', 'home', 'swelling', 'questions'],
      gradeBPlusClinicianModel:
        'Of course — there is zero rush, and taking the written comparison and staged cost sheet home to discuss with your husband is a great idea. In the meantime, please contact us straight away if facial swelling or fever starts. Are there any other questions I can answer before I print your plan?',
    },
  ],
};

/* ============================================================================
 * PART 6 — PHYSIOTHERAPY SPEAKING OSCE ROLE-PLAY CARDS (4 Distinct Trust-Gated Cards)
 * ========================================================================== */

const PHYSIO_OSCE_TKR_KINESIOPHOBIA: OetProfessionRolePlayCard = {
  profession: 'physiotherapy',
  cardTitle: 'Physiotherapy OSCE · Post-TKR Kinesiophobia & Stair-Climbing Fear-Avoidance Coaching',
  clinicalSetting: 'Outpatient Orthopaedic Physiotherapy Gym',
  patientPersonaName: 'Mrs. Barbara Foster, 69',
  patientGender: 'female',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Mrs. Barbara Foster is 2 weeks post-right total knee replacement. Her wound is healing cleanly and the joint is solid, yet she refuses to bend past 65° or try stairs because she fears the pulling ache will snap her new metal knee. Coach her empathetically separating normal muscular stretching soreness from structural joint damage, teach safe stair steps ("good leg up, operated leg down + handrail"), and agree a gentle achievable goal.',
  candidateTaskBullets: [
    'Open warmly, praise her early wound healing, and explore what feels scary when bending the knee or facing stairs.',
    'Validate her fear empathetically and explain plainly that the metal-and-plastic joint is rock solid — mild pulling ache is tight healing muscles stretching, not structural damage.',
    'Coach the plain-English stair rule ("good leg up to heaven, operated leg down to earth" + handrail) and timing pain relief 45 minutes beforehand.',
    'Co-agree one small realistic target and verify understanding using brief Teach-Back.',
  ],
  interlocutorSecretBrief:
    'You are Barbara Foster, 69. Whenever your knee pulls during bending you freeze because you imagine the stitches ripping open or the artificial joint snapping loose. You have been sleeping downstairs on a sofa fearing your 12 stairs. Relax visibly once the physio explains the implant strength and teaches "good leg up, operated leg down".',
  forbiddenUnexplainedJargon: [
    'kinesiophobia',
    'arthrofibrosis',
    'quadriceps inhibition',
    'prosthetic loosening',
    'analgesia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'pt-tk-ice-1',
      cueLabel: 'Damage Fear: Believes normal pulling ache means stitches ripping or metal implant snapping',
      trustThreshold: 0.55,
      topicProbeKeywords: ['damage', 'snap', 'hurt', 'bend', 'scared', 'pain', 'pulling'],
      guardedHesitationReply:
        'It just feels awfully tight whenever I bend it, so I figure my body is telling me to stop.',
      unlockedDisclosureText:
        'Honestly, every time my knee pulls during exercises I freeze because I picture the stitches ripping open or the new metal joint snapping loose inside.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'pt-tk-ice-2',
      cueLabel: 'Home Impact: Sleeping uncomfortably on downstairs sofa terrified of her 12 stairs',
      trustThreshold: 0.68,
      topicProbeKeywords: ['stairs', 'sleep', 'bed', 'home', 'upstairs', 'sofa'],
      guardedHesitationReply:
        'I am getting around the downstairs lounge alright for now.',
      unlockedDisclosureText:
        'I have been sleeping on our narrow downstairs sofa for two weeks with an aching back because the thought of climbing our twelve stairs to my own bed terrifies me.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'pt-tk-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Warm Encouragement & Exploring Fear of Movement (A1 / B1 / D1)',
      targetIndicatorCodes: ['A1', 'B1', 'D1'],
      patientCueText:
        'Morning — my scar looks neat, though I have barely bent the knee past halfway this week because that tight pulling feeling really puts me off.',
      patientHiddenContextForCoop: 'Cautious; shares her fear of snapping the implant when asked kindly.',
      expectedTaskGoal: 'Praise her clean wound progress, normalize stiffness at week 2, and ask one open question about what worries her when the knee pulls.',
      requiredTaskKeywords: ['wound', 'tight', 'worries', 'mind'],
      gradeBPlusClinicianModel:
        'Good morning, Mrs. Foster, your scar really is healing nicely at two weeks. It is completely normal for a new knee to feel tight right now, and I want to work entirely at a pace that feels safe for you. When you feel that pulling sensation while bending, what goes through your mind or worries you most?',
    },
    {
      id: 'pt-tk-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy & Separating Muscular Soreness From Damage (A2 / B2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
      patientCueText:
        'I picture the new metal joint snapping loose or tearing open! And I have been stuck sleeping on my downstairs sofa terrified of my twelve stairs.',
      patientHiddenContextForCoop: 'Visibly relieved hearing the joint is rock solid and mild ache is stretching muscle.',
      expectedTaskGoal: 'Validate her fear and sleepless sofa nights warmly, explain plainly why the implant is structurally solid and mild pulling ache is safe stretching (not damage), and check how that sounds.',
      requiredTaskKeywords: ['solid', 'damage', 'muscles', 'sense'],
      gradeBPlusClinicianModel:
        'I can hear how scary that feels, and sleeping on a sofa for two weeks must be exhausting. I want to reassure you clearly that your new joint is rock solid — gentle bending cannot snap or loosen it. That pulling feeling is simply healing muscles and skin gently stretching, not structural damage, and timing your pain relief 45 minutes beforehand makes bending much easier. Does that explanation make sense and reassure you a little?',
    },
    {
      id: 'pt-tk-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Stair Rule Coaching & Active Teach-Back (A4 / C2 / E3 / E5)',
      targetIndicatorCodes: ['A4', 'C2', 'E3', 'E5'],
      patientCueText:
        'Knowing it is safe stretching rather than damage changes everything! Could you show me how to tackle my stairs safely so I can get back to my own bed?',
      patientHiddenContextForCoop: 'Eager to learn "good leg up, operated leg down" and repeat it back.',
      expectedTaskGoal: 'Teach the simple handrail stair rule ("good leg up, operated leg down"), suggest practising just 3 practice steps together today, and invite brief teach-back.',
      requiredTaskKeywords: ['good leg up', 'operated leg down', 'handrail', 'own words'],
      gradeBPlusClinicianModel:
        'I would love to practise just three gentle steps together with a sturdy handrail right here. An easy phrase to remember is "good leg up, operated leg down" — stepping up with your strong left leg first, and stepping down leading with your operated right leg while holding the rail. Just to check I have explained clearly, could you tell me in your own words which leg leads going up and coming down?',
    },
  ],
};

const PHYSIO_OSCE_LBP_CATASTROPHIZING: OetProfessionRolePlayCard = {
  profession: 'physiotherapy',
  cardTitle: 'Physiotherapy OSCE · Chronic Low-Back Pain Catastrophizing & Graded-Exposure Goals',
  clinicalSetting: 'Musculoskeletal Physiotherapy Outpatient Clinic',
  patientPersonaName: 'Mr. Mark Taylor, 46',
  patientGender: 'male',
  relationshipType: 'new_patient',
  candidateBackgroundText:
    'Mr. Mark Taylor has 6 months of persistent mechanical low-back pain (normal neurological screen, no red flags). His MRI mentioned "mild age-related disc degeneration", which convinced him his spine is crumbling so he quit walking and picking up his toddler. Reassure him empathetically in plain English that MRI changes are common normal "grey hairs of the spine", separate pain from structural harm, and co-set one realistic graded activity goal.',
  candidateTaskBullets: [
    'Validate how draining six months of back pain feels and explore what the MRI report means to him.',
    'Reassure plainly without jargon that mild disc wear is common even in pain-free adults ("normal wrinkles on the inside") and safe movement nourishes the spine.',
    'Co-design one graded-exposure goal (e.g., 10-minute gentle walk + safe knee-bend lifting practice) using collaborative graded modals.',
    'Check understanding and agree clear red-flag safety-netting.',
  ],
  interlocutorSecretBrief:
    'You are Mark Taylor, 46. Reading "disc degeneration" on your MRI terrified you that your spine is crumbling like dry chalk, so you stopped playing on the floor with your three-year-old son. Feel huge relief once the physiotherapist explains MRI findings plainly and helps you set a realistic walking goal.',
  forbiddenUnexplainedJargon: [
    'degenerative discopathy',
    'central sensitization',
    'nociceptive plasticity',
    'radiculopathy',
    'kinesiophobia',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.40 },
  gatedIceSecrets: [
    {
      id: 'pt-lb-ice-1',
      cueLabel: 'MRI Catastrophizing: Thinks "disc degeneration" means his spine is crumbling like chalk',
      trustThreshold: 0.55,
      topicProbeKeywords: ['mri', 'scan', 'degeneration', 'disc', 'crumbling', 'damage'],
      guardedHesitationReply:
        'The scan said my discs are worn down, so I try to keep my back completely stiff and still.',
      unlockedDisclosureText:
        'Honestly, reading the word degeneration on my scan terrified me — I picture my spine crumbling like dry chalk if I bend forward the wrong way.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'pt-lb-ice-2',
      cueLabel: 'Emotional Loss: Stopped picking up his 3-year-old son and fears ending up in a wheelchair',
      trustThreshold: 0.68,
      topicProbeKeywords: ['son', 'child', 'family', 'lift', 'wheelchair', 'future', 'miss'],
      guardedHesitationReply:
        'It has slowed me down quite a bit around the house over the last six months.',
      unlockedDisclosureText:
        'What breaks my heart is refusing to lift my three-year-old son when he reaches up to me — I keep panicking I will end up in a wheelchair if I hurt it again.',
      targetIndicatorCode: 'B2',
    },
  ],
  exchanges: [
    {
      id: 'pt-lb-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Empathy & Exploring MRI Beliefs (A1 / A2 / B1)',
      targetIndicatorCodes: ['A1', 'A2', 'B1'],
      patientCueText:
        'Hi — my back has ached for six months and my MRI report said mild disc degeneration. Should I wear a rigid brace and stop bending altogether?',
      patientHiddenContextForCoop: 'Anxious; opens up about crumbling-spine image when asked kindly.',
      expectedTaskGoal: 'Validate how draining persistent pain feels and ask what the phrase "disc degeneration" made him picture.',
      requiredTaskKeywords: ['exhausting', 'scan', 'picture', 'worries'],
      gradeBPlusClinicianModel:
        'Hello Mr. Taylor, I can hear how exhausting living with six months of back pain has been. Before we plan any exercises, I would love to hear what reading "disc degeneration" on your scan made you picture or worry about most?',
    },
    {
      id: 'pt-lb-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Plain-English Spine Resilience Reassurance & Chunk-Check (A2 / B2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
      patientCueText:
        'It sounds like my spine is crumbling like chalk! I have even stopped lifting my three-year-old son because I am scared of ending up in a wheelchair.',
      patientHiddenContextForCoop: 'Deeply reassured by the "normal grey hairs on the inside" explanation.',
      expectedTaskGoal: 'Validate his heartache over his son warmly, explain clearly that mild disc changes are normal age signs seen in pain-free backs ("grey hairs on the inside") and movement strengthens the back, and check how that feels.',
      requiredTaskKeywords: ['grey hairs', 'strong', 'movement', 'sense'],
      gradeBPlusClinicianModel:
        'It is completely understandable to feel frightened when you see scary scan words, and missing out on cuddles with your little boy must feel awful. The reassuring truth is that spines are remarkably strong — mild disc wear appears on scans of most healthy pain-free adults in their forties, a bit like normal grey hairs on the inside. Gentle, graded movement actually lubricates and strengthens your back rather than wearing it out. Does that perspective make sense so far?',
    },
    {
      id: 'pt-lb-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Graded-Exposure Goal & Safety Closure (A4 / C3 / E5)',
      targetIndicatorCodes: ['A4', 'C3', 'E5'],
      patientCueText:
        '"Grey hairs on the inside" takes away half the terror! How do we safely build back up so I can play with my son again?',
      patientHiddenContextForCoop: 'Motivated and hopeful to start a 10-minute walk + gentle knee-bend practice.',
      expectedTaskGoal: 'Collaboratively propose a realistic first-week graded step (10-minute daily walk + gentle hip-hinge lifts), give clear red flags, and check comfort.',
      requiredTaskKeywords: ['ten-minute', 'gradually', 'numbness', 'sound'],
      gradeBPlusClinicianModel:
        'One really realistic starting goal could be a comfortable ten-minute daily walk plus gentle chair-height bending practice this week, building gradually toward picking up your son with confidence. While your nerve check today is completely reassuring, please seek prompt medical review if you ever notice new leg numbness or bladder changes. How does that starting plan sound to you?',
    },
  ],
};

const PHYSIO_OSCE_STROKE_SPOUSE: OetProfessionRolePlayCard = {
  profession: 'physiotherapy',
  cardTitle: 'Physiotherapy OSCE · Negotiating Realistic Stroke Recovery Milestones With Anxious Spouse',
  clinicalSetting: 'Inpatient Stroke Rehabilitation Unit',
  patientPersonaName: 'Mr. Alan Morris, 66 (Husband of Stroke Patient)',
  patientGender: 'male',
  relationshipType: 'anxious_carer_or_relative',
  candidateBackgroundText:
    'Mr. Alan Morris’s wife is 3 weeks post-moderate stroke and just started standing with one-person assistance. Alan is upset she is not walking unaided yet and demands two hours of aggressive walking drills daily. Validate his devotion and grief gently, explain neuro-fatigue and why short frequent task-specific practice builds steadier recovery, and invite him into achievable shared milestones.',
  candidateTaskBullets: [
    'Acknowledge his devotion and understandable impatience empathetically without becoming defensive.',
    'Explain clearly in plain English how the recovering brain tires quickly (post-stroke fatigue), so short focused sessions actually rewire movement faster than exhausting drills.',
    'Highlight real concrete progress already achieved (sitting balance -> standing with one helper) and co-set realistic 2-week milestones.',
    'Invite Alan to participate safely in gentle seated exercises and check his thoughts.',
  ],
  interlocutorSecretBrief:
    'You are Alan Morris, 66. Seeing your energetic wife unable to walk terrifies you that she will never come home. You push for harder drills because you feel helpless. Soften warmly once the physio validates your love and shows you concrete progress plus how you can help safely.',
  forbiddenUnexplainedJargon: [
    'neuroplasticity',
    'hemiplegic spasticity',
    'proprioceptive neuromuscular facilitation',
    'cortical reorganization',
    'hypertonia',
  ],
  initialPatientState: { trust: 0.38, frustration: 0.46 },
  gatedIceSecrets: [
    {
      id: 'pt-ss-ice-1',
      cueLabel: 'Hidden Fear: Terrified his wife will never return home and need a care home',
      trustThreshold: 0.55,
      topicProbeKeywords: ['home', 'future', 'walk', 'worried', 'scared', 'care'],
      guardedHesitationReply:
        'I just think she needs far more walking practice every single day.',
      unlockedDisclosureText:
        'Truthfully, I am terrified that if she does not get walking quickly this month, the doctors will tell us she can never come home to our bungalow.',
      targetIndicatorCode: 'B2',
    },
    {
      id: 'pt-ss-ice-2',
      cueLabel: 'Helplessness Cue: Feels useless sitting beside her bed unable to fix things',
      trustThreshold: 0.68,
      topicProbeKeywords: ['help', 'together', 'involved', 'exercises', 'helpless', 'role'],
      guardedHesitationReply:
        'I am here every afternoon anyway, I just watch the clock.',
      unlockedDisclosureText:
        'We have been married forty years and sitting beside her bed feeling completely helpless is tearing me apart — I just want something useful I can do to help her improve.',
      targetIndicatorCode: 'A2',
    },
  ],
  exchanges: [
    {
      id: 'pt-ss-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Empathy Validation & Exploring Underlying Fear (A2 / B1 / B2)',
      targetIndicatorCodes: ['A2', 'B1', 'B2'],
      patientCueText:
        'Look, she has been in here three weeks and you only do thirty minutes of walking practice! Why are you not pushing her harder so she gets back on her feet?',
      patientHiddenContextForCoop: 'Frustrated out of love and fear; lowers guard when devotion is praised.',
      expectedTaskGoal: 'Acknowledge how deeply he cares for his wife, avoid defensiveness, and ask what worries him most about her recovery.',
      requiredTaskKeywords: ['care', 'understandable', 'worries', 'recovery'],
      gradeBPlusClinicianModel:
        'Mr. Morris, I can hear how deeply you care about your wife and how frustrating it feels watching recovery move slower than you hoped. Anyone who loves their partner would want to do everything possible. Can I ask what has been worrying you most about her progress right now?',
    },
    {
      id: 'pt-ss-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Plain Brain-Fatigue Explanation & Celebrating Concrete Gains (E2 / E3 / C2)',
      targetIndicatorCodes: ['E2', 'E3', 'C2'],
      patientCueText:
        'I am terrified she will never come home to our bungalow! And sitting beside her bed feeling helpless is awful.',
      patientHiddenContextForCoop: 'Appreciates hearing concrete gains (from 2 helpers to 1) and why short sessions prevent setbacks.',
      expectedTaskGoal: 'Validate his wish to bring her home, explain plainly why a healing brain tires fast so short focused sessions build stronger rewiring than two exhausting hours, highlight real progress, and check how that sounds.',
      requiredTaskKeywords: ['home', 'brain', 'short', 'progress', 'sense'],
      gradeBPlusClinicianModel:
        'Bringing her safely home to your bungalow is our shared goal too. After a stroke, the healing brain burns huge energy relearning balance, so two exhausting hours actually causes muscle fatigue and falls, whereas short, focused sessions rebuild pathways much more steadily. Already, she has progressed from needing two people just to sit up to standing safely with only one helper. Does that explain why we pace her sessions this way?',
    },
    {
      id: 'pt-ss-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Giving Alan a Safe Partner Role & 2-Week Milestone (A4 / C3 / E4)',
      targetIndicatorCodes: ['A4', 'C3', 'E4'],
      patientCueText:
        'I had not realised how hard her brain is working — and you are right, she could barely sit up two weeks ago. Is there anything safe I can help her with when I visit?',
      patientHiddenContextForCoop: 'Feels empowered and grateful to join gentle seated arm/ankle exercises.',
      expectedTaskGoal: 'Invite him into safe supervised afternoon seated exercises + family joint session tomorrow, set a realistic 2-week step goal, and check comfort.',
      requiredTaskKeywords: ['seated', 'tomorrow', 'two weeks', 'feel'],
      gradeBPlusClinicianModel:
        'I would love to include you directly — tomorrow afternoon, could we show you two safe seated ankle and hand exercises you can practise gently with her for ten minutes when she feels fresh? Together, our realistic two-week goal is steady transfer steps toward a walking frame. How would you feel about joining us tomorrow?',
    },
  ],
};

const PHYSIO_OSCE_ANKLE_RETURN_SPORT: OetProfessionRolePlayCard = {
  profession: 'physiotherapy',
  cardTitle: 'Physiotherapy OSCE · Lateral Ankle Sprain Graded Return-to-Sport & Safety-Netting',
  clinicalSetting: 'Sports & Musculoskeletal Physiotherapy Clinic',
  patientPersonaName: 'Ms. Chloe Patel, 24',
  patientGender: 'female',
  relationshipType: 'known_follow_up',
  candidateBackgroundText:
    'Ms. Chloe Patel is 10 days post-Grade 2 lateral ankle ligament sprain (X-ray excluded fracture). Swelling is mostly down and walking feels okay, so she wants to play a full 60-minute netball tournament match this Sunday. Negotiate a safe milestone-based return-to-sport plan (single-leg balance, pain-free hop/cut drills, ankle brace) rather than rushing straight back into match pivoting.',
  candidateTaskBullets: [
    'Celebrate her rapid swelling improvement and explore what Sunday’s match means to her.',
    'Explain clearly in plain English why ligaments need gradual stability training (balance, hopping, pivoting) to prevent chronic re-spraining.',
    'Collaboratively negotiate safe functional milestones before full match play (and supportive lace-up brace/taping option).',
    'Confirm clear swelling/pain red flags and verify understanding.',
  ],
  interlocutorSecretBrief:
    'You are Chloe Patel, 24, netball wing attack. Your university alumni tournament is this Sunday and you fear letting teammates down. Once the physio respects your sport goal and shows clear hop-test milestones (not an arbitrary ban), agree to start with controlled agility drills first.',
  forbiddenUnexplainedJargon: [
    'anterior talofibular ligament laxity',
    'proprioceptive mechanoreceptor deficit',
    'chronic ankle instability',
    'inversion biomechanics',
    'effusion',
  ],
  initialPatientState: { trust: 0.42, frustration: 0.38 },
  gatedIceSecrets: [
    {
      id: 'pt-ak-ice-1',
      cueLabel: 'Hidden Symptom: Ankle still wobbles slightly on uneven pavement and aches after 20 min standing',
      trustThreshold: 0.55,
      topicProbeKeywords: ['wobble', 'uneven', 'balance', 'feel', 'walking', 'ache'],
      guardedHesitationReply:
        'Walking around the house feels mostly fine now, so I thought it was basically healed.',
      unlockedDisclosureText:
        'Actually, if I step on an uneven paving stone it still feels a tiny bit wobbly, and it aches mildly if I stand for twenty minutes.',
      targetIndicatorCode: 'B1',
    },
    {
      id: 'pt-ak-ice-2',
      cueLabel: 'Team Pressure: University alumni netball tournament Sunday — hates letting teammates down',
      trustThreshold: 0.67,
      topicProbeKeywords: ['sunday', 'netball', 'team', 'match', 'tournament', 'play'],
      guardedHesitationReply:
        'I really want to get back on court as soon as humanly possible.',
      unlockedDisclosureText:
        'Our big alumni netball tournament is this Sunday and we barely have enough players — I hate feeling like I am letting the whole squad down by sitting out.',
      targetIndicatorCode: 'A4',
    },
  ],
  exchanges: [
    {
      id: 'pt-ak-e1',
      turnNumber: 1,
      stageFocusLabel: 'Turn 1 · Positive Opening & Exploring Current Stability (A1 / D1 / B1)',
      targetIndicatorCodes: ['A1', 'D1', 'B1'],
      patientCueText:
        'Hi! Most of the bruising on my ankle has faded and I can walk normally now — am I good to play our netball tournament this Sunday?',
      patientHiddenContextForCoop: 'Eager to play; reveals slight wobble on uneven ground when asked calmly.',
      expectedTaskGoal: 'Praise her great early recovery, respect her netball goal, and ask one open question about how the ankle feels on uneven ground or quick turns.',
      requiredTaskKeywords: ['bruising', 'netball', 'uneven', 'feel'],
      gradeBPlusClinicianModel:
        'Hello Chloe, it is brilliant to see how much that swelling and bruising have settled in ten days. I know how much getting back on the netball court matters to you. Before we test whether it is ready for match pivoting, how has the ankle been feeling when you walk on uneven ground or stand for longer spells?',
    },
    {
      id: 'pt-ak-e2',
      turnNumber: 2,
      stageFocusLabel: 'Turn 2 · Empathy & Plain Ligament Stability Explanation (A2 / B2 / E2 / E3)',
      targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
      patientCueText:
        'It still wobbles slightly on uneven paving stones, though we are short on players Sunday and I hate letting the team down!',
      patientHiddenContextForCoop: 'Convinced by the clear explanation that pivoting too early causes repeated long-term sprains.',
      expectedTaskGoal: 'Validate her loyalty to her teammates warmly, explain plainly why that wobble means the side ligaments need balance/hop retraining before sudden netball stops so she avoids a worse re-tear, and check how that sounds.',
      requiredTaskKeywords: ['understandable', 'ligaments', 'balance', 're-sprain', 'sense'],
      gradeBPlusClinicianModel:
        'It is completely understandable not wanting to let your teammates down for a big tournament. That tiny wobble on uneven ground is an important clue: even though bruising has faded, the stretched side ligaments still need brief balance and hopping retraining before sudden netball stops—otherwise one awkward landing could re-sprain it badly and sideline you for months. Does that make sense so far?',
    },
    {
      id: 'pt-ak-e3',
      turnNumber: 3,
      stageFocusLabel: 'Turn 3 · Milestone Return-to-Play Plan & Brace Option (A4 / C3 / E5)',
      targetIndicatorCodes: ['A4', 'C3', 'E5'],
      patientCueText:
        'Being sidelined for months sounds way worse than missing one Sunday! What milestones do I need to pass to get back safely?',
      patientHiddenContextForCoop: 'Motivated and committed to the clear 3-step hop/cut progression.',
      expectedTaskGoal: 'Outline clear functional return milestones (30s single-leg balance, pain-free straight hops, controlled side cuts + lace-up brace/tape) and red flags.',
      requiredTaskKeywords: ['balance', 'hop', 'brace', 'swelling', 'sound'],
      gradeBPlusClinicianModel:
        'I love that long-term mindset. We can use three clear milestones rather than guesswork: steady thirty-second single-leg balance, pain-free straight hopping, and controlled side-to-side cuts—plus a supportive lace-up brace for your first games back. Please ease back and let us know if fresh swelling or sharp catching pain returns. How does testing step one together today sound?',
    },
  ],
};

/* ============================================================================
 * PART 7 — LESSON-SCOPED MAPS FOR O5 (10 LESSONS), O8-M5, O6 (10 LESSONS) & O8-M6
 * ========================================================================== */

export const OET_ALLIED_O5_WRITING_BY_LESSON_ID: Record<
  string,
  Record<OetAlliedProfession, OetProfessionWritingCasePacket>
> = {
  'o5-l1': {
    pharmacy: scopeWritingPacket(PHARM_TRIPLE_WHAMMY_AKI, 'o5-l1-ph'),
    dentistry: scopeWritingPacket(DENT_TOOTH26_ENDODONTIC, 'o5-l1-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_MCP_RA_SCREEN, 'o5-l1-pt'),
  },
  'o5-l2': {
    pharmacy: scopeWritingPacket(PHARM_CLARITHROMYCIN_SIMVASTATIN, 'o5-l2-ph'),
    dentistry: scopeWritingPacket(DENT_TOOTH38_IMPACTED_OMFS, 'o5-l2-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_POST_TKR_KINESIOPHOBIA, 'o5-l2-pt'),
  },
  'o5-l3': {
    pharmacy: scopeWritingPacket(PHARM_WARFARIN_INR58_HOLD, 'o5-l3-ph'),
    dentistry: scopeWritingPacket(DENT_TONGUE_ULCER_2WW, 'o5-l3-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_CAUDA_EQUINA_ED, 'o5-l3-pt'),
  },
  'o5-l4': {
    pharmacy: scopeWritingPacket(PHARM_BLISTER_PACK_DISCHARGE, 'o5-l4-ph'),
    dentistry: scopeWritingPacket(DENT_ANTICOAG_EXTRACTION_GP, 'o5-l4-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_POST_TKR_KINESIOPHOBIA, 'o5-l4-pt'),
  },
  'o5-l5': {
    pharmacy: scopeWritingPacket(PHARM_SLE_PREDNISOLONE_KNOWN_GP, 'o5-l5-ph'),
    dentistry: scopeWritingPacket(DENT_MRONJ_BISPHOSPHONATE_KNOWN_GP, 'o5-l5-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_COPD_PULM_REHAB_KNOWN_GP, 'o5-l5-pt'),
  },
  'o5-l6': {
    pharmacy: scopeWritingPacket(PHARM_PAED_ANTIBIOTIC_LAY, 'o5-l6-ph'),
    dentistry: scopeWritingPacket(DENT_POST_EXTRACTION_LAY, 'o5-l6-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_HOME_EXERCISE_LAY, 'o5-l6-pt'),
  },
  'o5-l7': {
    pharmacy: scopeWritingPacket(PHARM_CLARITHROMYCIN_SIMVASTATIN, 'o5-l7-ph'),
    dentistry: scopeWritingPacket(DENT_TOOTH26_ENDODONTIC, 'o5-l7-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_MCP_RA_SCREEN, 'o5-l7-pt'),
  },
  'o5-l8': {
    pharmacy: scopeWritingPacket(PHARM_WARFARIN_INR58_HOLD, 'o5-l8-ph'),
    dentistry: scopeWritingPacket(DENT_ANTICOAG_EXTRACTION_GP, 'o5-l8-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_STROKE_GAIT_HANDOVER, 'o5-l8-pt'),
  },
  'o5-l9': {
    pharmacy: scopeWritingPacket(PHARM_TRIPLE_WHAMMY_AKI, 'o5-l9-ph'),
    dentistry: scopeWritingPacket(DENT_TOOTH38_IMPACTED_OMFS, 'o5-l9-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_STROKE_GAIT_HANDOVER, 'o5-l9-pt'),
  },
  'o5-l10': {
    pharmacy: scopeWritingPacket(PHARM_BLISTER_PACK_DISCHARGE, 'o5-l10-ph'),
    dentistry: scopeWritingPacket(DENT_TONGUE_ULCER_2WW, 'o5-l10-dn'),
    physiotherapy: scopeWritingPacket(PHYSIO_STROKE_GAIT_HANDOVER, 'o5-l10-pt'),
  },
};

export const OET_ALLIED_O8_M5_WRITING: Record<
  OetAlliedProfession,
  OetProfessionWritingCasePacket
> = {
  pharmacy: scopeWritingPacket(PHARM_BLISTER_PACK_DISCHARGE, 'o8-m5-ph'),
  dentistry: scopeWritingPacket(DENT_ANTICOAG_EXTRACTION_GP, 'o8-m5-dn'),
  physiotherapy: scopeWritingPacket(PHYSIO_POST_TKR_KINESIOPHOBIA, 'o8-m5-pt'),
};

export const OET_ALLIED_O6_SPEAKING_BY_LESSON_ID: Record<
  string,
  Record<OetAlliedProfession, OetProfessionRolePlayCard>
> = {
  'o6-l1': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_SORE_THROAT_NG197, 'o6-l1-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_SDCEP_ANTICOAG, 'o6-l1-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_TKR_KINESIOPHOBIA, 'o6-l1-pt'),
  },
  'o6-l2': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_SORE_THROAT_NG197, 'o6-l2-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_TONGUE_PIERCING, 'o6-l2-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_LBP_CATASTROPHIZING, 'o6-l2-pt'),
  },
  'o6-l3': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_SABA_OVERUSE, 'o6-l3-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_PHOBIA_STOP_SIGNAL, 'o6-l3-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_LBP_CATASTROPHIZING, 'o6-l3-pt'),
  },
  'o6-l4': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_EPIPEN_SPACER, 'o6-l4-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_SDCEP_ANTICOAG, 'o6-l4-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_STROKE_SPOUSE, 'o6-l4-pt'),
  },
  'o6-l5': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_EPIPEN_SPACER, 'o6-l5-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_PHOBIA_STOP_SIGNAL, 'o6-l5-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_TKR_KINESIOPHOBIA, 'o6-l5-pt'),
  },
  'o6-l6': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_SABA_OVERUSE, 'o6-l6-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_TONGUE_PIERCING, 'o6-l6-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_LBP_CATASTROPHIZING, 'o6-l6-pt'),
  },
  'o6-l7': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_CD_WAIT_DEESCALATION, 'o6-l7-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_RCT_VS_EXTRACTION, 'o6-l7-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_STROKE_SPOUSE, 'o6-l7-pt'),
  },
  'o6-l8': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_CD_WAIT_DEESCALATION, 'o6-l8-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_PHOBIA_STOP_SIGNAL, 'o6-l8-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_STROKE_SPOUSE, 'o6-l8-pt'),
  },
  'o6-l9': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_METRONIDAZOLE_ALCOHOL, 'o6-l9-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_SDCEP_ANTICOAG, 'o6-l9-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_ANKLE_RETURN_SPORT, 'o6-l9-pt'),
  },
  'o6-l10': {
    pharmacy: scopeRolePlayCard(PHARM_OSCE_METRONIDAZOLE_ALCOHOL, 'o6-l10-ph'),
    dentistry: scopeRolePlayCard(DENT_OSCE_TONGUE_PIERCING, 'o6-l10-dn'),
    physiotherapy: scopeRolePlayCard(PHYSIO_OSCE_TKR_KINESIOPHOBIA, 'o6-l10-pt'),
  },
};

export const OET_ALLIED_O8_M6_SPEAKING: Record<
  OetAlliedProfession,
  [OetProfessionRolePlayCard, OetProfessionRolePlayCard]
> = {
  pharmacy: [
    scopeRolePlayCard(PHARM_OSCE_SORE_THROAT_NG197, 'o8-m6-ph-c1'),
    scopeRolePlayCard(PHARM_OSCE_CD_WAIT_DEESCALATION, 'o8-m6-ph-c2'),
  ],
  dentistry: [
    scopeRolePlayCard(DENT_OSCE_SDCEP_ANTICOAG, 'o8-m6-dn-c1'),
    scopeRolePlayCard(DENT_OSCE_PHOBIA_STOP_SIGNAL, 'o8-m6-dn-c2'),
  ],
  physiotherapy: [
    scopeRolePlayCard(PHYSIO_OSCE_TKR_KINESIOPHOBIA, 'o8-m6-pt-c1'),
    scopeRolePlayCard(PHYSIO_OSCE_STROKE_SPOUSE, 'o8-m6-pt-c2'),
  ],
};
