import type {
  OetAuthoredLessonContent,
  OetAuthoredLessonEntry,
  OetLessonCatalogItem,
} from '../../types/oet.ts';

/**
 * Wave OET-3 Authored Clinical Writing Corpus:
 * Complete 5-Stage Clinical Apprenticeship content for all 10 profession-switched
 * Writing lessons (o5-l1..o5-l10) with complete Medicine AND Nursing case-note
 * tracks (20 clinical case packets total, each with 10-12 triaged case notes
 * and a verified Grade A benchmark clinical letter).
 */

const O5_CONTENT_BY_ID: Record<string, OetAuthoredLessonContent> = {
  /* ==========================================================================
   * O5-L1 — Paragraph-1 Clinical Purpose Architecture (Scoring 3/3)
   * ======================================================================== */
  'o5-l1': {
    wardBriefing: {
      clinicalContextLabel: 'Paragraph-1 Purpose Front-Loading (Non-Compensatory Gate)',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '38 min (5m Triage + 40m Exam-Format Letter Practice)',
      targetCriteria: ['Purpose (3/3 Gate)', 'Organisation & Layout', 'Urgency Framing'],
      cPlusPlateauTrap:
        'Opening Paragraph 1 with patient biography ("Mr. Mahmood is a 58-year-old married accountant...") and delaying the referral request until Paragraph 4—capping Purpose at 1/3 and locking the entire score at 340 (C+).',
      gradeBPlusClinicalShift:
        'State the exact clinical action, urgency, patient name, and primary clinical problem in Sentence 1 of Paragraph 1 before summarizing history.',
      briefingAudioScript:
        'Welcome to Module O5, Lesson 1. In OET Writing, Purpose is scored out of three and acts as a strict non-compensatory gate. Even if your grammar and vocabulary are flawless, burying why you are writing until the final paragraph locks your paper at 340, Grade C plus. Put the exact recipient action and diagnosis in Sentence One.',
      strategyMicroCheck: {
        question:
          'You are referring Mr. Tariq Mahmood urgently to Cardiology for suspected unstable angina. Which Sentence 1 secures Purpose 3/3?',
        trapOption:
          'Mr. Tariq Mahmood is a 58-year-old accountant who has smoked twenty cigarettes daily since 1995 and attended my clinic today.',
        shiftOption:
          'I am writing to refer Mr. Tariq Mahmood for urgent cardiology assessment and management of suspected unstable angina.',
        explanation:
          'A busy hospital registrar scans Sentence 1 for urgency, action, and diagnosis. Biography belongs later only if clinically relevant.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l2',
          prerequisiteSkillLabel: 'Front-Loaded Formal Purpose',
        },
      ],
      urduBriefingGloss:
        'او ای ٹی رائٹنگ میں Purpose تین میں سے ناپا جاتا ہے۔ اگر پہلے پیراگراف کے پہلے جملے میں خط کا مقصد اور فوری طبی ضرورت واضح نہ ہو تو مضبوط گرامر کے باوجود اسکور 340 (C+) پر رک جاتا ہے۔',
    },
    pragmaticShift: {
      title: 'Chronological Biography Opening vs. Action-First Clinical Purpose',
      clinicalRationale:
        'South Asian medical notes often open with age, marital status, and chronological history. International hospital correspondence expects the requested clinical action in the opening line.',
      opdTrapSpecimen: {
        label: 'Buried Purpose Opening (Purpose 1/3 -> 340 C+ Ceiling)',
        quote:
          'Mr. Tariq Mahmood is a 58-year-old gentleman who lives with his wife and three children. He was diagnosed with hypertension in 2018 and today he came to see me with chest pain.',
        whyItLosesMarks:
          'Forces the cardiologist to read three paragraphs to discover whether the letter is a routine update, a discharge summary, or an urgent referral.',
      },
      patientCenteredModel: {
        label: 'Front-Loaded Clinical Purpose (Purpose 3/3 -> Grade B/A)',
        quote:
          'I am writing to refer Mr. Tariq Mahmood, a 58-year-old man, for urgent cardiology evaluation and management of crescendo chest pain suggestive of unstable angina.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Immediately establishes recipient action (urgent cardiology evaluation), patient identity, and active clinical syndrome in 24 crisp words.',
      },
      urduContrastiveNote:
        'پہلے جملے میں مریض کی خاندانی تفصیل نہ لکھیں؛ فوراً بتائیں کہ آپ ریفرل، ارجنٹ ٹرانسفر، یا ڈسچارج ہینڈ اوور کیوں لکھ رہے ہیں۔',
      keyTakeawayRule:
        'Sentence 1 formula: [Action verb] + [Patient name] + [Urgency] + [Primary clinical problem].',
      verificationCheck: {
        question:
          'Which opening line best fits a Nursing referral to a Tissue Viability Specialist for a non-healing diabetic foot ulcer?',
        options: [
          'Mrs. Farida Begum is a 64-year-old retired teacher who enjoys gardening and has diabetes.',
          'I am writing to refer Mrs. Farida Begum for specialist tissue viability assessment and advanced wound management of a deteriorating neuropathic diabetic foot ulcer.',
          'Today I changed the dressing on Mrs. Farida Begum and wanted to tell you her story.',
        ],
        correctAnswer:
          'I am writing to refer Mrs. Farida Begum for specialist tissue viability assessment and advanced wound management of a deteriorating neuropathic diabetic foot ulcer.',
        explanation:
          'It states the specialist service requested, urgency/problem (deteriorating diabetic foot ulcer), and patient identity upfront.',
      },
    },
    triageSprint: {
      title: 'Paragraph-1 Purpose Diagnostic Sprint',
      instruction:
        'Classify each opening sentence by whether it earns Purpose 3/3 or triggers the 340 (C+) Purpose ceiling.',
      categories: ['Purpose 3/3 Opening', 'Buried / Vague Purpose (<= 340 Risk)'],
      items: [
        {
          id: 'o5-l1-t1',
          clinicalSnippet:
            'I am writing to refer Mr. Mahmood urgently for cardiology assessment of worsening exertional and rest chest pain suggestive of unstable angina.',
          contextTag: 'Medicine Referral',
          correctCategory: 'Purpose 3/3 Opening',
          criterionCode: 'Purpose 3/3',
          explanation:
            'Names action (urgent referral), specialty (cardiology), and primary suspected diagnosis immediately.',
        },
        {
          id: 'o5-l1-t2',
          clinicalSnippet:
            'Mrs. Begum has had type 2 diabetes for fourteen years and previously underwent cataract surgery in 2021.',
          contextTag: 'Nursing Referral',
          correctCategory: 'Buried / Vague Purpose (<= 340 Risk)',
          criterionCode: 'EG-OET-03',
          explanation:
            'Opens with historical background and irrelevant ocular surgery without explaining why the tissue viability nurse is receiving the letter.',
        },
        {
          id: 'o5-l1-t3',
          clinicalSnippet:
            'Thank you for accepting Mrs. Begum for specialist tissue viability review of a non-healing plantar diabetic ulcer complicated by mild surrounding cellulitis.',
          contextTag: 'Nursing Referral',
          correctCategory: 'Purpose 3/3 Opening',
          criterionCode: 'Purpose 3/3',
          explanation:
            'Front-loads the specialist review request and active wound complication cleanly in Sentence 1.',
        },
        {
          id: 'o5-l1-t4',
          clinicalSnippet:
            'I am writing regarding Mr. Mahmood, who visited our clinic three times this month and requires your kind attention.',
          contextTag: 'Vague Opening',
          correctCategory: 'Buried / Vague Purpose (<= 340 Risk)',
          criterionCode: 'EG-OET-03',
          explanation:
            '"Requires your kind attention" omits both the clinical problem and the specific diagnostic or therapeutic action needed.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Paragraph-1 Purpose Studio — Urgent Cardiology vs. Tissue Viability Referral',
      instructions:
        'Complete the 5-minute Keep/Synthesize/Omit case-note triage first, then draft a crisp 180–200 body-word referral letter with an unmistakable Paragraph-1 purpose.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Suspected Unstable Angina — Urgent Cardiology Referral',
          patientHeaderLine: 'Mr. Tariq Mahmood, DOB: 14/05/1968 (58 years)',
          recipientNameAndTitle: 'Dr. Claire Henderson, Consultant Cardiologist',
          recipientAddressLines: [
            'Rapid Access Chest Pain Clinic',
            'St. Jude Teaching Hospital',
            '140 Victoria Road',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write a referral letter to Dr. Claire Henderson, Consultant Cardiologist at the Rapid Access Chest Pain Clinic, requesting urgent cardiology evaluation and management of Mr. Tariq Mahmood for suspected unstable angina.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'urgent',
            'cardiology',
            'unstable angina',
            'chest pain',
          ],
          caseNotes: [
            {
              id: 'o5-l1-m-n1',
              sectionHeading: 'Presenting Complaint',
              rawNoteText:
                '3-week history of central crushing chest pain radiating to left jaw; initially on brisk walking, now occurring twice at rest over past 48 hours (10-15 min each).',
              expectedDecision: 'keep',
              clinicalKeywords: ['crushing chest pain', 'left jaw', 'at rest'],
              triageRationale:
                'Crescendo chest pain progressing to rest angina defines suspected unstable angina and drives urgent triage.',
            },
            {
              id: 'o5-l1-m-n2',
              sectionHeading: 'Presenting Complaint',
              rawNoteText:
                'Relieved partially by sublingual glyceryl trinitrate (GTN) spray; associated mild diaphoresis and exertional shortness of breath.',
              expectedDecision: 'keep',
              clinicalKeywords: ['glyceryl trinitrate', 'gtn', 'diaphoresis', 'shortness of breath'],
              triageRationale:
                'Partial GTN response with autonomic symptoms reinforces acute coronary ischaemia.',
            },
            {
              id: 'o5-l1-m-n3',
              sectionHeading: 'Today Examination & ECG',
              rawNoteText:
                'BP 154/92 mmHg, HR 88 bpm regular, SpO2 97% on room air; 12-lead ECG shows dynamic 1 mm ST-segment depression in leads V4 to V6.',
              expectedDecision: 'keep',
              clinicalKeywords: ['154/92', 'st-segment depression', 'v4'],
              triageRationale:
                'Objective lateral ischaemic ECG changes and elevated blood pressure are essential for immediate specialist risk stratification.',
            },
            {
              id: 'o5-l1-m-n4',
              sectionHeading: 'Immediate Treatment Given',
              rawNoteText:
                'Administered loading dose aspirin 300 mg orally today; advised strict avoidance of exertion and to call emergency services if pain recurs > 5 minutes.',
              expectedDecision: 'keep',
              clinicalKeywords: ['aspirin 300 mg', 'emergency'],
              triageRationale:
                'The cardiologist must know antiplatelet loading has already been given and safety-netting provided.',
            },
            {
              id: 'o5-l1-m-n5',
              sectionHeading: 'Medical History & Risk Factors',
              rawNoteText:
                'Hypertension (2018) and type 2 diabetes mellitus (2020); 25 pack-year smoking history (currently 15 cigarettes daily); father died of myocardial infarction aged 61.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['hypertension', 'diabetes', 'smoking', 'family history'],
              triageRationale:
                'Synthesize major cardiovascular risk factors concisely into one compact clause.',
            },
            {
              id: 'o5-l1-m-n6',
              sectionHeading: 'Current Medications & Allergies',
              rawNoteText:
                'Ramipril 5 mg once daily, metformin 1000 mg twice daily, atorvastatin 40 mg nightly; no known drug allergies.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['ramipril', 'metformin', 'atorvastatin'],
              triageRationale:
                'Current cardioprotective regimen and allergy status are essential baseline information.',
            },
            {
              id: 'o5-l1-m-n7',
              sectionHeading: 'Recent Labs (Last Week)',
              rawNoteText:
                'HbA1c 66 mmol/mol (8.2%), LDL cholesterol 3.4 mmol/L, eGFR 78 mL/min.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['hba1c', 'ldl', '3.4'],
              triageRationale:
                'Suboptimal glycaemic and lipid control help guide secondary prevention planning.',
            },
            {
              id: 'o5-l1-m-n8',
              sectionHeading: 'Requested Next Steps',
              rawNoteText:
                'Needs urgent serial high-sensitivity troponin testing, risk stratification, and consideration for coronary angiography.',
              expectedDecision: 'keep',
              clinicalKeywords: ['troponin', 'angiography'],
              triageRationale:
                'Clearly defines the diagnostic workup expected from the Rapid Access clinic.',
            },
            {
              id: 'o5-l1-m-n9',
              sectionHeading: 'Past Surgical History',
              rawNoteText:
                'Uncomplicated childhood tonsillectomy aged 9 and right inguinal hernia repair in 2006.',
              expectedDecision: 'omit',
              clinicalKeywords: ['tonsillectomy', 'inguinal hernia'],
              triageRationale:
                'Remote benign surgeries have zero bearing on urgent unstable angina assessment.',
            },
            {
              id: 'o5-l1-m-n10',
              sectionHeading: 'Social Background',
              rawNoteText:
                'Senior chartered accountant; married 31 years; eldest son recently relocated to Dubai for work.',
              expectedDecision: 'omit',
              clinicalKeywords: ['chartered accountant', 'dubai', 'married 31 years'],
              triageRationale:
                'Personal family relocation details clutter an urgent cardiology referral.',
            },
            {
              id: 'o5-l1-m-n11',
              sectionHeading: 'Routine Screening',
              rawNoteText:
                'Up to date with seasonal influenza vaccination; dental check-up normal last month.',
              expectedDecision: 'omit',
              clinicalKeywords: ['influenza vaccination', 'dental check-up'],
              triageRationale:
                'Routine preventive checks are irrelevant to acute chest pain triage.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'c/o', expansion: 'complaining of' },
            { shorthand: 'SOBOE', expansion: 'shortness of breath on exertion' },
            { shorthand: '3/52', expansion: '3 weeks' },
            { shorthand: 'GTN', expansion: 'glyceryl trinitrate' },
            { shorthand: '?UA', expansion: 'suspected unstable angina' },
            { shorthand: 'NKDA', expansion: 'no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '3/52 ago', parameterLabel: 'Symptom Pattern', valueText: 'Exertional central CP on brisk walking; settled < 5 min rest', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'HbA1c / LDL', valueText: 'HbA1c 66 mmol/mol (8.2%); LDL 3.4 mmol/L', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'eGFR & FBC', valueText: 'eGFR 78 mL/min; Hb 14.2 g/dL (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: '48h ago', parameterLabel: 'Rest Pain Episode #1', valueText: '12 min central crushing CP at rest; partial GTN spray relief', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:40', parameterLabel: 'BP / HR / SpO2', valueText: 'BP 154/92 mmHg; HR 88 bpm reg; SpO2 97% RA', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:45', parameterLabel: '12-Lead ECG', valueText: 'Dynamic 1 mm ST-segment depression in V4–V6', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:50', parameterLabel: 'Immediate Rx', valueText: 'Aspirin 300 mg PO stat given; strict exertion avoidance advised', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:55', parameterLabel: 'Routine Temp / Urinalysis', valueText: 'Temp 36.7°C; urine dip negative', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. Claire Henderson
Consultant Cardiologist
Rapid Access Chest Pain Clinic
St. Jude Teaching Hospital
140 Victoria Road

14 May 2026

Dear Dr. Henderson,

Re: Mr. Tariq Mahmood, DOB: 14/05/1968

I am writing to refer Mr. Tariq Mahmood for urgent cardiology assessment and management of crescendo chest pain suggestive of unstable angina.

Over the past three weeks, Mr. Mahmood has developed central crushing chest pain radiating to the left jaw. Initially triggered by brisk walking, the episodes progressed to two resting attacks lasting 10 to 15 minutes over the past 48 hours, accompanied by mild diaphoresis and exertional shortness of breath. Symptoms respond only partially to sublingual glyceryl trinitrate spray.

On examination today, his blood pressure was 154/92 mmHg and heart rate 88 bpm, with 1 mm ST-segment depression across leads V4 to V6 on 12-lead ECG. He received a loading dose of aspirin 300 mg orally and strict emergency safety-netting advice.

Relevant cardiovascular risk factors include hypertension, type 2 diabetes mellitus (HbA1c 66 mmol/mol), elevated LDL cholesterol (3.4 mmol/L), a 25 pack-year smoking history, and a positive family history of premature myocardial infarction. His current medications are ramipril 5 mg once daily, metformin 1000 mg twice daily, and atorvastatin 40 mg nightly, with no known drug allergies.

I would greatly appreciate your urgent review for serial troponin testing and consideration of coronary angiography.

Yours sincerely,

Dr. Bilal Qureshi
General Practitioner`,
          modelBodyWordCount: 194,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Deteriorating Diabetic Foot Ulcer — Tissue Viability Referral',
          patientHeaderLine: 'Mrs. Farida Begum, DOB: 22/09/1961 (64 years)',
          recipientNameAndTitle: 'Ms. Hannah Patel, Tissue Viability Nurse Specialist',
          recipientAddressLines: [
            'Community Podiatry & Wound Care Hub',
            'Eastgate Health Centre',
            '18 Station Lane',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write a referral letter to Ms. Hannah Patel, Tissue Viability Nurse Specialist, requesting urgent specialist wound assessment and offloading review for Mrs. Farida Begum’s deteriorating diabetic foot ulcer.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'tissue viability',
            'diabetic foot ulcer',
            'wound',
          ],
          caseNotes: [
            {
              id: 'o5-l1-n-n1',
              sectionHeading: 'Wound Assessment Today',
              rawNoteText:
                'Right plantar metatarsal head ulcer increased from 1.5 cm to 2.8 cm over 2 weeks; depth 4 mm with yellow slough covering 40% of wound bed and moderate serous exudate.',
              expectedDecision: 'keep',
              clinicalKeywords: ['plantar', '2.8 cm', 'slough', 'exudate'],
              triageRationale:
                'Objective enlargement, depth, slough, and exudate demonstrate deterioration requiring specialist input.',
            },
            {
              id: 'o5-l1-n-n2',
              sectionHeading: 'Infection & Vascular Check',
              rawNoteText:
                'Surrounding 1.5 cm warm erythema without systemic fever (temp 37.1°C); monofilament sensation absent bilaterally; dorsalis pedis pulse palpable (biphasic Doppler).',
              expectedDecision: 'keep',
              clinicalKeywords: ['erythema', 'monofilament', 'dorsalis pedis', 'doppler'],
              triageRationale:
                'Neuropathy confirmation, palpable arterial supply, and localized cellulitis directly shape debridement safety.',
            },
            {
              id: 'o5-l1-n-n3',
              sectionHeading: 'Current Wound Care & Antibiotics',
              rawNoteText:
                'Swab sent today; GP commenced oral flucloxacillin 500 mg four times daily for 7 days; dressed with non-adherent antimicrobial silver dressing changed every 48 hours.',
              expectedDecision: 'keep',
              clinicalKeywords: ['flucloxacillin 500 mg', 'silver dressing', 'swab'],
              triageRationale:
                'Tissue viability needs exact current antimicrobial cover and dressing regimen before modifying therapy.',
            },
            {
              id: 'o5-l1-n-n4',
              sectionHeading: 'Medical History & Glycaemic Control',
              rawNoteText:
                '14-year history of type 2 diabetes mellitus (latest HbA1c 74 mmol/mol); takes insulin glargine 24 units nightly and metformin 850 mg twice daily; penicillin tolerant, allergic to adhesive tape.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['hba1c', '74 mmol/mol', 'insulin glargine', 'adhesive tape'],
              triageRationale:
                'Poor glycaemic control impairs healing and adhesive allergy prevents skin tears during dressing selection.',
            },
            {
              id: 'o5-l1-n-n5',
              sectionHeading: 'Footwear & Offloading Issue',
              rawNoteText:
                'Continues walking indoors in tight slip-on slippers while caring for two grandchildren; no pressure-relieving offloading boot currently issued.',
              expectedDecision: 'keep',
              clinicalKeywords: ['offloading', 'slippers', 'pressure'],
              triageRationale:
                'Unrelieved plantar pressure is a major barrier to ulcer closure and requires specialist offloading.',
            },
            {
              id: 'o5-l1-n-n6',
              sectionHeading: 'Mobility & Home Support',
              rawNoteText:
                'Lives with supportive daughter who can assist with daily foot inspection and transport to clinic appointments.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['daughter', 'inspection', 'appointments'],
              triageRationale:
                'Identifies reliable family caregiver for home monitoring and appointment adherence.',
            },
            {
              id: 'o5-l1-n-n7',
              sectionHeading: 'Requested Specialist Action',
              rawNoteText:
                'Requesting sharp debridement assessment, optimal dressing plan, and urgent offloading footwear fitting.',
              expectedDecision: 'keep',
              clinicalKeywords: ['debridement', 'offloading'],
              triageRationale:
                'Explicitly specifies the specialist interventions needed.',
            },
            {
              id: 'o5-l1-n-n8',
              sectionHeading: 'Past Ophthalmic History',
              rawNoteText:
                'Right cataract lens extraction in 2021 with uncomplicated recovery; wears reading glasses.',
              expectedDecision: 'omit',
              clinicalKeywords: ['cataract', 'reading glasses'],
              triageRationale:
                'Uncomplicated past cataract surgery does not affect plantar wound management.',
            },
            {
              id: 'o5-l1-n-n9',
              sectionHeading: 'Social Interests',
              rawNoteText:
                'Retired primary school teacher; enjoys knitting woollen scarves and watching television dramas.',
              expectedDecision: 'omit',
              clinicalKeywords: ['knitting', 'woollen scarves', 'television dramas'],
              triageRationale:
                'Personal hobbies are irrelevant to specialist tissue viability triage.',
            },
            {
              id: 'o5-l1-n-n10',
              sectionHeading: 'Unrelated Preventive Check',
              rawNoteText:
                'Completed routine bowel screening kit last year with negative result.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bowel screening', 'negative result'],
              triageRationale:
                'Routine negative cancer screening has no clinical relevance to foot ulcer care.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'DFU', expansion: 'diabetic foot ulcer' },
            { shorthand: '2/52', expansion: '2 weeks' },
            { shorthand: 'QDS', expansion: 'four times daily (write in full in letters)' },
            { shorthand: 'q48h', expansion: 'every 48 hours' },
            { shorthand: 'BD', expansion: 'twice daily (write in full in letters)' },
            { shorthand: 'DP pulse', expansion: 'dorsalis pedis pulse' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '2/52 ago', parameterLabel: 'Plantar Ulcer Size', valueText: '1.5 cm x 1.2 cm; shallow 2 mm; minimal exudate', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'Plantar Ulcer Size', valueText: '2.1 cm; early yellow slough 20%; tight slippers still worn', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'HbA1c (GP Lab)', valueText: '74 mmol/mol (suboptimal glycaemic control)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today 10:15', parameterLabel: 'Plantar Ulcer Size', valueText: '2.8 cm, depth 4 mm, 40% yellow slough, mod serous exudate', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:15', parameterLabel: 'Infection & Temp', valueText: '1.5 cm warm erythema; afebrile 37.1°C; swab sent', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:20', parameterLabel: 'Neurovascular Check', valueText: 'Absent bilat monofilament; palpable biphasic DP pulse', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:25', parameterLabel: 'Rx & Dressing', valueText: 'PO flucloxacillin 500 mg QDS x7/7; silver non-adherent q48h', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:25', parameterLabel: 'Routine BP / SpO2', valueText: 'BP 128/78 mmHg; SpO2 98% RA (normal)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Ms. Hannah Patel
Tissue Viability Nurse Specialist
Community Podiatry & Wound Care Hub
Eastgate Health Centre
18 Station Lane

14 May 2026

Dear Ms. Patel,

Re: Mrs. Farida Begum, DOB: 22/09/1961

I am writing to refer Mrs. Farida Begum for urgent specialist tissue viability assessment and offloading review of a deteriorating right diabetic foot ulcer.

Over the past two weeks, her right plantar metatarsal ulcer has enlarged from 1.5 cm to 2.8 cm in diameter and 4 mm in depth, with 40% yellow slough and moderate serous exudate. Localized warm erythema extends 1.5 cm around the margin without systemic fever. Bilateral monofilament sensation is absent, although her dorsalis pedis pulse remains palpable with biphasic Doppler flow.

Following wound swab collection today, her GP initiated oral flucloxacillin 500 mg four times daily for seven days. We currently apply a non-adherent antimicrobial silver dressing every 48 hours, noting a documented allergy to standard adhesive tape.

Mrs. Begum has long-standing type 2 diabetes mellitus with suboptimal glycaemic control (HbA1c 74 mmol/mol), managed with insulin glargine 24 units nightly and metformin 850 mg twice daily. She continues walking in tight slippers without pressure offloading, though her supportive daughter can assist with daily foot inspection and clinic appointments.

I would appreciate your urgent review for debridement, tailored dressings, and offloading footwear.

Yours sincerely,

Nurse Ayesha Siddiqui
Practice Nurse`,
          modelBodyWordCount: 185,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Purpose Architecture Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l1-r1',
          question:
            'What happens to an OET Writing score if Purpose is graded 1/3 because the referral reason is buried in Paragraph 4?',
          options: [
            'The score caps at 340 (Grade C+) regardless of high grammar scores',
            'High Language (7/7) automatically pulls the score above 380',
            'Only Organisation loses 1 mark while overall Grade B remains intact',
            'There is no penalty as long as the letter is 190 words',
          ],
          correctAnswer:
            'The score caps at 340 (Grade C+) regardless of high grammar scores',
          errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          explanation:
            'OET Writing enforces a strict non-compensatory Purpose gate: Purpose < 2 caps the paper at 340 (C+).',
        },
        {
          id: 'o5-l1-r2',
          question:
            'Which words count toward the official OET 180–200 word target?',
          options: [
            'Only the body paragraphs between the salutation/Re: header and the sign-off',
            'Every word on the page including address, date, Dear line, and signature',
            'Only Paragraphs 2 and 3, excluding Paragraph 1',
            'All copied headings from the case notes plus the body',
          ],
          correctAnswer:
            'Only the body paragraphs between the salutation/Re: header and the sign-off',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Official OET Writing assessors count strictly the letter body paragraphs, excluding recipient address, date, Dear line, Re: line, and sign-off.',
        },
        {
          id: 'o5-l1-r3',
          question:
            'Which four elements belong in Sentence 1 of an urgent specialist referral?',
          options: [
            'Action verb, patient name, urgency level, and primary clinical problem',
            'Occupation, marital status, childhood surgeries, and smoking history',
            'Normal blood results, hobbies, postcode, and vaccination record',
            'Complete chronological visit dates from the previous six months',
          ],
          correctAnswer:
            'Action verb, patient name, urgency level, and primary clinical problem',
          errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          explanation:
            'Front-loading action, identity, urgency, and core clinical problem lets the recipient triage the letter in five seconds.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L2 — New Specialist Referral & Subtraction-First Triage
   * ======================================================================== */
  'o5-l2': {
    wardBriefing: {
      clinicalContextLabel: 'Subtraction-First Triage for New Specialist Referrals',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '40 min (5m Subtraction Triage + 40m Drafting)',
      targetCriteria: ['Content (0–7)', 'Conciseness & Clarity (0–7)', 'Recipient Relevance'],
      cPlusPlateauTrap:
        'Treating case notes like a checklist where every single bullet must be squeezed into the letter—inflating length past 250 words and dragging Conciseness & Clarity down to 4/7.',
      gradeBPlusClinicalShift:
        'Apply Subtraction-First Triage during the 5-minute reading phase: cross out every normal test, remote resolved illness, and social detail that does not change the specialist’s next action.',
      briefingAudioScript:
        'Welcome to Lesson 2. In a new specialist referral, the OET examiner gives you far more raw case notes than fit inside 180 to 200 words. They are deliberately testing your clinical judgement: what can you safely cut? Use the Keep, Synthesize, and Omit filter before writing a single sentence.',
      strategyMicroCheck: {
        question:
          'You are referring a 67-year-old man to Gastroenterology for iron-deficiency anaemia and unintentional 7 kg weight loss. Which note should you OMIT?',
        trapOption:
          'Haemoglobin 9.4 g/dL, ferritin 11 micrograms/L, and positive faecal immunochemical test (FIT).',
        shiftOption:
          'Underwent right knee arthroscopy in 2012 and plays weekly bridge at his community club.',
        explanation:
          'A gastroenterologist evaluating suspected colorectal malignancy needs red-flag anaemia/FIT results, not a 14-year-old knee arthroscopy or card-game hobbies.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u7',
          coreLessonId: 'u7-l4',
          prerequisiteSkillLabel: 'Objective Summarizing',
        },
      ],
      urduBriefingGloss:
        'نئے اسپیشلسٹ کو خط لکھتے وقت تمام کیس نوٹس شامل کرنا غلطی ہے۔ پہلے 5 منٹ میں صرف وہ نکات رکھیں جو اسپیشلسٹ کے تشخیصی یا علاجی فیصلے پر اثر انداز ہوں، باقی غیر ضروری تفصیلات حذف کر دیں۔',
    },
    pragmaticShift: {
      title: 'Exhaustive Note Copying vs. Clinical Subtraction Filtering',
      clinicalRationale:
        'Clinicians worry that leaving out a case note might cost Content marks. In reality, dumping irrelevant distractors actively penalizes Conciseness & Clarity and buries red-flag pathology.',
      opdTrapSpecimen: {
        label: 'Distractor-Heavy Referral (Conciseness <= 4/7)',
        quote:
          'Mr. Rehman is a retired bank manager who lives with his wife, had a normal eye test in January, had a knee scope in 2012, and also has haemoglobin 9.4 g/dL with 7 kg weight loss.',
        whyItLosesMarks:
          'Buries urgent cancer-pathway red flags under three completely irrelevant social and ophthalmic facts.',
      },
      patientCenteredModel: {
        label: 'High-Signal Subtraction Referral (Conciseness 7/7)',
        quote:
          'I am writing to refer Mr. Kamran Rehman urgently for gastroenterology evaluation and endoscopic investigation of iron-deficiency anaemia and unintentional 7 kg weight loss.',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Spotlights the exact two-week-wait red flags immediately and omits zero-impact distractors.',
      },
      urduContrastiveNote:
        'اسپیشلسٹ کا وقت قیمتی ہوتا ہے؛ صرف اہم خطرے کی علامات اور متعلقہ ٹیسٹ شامل کریں تاکہ خط جامع اور واضح رہے۔',
      keyTakeawayRule:
        'Ask one filter question for every bullet: "Does this change what the recipient tests, prescribes, or arranges?" If no, OMIT it.',
      verificationCheck: {
        question:
          'When referring a post-stroke patient to a Speech and Language Therapist for dysphagia, which fact is MOST essential to keep?',
        options: [
          'Coughs and develops a wet voice immediately after sipping thin fluids; 3 kg weight loss since discharge',
          'Enjoys listening to classical ghazals in the afternoon',
          'Had an uncomplicated appendicectomy at age 22',
        ],
        correctAnswer:
          'Coughs and develops a wet voice immediately after sipping thin fluids; 3 kg weight loss since discharge',
        explanation:
          'Wet voice and coughing on thin fluids signal aspiration risk, directly driving swallow assessment and fluid-thickening intervention.',
      },
    },
    triageSprint: {
      title: 'Keep vs. Synthesize vs. Omit Rapid Triage',
      instruction:
        'Tag each clinical note for a new Gastroenterology or Speech Pathology specialist referral.',
      categories: ['Keep (Core Action)', 'Synthesize (Brief Context)', 'Omit (Distractor)'],
      items: [
        {
          id: 'o5-l2-t1',
          clinicalSnippet:
            'Haemoglobin dropped from 13.8 to 9.4 g/dL over 4 months; ferritin 11 micrograms/L; positive FIT result.',
          contextTag: 'GI Red Flag',
          correctCategory: 'Keep (Core Action)',
          criterionCode: 'Content',
          explanation:
            'Core diagnostic evidence justifying urgent bidirectional endoscopy.',
        },
        {
          id: 'o5-l2-t2',
          clinicalSnippet:
            'Takes apixaban 5 mg twice daily for paroxysmal atrial fibrillation (peri-endoscopy bridging needed).',
          contextTag: 'Anticoagulation',
          correctCategory: 'Keep (Core Action)',
          criterionCode: 'Patient Safety',
          explanation:
            'Oral anticoagulation critically affects bleeding risk and biopsy timing during colonoscopy.',
        },
        {
          id: 'o5-l2-t3',
          clinicalSnippet:
            'Well-controlled hypothyroidism on levothyroxine 75 micrograms daily; lives independently with supportive spouse.',
          contextTag: 'Background',
          correctCategory: 'Synthesize (Brief Context)',
          criterionCode: 'Conciseness',
          explanation:
            'Summarize succinctly in one background clause without inflating word count.',
        },
        {
          id: 'o5-l2-t4',
          clinicalSnippet:
            'Had benign right knee arthroscopy in 2012 and recently attended his granddaughter’s graduation.',
          contextTag: 'Irrelevant Note',
          correctCategory: 'Omit (Distractor)',
          criterionCode: 'EG-OET-02',
          explanation:
            'Zero clinical bearing on gastroenterology workup—strictly omit.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Subtraction-First Specialist Referral — GI Anaemia vs. Post-Stroke Dysphagia',
      instructions:
        'Tag every bullet Keep, Synthesize, or Omit during the 5-minute reading phase, then draft a tight 180–200 body-word specialist referral.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Iron-Deficiency Anaemia & Weight Loss — Gastroenterology Referral',
          patientHeaderLine: 'Mr. Kamran Rehman, DOB: 03/08/1958 (67 years)',
          recipientNameAndTitle: 'Dr. David O’Connor, Consultant Gastroenterologist',
          recipientAddressLines: [
            'Department of Gastroenterology',
            'City General Hospital',
            '88 Parkside Avenue',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write an urgent referral letter to Dr. David O’Connor, Consultant Gastroenterologist, requesting specialist evaluation and endoscopic investigation for Mr. Kamran Rehman’s iron-deficiency anaemia and unintentional weight loss.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'gastroenterology',
            'iron-deficiency anaemia',
            'weight loss',
            'endoscop',
          ],
          caseNotes: [
            {
              id: 'o5-l2-m-n1',
              sectionHeading: 'Presenting Symptoms',
              rawNoteText:
                '3-month history of progressive fatigue, altered bowel habit (looser stools 3-4 times daily), and unintentional 7 kg weight loss despite normal appetite.',
              expectedDecision: 'keep',
              clinicalKeywords: ['altered bowel habit', '7 kg weight loss', 'fatigue'],
              triageRationale:
                'Classic lower GI malignancy red flags requiring urgent specialist investigation.',
            },
            {
              id: 'o5-l2-m-n2',
              sectionHeading: 'Laboratory Investigations',
              rawNoteText:
                'FBC shows microcytic anaemia: Hb 9.4 g/dL (down from 13.8 g/dL last year), MCV 73 fL, serum ferritin 11 micrograms/L; faecal immunochemical test (FIT) strongly positive.',
              expectedDecision: 'keep',
              clinicalKeywords: ['9.4 g/dL', 'ferritin 11', 'positive', 'fit'],
              triageRationale:
                'Confirmed iron-deficiency anaemia plus strongly positive FIT mandates urgent endoscopy.',
            },
            {
              id: 'o5-l2-m-n3',
              sectionHeading: 'Examination Findings',
              rawNoteText:
                'Conjunctival pallor; abdomen soft with vague right iliac fossa fullness; digital rectal examination normal with no visible haemorrhoids.',
              expectedDecision: 'keep',
              clinicalKeywords: ['pallor', 'right iliac fossa', 'rectal examination'],
              triageRationale:
                'Right iliac fossa fullness strongly supports prompt right-sided colonic visualization.',
            },
            {
              id: 'o5-l2-m-n4',
              sectionHeading: 'Critical Medication Alert',
              rawNoteText:
                'Takes apixaban 5 mg twice daily for paroxysmal atrial fibrillation (CHA2DS2-VASc 3); also takes bisoprolol 2.5 mg once daily; no NSAID use.',
              expectedDecision: 'keep',
              clinicalKeywords: ['apixaban 5 mg', 'atrial fibrillation', 'bisoprolol'],
              triageRationale:
                'Direct oral anticoagulant requires formal peri-endoscopic interruption guidance.',
            },
            {
              id: 'o5-l2-m-n5',
              sectionHeading: 'Interim Management',
              rawNoteText:
                'Commenced oral ferrous fumarate 210 mg once daily today; advised to pause iron 7 days prior to colonoscopy once scheduled.',
              expectedDecision: 'keep',
              clinicalKeywords: ['ferrous fumarate', 'colonoscopy'],
              triageRationale:
                'Oral iron darkens colonic mucosa and affects bowel preparation timing.',
            },
            {
              id: 'o5-l2-m-n6',
              sectionHeading: 'Family & Medical Background',
              rawNoteText:
                'Older brother diagnosed with colon cancer at age 64; coeliac serology negative; renal function normal (eGFR 82 mL/min); no drug allergies.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['colon cancer', 'coeliac', 'egfr 82'],
              triageRationale:
                'First-degree colorectal cancer history elevates risk; normal eGFR confirms safe bowel-prep tolerance.',
            },
            {
              id: 'o5-l2-m-n7',
              sectionHeading: 'Requested Action',
              rawNoteText:
                'Urgent colonoscopy and upper GI endoscopy plus peri-procedural apixaban advice.',
              expectedDecision: 'keep',
              clinicalKeywords: ['colonoscopy', 'endoscopy', 'apixaban'],
              triageRationale:
                'Defines exact specialist procedures and anticoagulation coordination requested.',
            },
            {
              id: 'o5-l2-m-n8',
              sectionHeading: 'Remote Orthopaedic History',
              rawNoteText:
                'Right knee meniscal arthroscopy in 2012 with complete functional recovery.',
              expectedDecision: 'omit',
              clinicalKeywords: ['arthroscopy', 'meniscal'],
              triageRationale:
                'Resolved orthopaedic surgery 14 years ago does not impact endoscopy.',
            },
            {
              id: 'o5-l2-m-n9',
              sectionHeading: 'Lifestyle & Hobbies',
              rawNoteText:
                'Retired bank manager; plays bridge twice weekly at the local library club.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bank manager', 'plays bridge', 'library club'],
              triageRationale:
                'Recreational hobbies are classic OET distractor padding.',
            },
            {
              id: 'o5-l2-m-n10',
              sectionHeading: 'Unrelated Vision Check',
              rawNoteText:
                'Updated bifocal spectacles in January; intraocular pressures normal.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bifocal spectacles', 'intraocular pressures'],
              triageRationale:
                'Routine optometry checks have zero relevance to gastroenterology.',
            },
            {
              id: 'o5-l2-m-n11',
              sectionHeading: 'Telegraphic GP Chart — Hx (3/12)',
              rawNoteText: 'c/o progressive lethargy + looser stools x3–4/day for 3/12; unintentional wt loss 7 kg despite normal appetite.',
              expectedDecision: 'keep',
              clinicalKeywords: ['fatigue', '7 kg weight loss', 'looser stools'],
              triageRationale: 'Core red-flag lower GI symptom cluster.',
            },
            {
              id: 'o5-l2-m-n12',
              sectionHeading: 'Telegraphic GP Chart — O/E',
              rawNoteText: 'O/E: Conjunctival pallor +; abdo soft, vague RIF fullness; DRE normal, nil haemorrhoids or rectal mass.',
              expectedDecision: 'keep',
              clinicalKeywords: ['conjunctival pallor', 'right iliac fossa', 'digital rectal'],
              triageRationale: 'Objective pallor and right iliac fossa fullness localize suspicion.',
            },
            {
              id: 'o5-l2-m-n13',
              sectionHeading: 'Telegraphic GP Chart — Ix (Bloods & FIT)',
              rawNoteText: 'Ix: Hb 9.4 g/dL (prev 13.8), MCV 73 fL, ferritin 11 mcg/L; FIT strongly positive; coeliac tTG neg; eGFR 82 mL/min.',
              expectedDecision: 'keep',
              clinicalKeywords: ['9.4 g/dL', '73 fL', 'ferritin 11', 'coeliac'],
              triageRationale: 'Confirms iron-deficiency anaemia with strong FIT positivity and excluded coeliac disease.',
            },
            {
              id: 'o5-l2-m-n14',
              sectionHeading: 'Telegraphic GP Chart — FHx',
              rawNoteText: 'FHx: Older brother Ca colon aged 64; nil IBD history.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['colon cancer', '64'],
              triageRationale: 'First-degree colorectal malignancy significantly elevates pre-test risk.',
            },
            {
              id: 'o5-l2-m-n15',
              sectionHeading: 'Telegraphic GP Chart — Rx & Anticoagulation',
              rawNoteText: 'Rx: Apixaban 5 mg BD (PAF), bisoprolol 2.5 mg OD; started PO ferrous fumarate 210 mg OD today; NKDA.',
              expectedDecision: 'keep',
              clinicalKeywords: ['apixaban 5 mg', 'bisoprolol 2.5 mg', 'ferrous fumarate'],
              triageRationale: 'Critical DOAC peri-procedural interruption and iron pause planning.',
            },
            {
              id: 'o5-l2-m-n16',
              sectionHeading: 'Telegraphic GP Chart — Endoscopy Plan',
              rawNoteText: 'Plan: Urgent 2WW colonoscopy + OGD; clarify apixaban hold prior to biopsy/polypectomy.',
              expectedDecision: 'keep',
              clinicalKeywords: ['colonoscopy', 'endoscopy', 'polypectomy'],
              triageRationale: 'Clarifies dual endoscopic scope and anticoagulation query.',
            },
            {
              id: 'o5-l2-m-n17',
              sectionHeading: 'Telegraphic GP Chart — Routine Obs (Distractor)',
              rawNoteText: 'O/E routine: Temp 36.6°C, BP 126/74 mmHg, HR 70 reg, SpO2 98% RA, chest clear.',
              expectedDecision: 'omit',
              clinicalKeywords: ['126/74', '98% ra'],
              triageRationale: 'Unremarkable baseline vital signs do not change endoscopy urgency.',
            },
            {
              id: 'o5-l2-m-n18',
              sectionHeading: 'Telegraphic GP Chart — Past Childhood (Distractor)',
              rawNoteText: 'PMHx remote: Childhood tonsillitis aged 7; left wrist greenstick # aged 11.',
              expectedDecision: 'omit',
              clinicalKeywords: ['greenstick', 'tonsillitis'],
              triageRationale: 'Childhood events add noise to an urgent oncology-pathway referral.',
            },
            {
              id: 'o5-l2-m-n19',
              sectionHeading: 'Telegraphic GP Chart — Travel & Vaccines (Distractor)',
              rawNoteText: 'Seasonal flu jab Oct 2025; visited sister in Bristol over Easter weekend.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bristol', 'flu jab'],
              triageRationale: 'Unrelated travel and routine vaccine records must be omitted.',
            },
            {
              id: 'o5-l2-m-n20',
              sectionHeading: 'Telegraphic GP Chart — Normal LFT/TSH (Distractor)',
              rawNoteText: 'Ix routine: Bilirubin 9, ALT 18, ALP 68, TSH 1.9 mIU/L, B12 410 ng/L (all WNL).',
              expectedDecision: 'omit',
              clinicalKeywords: ['tsh 1.9', 'b12 410'],
              triageRationale: 'Normal routine endocrine/B12 panels can be omitted to stay within 180–200 words.',
            },
          ],
          shorthandGlossary: [
            { shorthand: '3/12', expansion: '3 months' },
            { shorthand: 'RIF', expansion: 'right iliac fossa' },
            { shorthand: 'DRE', expansion: 'digital rectal examination' },
            { shorthand: 'FIT', expansion: 'faecal immunochemical test' },
            { shorthand: 'PAF', expansion: 'paroxysmal atrial fibrillation' },
            { shorthand: '2WW / OGD', expansion: 'two-week wait / oesophago-gastro-duodenoscopy' },
            { shorthand: 'BD / OD', expansion: 'twice daily / once daily (write in full in letters)' },
            { shorthand: 'WNL / NKDA', expansion: 'within normal limits / no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '12/12 ago', parameterLabel: 'Haemoglobin (Hb)', valueText: '13.8 g/dL (MCV 87 fL — normal baseline)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '12/12 ago', parameterLabel: 'Body Weight', valueText: '79.5 kg (stable baseline)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '6/12 ago', parameterLabel: 'eGFR', valueText: '84 mL/min', clinicalSignificance: 'normal_omit' },
            { timestampLabel: '1/52 ago', parameterLabel: 'Haemoglobin (Hb)', valueText: '9.4 g/dL (4.4 g/dL drop — microcytic)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '1/52 ago', parameterLabel: 'MCV', valueText: '73 fL (microcytosis)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '1/52 ago', parameterLabel: 'Serum Ferritin', valueText: '11 micrograms/L (iron depleted)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '1/52 ago', parameterLabel: 'FIT Stool Test', valueText: 'Strongly positive (> 150 mcg Hb/g)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '1/52 ago', parameterLabel: 'Coeliac Serology (tTG)', valueText: 'Negative (< 1 U/mL)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'eGFR (Renal Prep Safety)', valueText: '82 mL/min (safe for bowel prep)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '1/52 ago', parameterLabel: 'B12 / Folate / TSH', valueText: 'B12 410 ng/L; Folate 9.2; TSH 1.9 (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today', parameterLabel: 'Body Weight', valueText: '72.5 kg (-7 kg unintentional over 3/12)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Abdo / DRE Exam', valueText: 'Vague RIF fullness; DRE normal', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Routine BP / SpO2', valueText: 'BP 126/74 mmHg; HR 70; SpO2 98% RA', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. David O’Connor
Consultant Gastroenterologist
Department of Gastroenterology
City General Hospital
88 Parkside Avenue

16 May 2026

Dear Dr. O’Connor,

Re: Mr. Kamran Rehman, DOB: 03/08/1958

I am writing to refer Mr. Kamran Rehman urgently for gastroenterology evaluation and endoscopic investigation of newly diagnosed iron-deficiency anaemia and unintentional weight loss.

Over the past three months, Mr. Rehman has experienced progressive fatigue, an altered bowel habit with looser stools three to four times daily, and an unintentional 7 kg weight loss. Full blood count confirmed microcytic anaemia with haemoglobin 9.4 g/dL (previously 13.8 g/dL), MCV 73 fL, and serum ferritin 11 micrograms/L. A faecal immunochemical test returned strongly positive, while coeliac serology was negative.

Examination revealed conjunctival pallor and vague fullness in the right iliac fossa, with a normal digital rectal examination. His family history is notable for colon cancer in an older brother at age 64.

Importantly, Mr. Rehman takes apixaban 5 mg twice daily and bisoprolol 2.5 mg once daily for paroxysmal atrial fibrillation, with normal renal function (eGFR 82 mL/min) and no drug allergies. I commenced ferrous fumarate 210 mg once daily pending endoscopic scheduling.

I would appreciate urgent colonoscopy, upper gastrointestinal endoscopy, and clear peri-procedural apixaban guidance prior to any biopsy or polypectomy.

Yours sincerely,

Dr. Nadia Mahmood
General Practitioner`,
          modelBodyWordCount: 180,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Post-Stroke Dysphagia — Community Speech & Swallow Referral',
          patientHeaderLine: 'Mr. Iqbal Hussain, DOB: 11/02/1955 (71 years)',
          recipientNameAndTitle: 'Ms. Rachel Evans, Senior Speech and Language Therapist',
          recipientAddressLines: [
            'Community Stroke Rehabilitation Service',
            'Westbrook Clinic',
            '45 Meadow Way',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write a referral letter to Ms. Rachel Evans, Senior Speech and Language Therapist, requesting urgent home swallowing assessment and safe diet modification for Mr. Iqbal Hussain following recent ischaemic stroke.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'speech and language',
            'swallow',
            'dysphagia',
          ],
          caseNotes: [
            {
              id: 'o5-l2-n-n1',
              sectionHeading: 'Stroke Background',
              rawNoteText:
                'Discharged 10 days ago after a left middle cerebral artery ischaemic stroke causing mild right-sided weakness and mild dysarthria; passed initial ward bedside swallow screen.',
              expectedDecision: 'keep',
              clinicalKeywords: ['ischaemic stroke', 'dysarthria', 'bedside swallow'],
              triageRationale:
                'Establishes neurological cause and explains why community re-evaluation is now urgently needed.',
            },
            {
              id: 'o5-l2-n-n2',
              sectionHeading: 'Current Swallowing Red Flags',
              rawNoteText:
                'Home visit today: coughs repeatedly and develops a wet, gurgly voice immediately after drinking thin tea or water; food pocketing noted in right cheek.',
              expectedDecision: 'keep',
              clinicalKeywords: ['wet', 'thin', 'cough', 'pocketing'],
              triageRationale:
                'Wet voice, post-swallow cough, and buccal pocketing are classic clinical markers of silent or overt aspiration.',
            },
            {
              id: 'o5-l2-n-n3',
              sectionHeading: 'Nutritional & Respiratory Impact',
              rawNoteText:
                'Lost 3 kg over past 2 weeks due to fear of choking; reduced fluid intake to 600 mL daily; chest currently clear on auscultation and afebrile (36.8°C, SpO2 96%).',
              expectedDecision: 'keep',
              clinicalKeywords: ['3 kg', 'choking', '600 mL', 'afebrile'],
              triageRationale:
                'Quantifies dehydration/malnutrition urgency while confirming no overt aspiration pneumonia yet.',
            },
            {
              id: 'o5-l2-n-n4',
              sectionHeading: 'Interim Nursing Safety Actions',
              rawNoteText:
                'Advised wife to keep him upright at 90 degrees for 30 minutes after meals, offer small soft moist portions only, and monitor for fever or productive cough.',
              expectedDecision: 'keep',
              clinicalKeywords: ['upright', 'soft', 'fever'],
              triageRationale:
                'Communicates immediate interim aspiration precautions put in place pending formal SLP assessment.',
            },
            {
              id: 'o5-l2-n-n5',
              sectionHeading: 'Medications & Swallowing Difficulty',
              rawNoteText:
                'Struggling to swallow large clopidogrel 75 mg and atorvastatin 80 mg tablets whole; GP asked to review dispersible or liquid alternatives once swallow level is defined.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['clopidogrel', 'atorvastatin', 'tablets'],
              triageRationale:
                'Medication administration safety directly intersects with IDDSI diet/fluid recommendations.',
            },
            {
              id: 'o5-l2-n-n6',
              sectionHeading: 'Home & Carer Support',
              rawNoteText:
                'Lives with attentive wife who prepares all meals and is keen for hands-on training in thickener use; speaks Urdu and fluent English.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['wife', 'thickener', 'meals'],
              triageRationale:
                'Primary meal preparer needs direct demonstration of safe consistency preparation.',
            },
            {
              id: 'o5-l2-n-n7',
              sectionHeading: 'Requested Specialist Action',
              rawNoteText:
                'Urgent domiciliary swallow assessment, formal IDDSI fluid/diet grading, and carer safe-feeding training.',
              expectedDecision: 'keep',
              clinicalKeywords: ['iddsi', 'swallow assessment', 'carer'],
              triageRationale:
                'Clarifies concrete deliverables requested from the Speech and Language Therapist.',
            },
            {
              id: 'o5-l2-n-n8',
              sectionHeading: 'Past Surgical History',
              rawNoteText:
                'Appendicectomy aged 22 and benign lipoma excision from left shoulder in 2015.',
              expectedDecision: 'omit',
              clinicalKeywords: ['appendicectomy', 'lipoma'],
              triageRationale:
                'Unrelated past minor surgeries do not influence dysphagia evaluation.',
            },
            {
              id: 'o5-l2-n-n9',
              sectionHeading: 'Leisure Preferences',
              rawNoteText:
                'Enjoys listening to classical poetry and watching test cricket on weekend mornings.',
              expectedDecision: 'omit',
              clinicalKeywords: ['classical poetry', 'test cricket'],
              triageRationale:
                'Personal entertainment habits add clutter without clinical utility.',
            },
            {
              id: 'o5-l2-n-n10',
              sectionHeading: 'Unrelated Dermatology Note',
              rawNoteText:
                'Mild seasonal dry skin on elbows managed occasionally with emollient cream.',
              expectedDecision: 'omit',
              clinicalKeywords: ['dry skin on elbows', 'emollient cream'],
              triageRationale:
                'Minor unrelated dermatology note should be omitted.',
            },
            {
              id: 'o5-l2-n-n11',
              sectionHeading: 'Telegraphic Community Chart — Stroke Hx',
              rawNoteText: 'D/C 10/7 ago post L MCA ischaemic CVA -> mild R hemiparesis + mild dysarthria; passed ward bedside swallow screen.',
              expectedDecision: 'keep',
              clinicalKeywords: ['ischaemic stroke', 'dysarthria', 'bedside swallow'],
              triageRationale: 'Establishes recent left MCA stroke context and false-reassuring ward screen.',
            },
            {
              id: 'o5-l2-n-n12',
              sectionHeading: 'Telegraphic Community Chart — Swallow O/E',
              rawNoteText: 'O/E swallow today: repeated coughing + wet voice immediately post thin fluids; R buccal food pocketing noted.',
              expectedDecision: 'keep',
              clinicalKeywords: ['wet voice', 'thin fluids', 'pocketing'],
              triageRationale: 'Classic clinical aspiration indicators mandating urgent SLT visit.',
            },
            {
              id: 'o5-l2-n-n13',
              sectionHeading: 'Telegraphic Community Chart — Nutrition & Chest',
              rawNoteText: 'Wt loss 3 kg over 2/52 (choking anxiety); PO fluids 600 mL/day; afebrile 36.8°C, SpO2 96% RA, chest clear.',
              expectedDecision: 'keep',
              clinicalKeywords: ['3 kg', '600 mL', '36.8°C', '96%'],
              triageRationale: 'Documents dehydration/weight risk alongside reassuring afebrile clear chest.',
            },
            {
              id: 'o5-l2-n-n14',
              sectionHeading: 'Telegraphic Community Chart — Meds Barrier',
              rawNoteText: 'Rx barrier: struggling to swallow clopidogrel 75 mg + atorvastatin 80 mg whole; GP awaiting safe consistency level.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['clopidogrel 75 mg', 'atorvastatin 80 mg'],
              triageRationale: 'Essential secondary stroke prophylaxis threatened by tablet dysphagia.',
            },
            {
              id: 'o5-l2-n-n15',
              sectionHeading: 'Telegraphic Community Chart — Interim Precautions',
              rawNoteText: 'Interim advice to wife: 90-deg upright x30 min post-meals, soft moist foods, watch for fever; keen on thickener training.',
              expectedDecision: 'keep',
              clinicalKeywords: ['90-degree', '30 minutes', 'thickener'],
              triageRationale: 'Interim aspiration precautions and motivated carer ready for IDDSI training.',
            },
            {
              id: 'o5-l2-n-n16',
              sectionHeading: 'Telegraphic Community Chart — SLT Goals',
              rawNoteText: 'Req: urgent domiciliary swallow Ax, formal IDDSI fluid/diet grading, safe-feeding training for wife.',
              expectedDecision: 'keep',
              clinicalKeywords: ['domiciliary', 'iddsi', 'safe-feeding'],
              triageRationale: 'Concrete deliverables requested from community SLT.',
            },
            {
              id: 'o5-l2-n-n17',
              sectionHeading: 'Telegraphic Community Chart — Ward Admin (Distractor)',
              rawNoteText: 'Discharged from Acute Stroke Unit Bed 9 via patient transport ambulance at 15:20.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bed 9', '15:20'],
              triageRationale: 'Internal hospital bed and transport timestamps have zero clinical utility.',
            },
            {
              id: 'o5-l2-n-n18',
              sectionHeading: 'Telegraphic Community Chart — Dental (Distractor)',
              rawNoteText: 'Well-fitting upper acrylic denture checked by dentist 6/12 ago.',
              expectedDecision: 'omit',
              clinicalKeywords: ['acrylic denture'],
              triageRationale: 'Uncomplicated historical dental check adds clutter.',
            },
            {
              id: 'o5-l2-n-n19',
              sectionHeading: 'Telegraphic Community Chart — Routine BP (Distractor)',
              rawNoteText: 'BP 130/78 mmHg, HR 74 bpm reg, capillary glucose 5.8 mmol/L (all stable).',
              expectedDecision: 'omit',
              clinicalKeywords: ['130/78', '5.8 mmol/l'],
              triageRationale: 'Unremarkable routine cardiovascular/glucose readings distract from dysphagia.',
            },
            {
              id: 'o5-l2-n-n20',
              sectionHeading: 'Telegraphic Community Chart — Family Visit (Distractor)',
              rawNoteText: 'Granddaughter visiting from Manchester next Sunday afternoon.',
              expectedDecision: 'omit',
              clinicalKeywords: ['manchester', 'granddaughter'],
              triageRationale: 'Non-clinical family visit schedule must be omitted.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'D/C / 10/7', expansion: 'discharged / 10 days' },
            { shorthand: 'L MCA CVA', expansion: 'left middle cerebral artery ischaemic stroke' },
            { shorthand: '2/52', expansion: '2 weeks' },
            { shorthand: 'PO', expansion: 'oral / by mouth' },
            { shorthand: 'SLT / Ax', expansion: 'Speech & Language Therapy / assessment' },
            { shorthand: 'IDDSI', expansion: 'International Dysphagia Diet Standardisation Initiative' },
            { shorthand: 'RA', expansion: 'room air' },
            { shorthand: 'O/E', expansion: 'on examination' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Day 0 (Ward)', parameterLabel: 'Stroke Diagnosis', valueText: 'Left MCA ischaemic stroke; mild R weakness + dysarthria', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 1 (Ward)', parameterLabel: 'Ward Swallow Screen', valueText: 'Passed initial water screen (regular diet cleared)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 0 (Ward)', parameterLabel: 'Discharge Weight', valueText: '74.2 kg', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 5 (Home)', parameterLabel: 'Carer Oral Intake Log', valueText: 'Fluids reduced to ~850 mL/day; coughing on tea', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today 10:00', parameterLabel: 'Thin-Fluid Trial', valueText: 'Repeated post-swallow cough + wet voice', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:05', parameterLabel: 'Oral Cavity Check', valueText: 'Right buccal food pocketing observed', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Body Weight', valueText: '71.2 kg (-3 kg over 2/52; fear of choking)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: '24h Fluid Intake', valueText: '600 mL/day (dehydration risk)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:15', parameterLabel: 'Temp / SpO2 / Chest', valueText: '36.8°C (afebrile); SpO2 96% RA; chest clear', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:15', parameterLabel: 'Tablet Swallow Check', valueText: 'Difficulty swallowing clopidogrel 75 mg + atorvastatin 80 mg', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:20', parameterLabel: 'Routine BP / HR', valueText: 'BP 130/78 mmHg; HR 74 bpm regular', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today 10:20', parameterLabel: 'Capillary Glucose', valueText: '5.8 mmol/L (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today 10:25', parameterLabel: 'Interim Carer Advice', valueText: '90-deg upright x30 min; soft moist meals; fever watch', clinicalSignificance: 'critical_keep' },
          ],
          modelGradeALetter: `Ms. Rachel Evans
Senior Speech and Language Therapist
Community Stroke Rehabilitation Service
Westbrook Clinic
45 Meadow Way

16 May 2026

Dear Ms. Evans,

Re: Mr. Iqbal Hussain, DOB: 11/02/1955

I am writing to refer Mr. Iqbal Hussain for an urgent home swallowing assessment and dysphagia management plan following his recent ischaemic stroke.

Mr. Hussain was discharged ten days ago after a left middle cerebral artery ischaemic stroke causing mild right-sided weakness and dysarthria. Although he passed an initial ward bedside swallow screen, today’s home visit revealed repeated coughing and a wet voice immediately after sipping thin fluids, alongside food pocketing in his right cheek.

Due to fear of choking, he has lost 3 kg over two weeks and drinks only 600 mL daily. Encouragingly, he remains afebrile (36.8°C) with oxygen saturation of 96% and a clear chest. He also struggles to swallow clopidogrel 75 mg and atorvastatin 80 mg tablets whole; his GP will adjust formulations once safe consistencies are established.

As interim precautions, I advised his wife—who prepares all meals and is eager to learn fluid thickener techniques—to maintain a 90-degree upright posture for 30 minutes post-meals, offer soft moist foods, and monitor for fever.

I would greatly appreciate urgent domiciliary swallow assessment, formal IDDSI recommendations, and carer safe-feeding training.

Yours sincerely,

Nurse Sana Farooq
Community Stroke Nurse`,
          modelBodyWordCount: 182,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Subtraction Triage Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l2-r1',
          question:
            'Dumping 2 or more irrelevant omitted distractor notes into an OET letter primarily penalizes which criterion?',
          options: [
            'Conciseness & Clarity (capped at 4/7)',
            'Purpose only',
            'Handwriting legibility',
            'None—more information always earns higher Content marks',
          ],
          correctAnswer: 'Conciseness & Clarity (capped at 4/7)',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Including irrelevant case-note distractors dilutes clinical signal and triggers a Conciseness & Clarity cap.',
        },
        {
          id: 'o5-l2-r2',
          question:
            'In a Gastroenterology referral for suspected colon cancer, why MUST apixaban 5 mg twice daily be kept?',
          options: [
            'Anticoagulation directly impacts endoscopic biopsy safety and peri-procedural bridging',
            'Because every single medication in the chart must be copied alphabetically',
            'Only to increase the letter word count past 180 words',
            'Because apixaban causes iron-deficiency anaemia by itself',
          ],
          correctAnswer:
            'Anticoagulation directly impacts endoscopic biopsy safety and peri-procedural bridging',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Actionable patient-safety medications (especially anticoagulants, insulin, and drug allergies) are always high-priority Keep items.',
        },
        {
          id: 'o5-l2-r3',
          question:
            'What is the official optimal body-word window for an OET Writing clinical letter?',
          options: ['180–200 words', '250–300 words', '100–120 words', '350–400 words'],
          correctAnswer: '180–200 words',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'The official OET Writing task box directs candidates to write 180–200 body words.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L3 — Urgent Emergency / Acute Transfer Letter
   * ======================================================================== */
  'o5-l3': {
    wardBriefing: {
      clinicalContextLabel: 'High-Acuity Emergency & Ward-to-HDU Transfer Architecture',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '38 min (5m ABCDE Priority Triage + 40m Acute Transfer)',
      targetCriteria: ['Urgency Framing', 'High-Priority Ordering', 'Interventions Given'],
      cPlusPlateauTrap:
        'Writing an emergency transfer letter in leisurely chronological order—putting unstable vital signs, airway/oxygen status, and IV interventions already given at the bottom of the page.',
      gradeBPlusClinicalShift:
        'Follow acute clinical priority order: Sentence 1 emergency reason -> Paragraph 2 unstable vitals & red-flag exam -> Paragraph 3 acute interventions/medications already administered -> Paragraph 4 critical allergies/baseline only.',
      briefingAudioScript:
        'Welcome to Lesson 3. When transferring an acutely deteriorating patient to the Emergency Department or High Dependency Unit, seconds matter. Never bury hypotension, falling oxygen saturation, or treatments already given at the end of your letter. Front-load clinical instability and exact time-stamped interventions immediately after your urgent purpose statement.',
      strategyMicroCheck: {
        question:
          'You are transferring a 29-year-old woman with suspected ruptured ectopic pregnancy and BP 88/54 mmHg to the Emergency Department. What MUST appear immediately after Sentence 1?',
        trapOption:
          'Her childhood immunization record and university employment history.',
        shiftOption:
          'Acute presentation, positive urine pregnancy test, haemodynamic instability (BP 88/54 mmHg, HR 118 bpm), and IV fluid resuscitation already commenced.',
        explanation:
          'Emergency receivers need instability vitals and active resuscitation steps immediately to prepare theatre and blood products.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l4',
          prerequisiteSkillLabel: 'Action-First Written Plans',
        },
      ],
      urduBriefingGloss:
        'ایمرجنسی یا ایچ ڈی یو ٹرانسفر لیٹر میں وقت انتہائی قیمتی ہوتا ہے۔ پہلے جملے میں فوری خطرے کا بیان کریں اور اگلے پیراگراف میں غیر مستحکم وائٹلز، الرجی اور اب تک دیے گئے فوری علاج کو سرفہرست رکھیں۔',
    },
    pragmaticShift: {
      title: 'Chronological Admission Story vs. Acuity-First SBAR Transfer',
      clinicalRationale:
        'Emergency teams read letters top-to-bottom under acute pressure. Putting current haemodynamic/respiratory collapse and active lines first prevents dangerous duplicate dosing and speeds stabilization.',
      opdTrapSpecimen: {
        label: 'Low-Acuity Chronological Order (Poor Clinical Prioritization)',
        quote:
          'Mrs. Zainab Ali had a normal delivery three years ago. Last week she missed her period. This morning she came to clinic and by the way her blood pressure is now 88/54 mmHg.',
        whyItLosesMarks:
          'Delays life-threatening shock vitals until the end of the paragraph and buries the suspected ectopic pregnancy.',
      },
      patientCenteredModel: {
        label: 'Acuity-First Acute Transfer Model (Grade A Structure)',
        quote:
          'I am writing to arrange the urgent emergency transfer of Mrs. Zainab Ali for immediate surgical assessment and stabilization of a suspected ruptured ectopic pregnancy.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Signals immediate life-threatening emergency in Sentence 1 and orders shock vitals, IV access, and nil-by-mouth status next.',
      },
      urduContrastiveNote:
        'ایمرجنسی خط میں پہلے پرانا پس منظر نہ سنائیں؛ موجودہ خطرناک علامات، بلڈ پریشر، آکسیجن، اور جو ڈرپ یا دوا دی جا چکی ہے اسے فوراً نمایاں کریں۔',
      keyTakeawayRule:
        'Acute Transfer Order: Urgent Purpose -> Unstable Vitals & Red Flags -> Interventions Already Given & NBM/Access -> Allergies & Essential History.',
      verificationCheck: {
        question:
          'In a ward-to-HDU transfer for a deteriorating COPD patient with hypercapnic respiratory failure, which detail MUST NOT be omitted?',
        options: [
          'ABG pH 7.28, PaCO2 8.9 kPa, target SpO2 88–92% via 24% Venturi mask, and nebulised bronchodilators already administered',
          'The brand of slippers the patient brought from home',
          'That the patient prefers tea without sugar',
        ],
        correctAnswer:
          'ABG pH 7.28, PaCO2 8.9 kPa, target SpO2 88–92% via 24% Venturi mask, and nebulised bronchodilators already administered',
        explanation:
          'Acidotic ABG values, controlled oxygen target, and completed acute nebulisers directly govern immediate NIV initiation on HDU.',
      },
    },
    triageSprint: {
      title: 'Acute Transfer Priority Triage',
      instruction:
        'Assign each acute clinical detail to the correct urgent transfer action.',
      categories: ['Immediate Red Flag / Vitals', 'Intervention Already Given', 'Omit in Emergency'],
      items: [
        {
          id: 'o5-l3-t1',
          clinicalSnippet:
            'BP 88/54 mmHg, HR 118 bpm, right iliac fossa rebound tenderness, positive urine beta-hCG.',
          contextTag: 'Haemodynamic Shock',
          correctCategory: 'Immediate Red Flag / Vitals',
          criterionCode: 'Urgent Priority',
          explanation:
            'Defines acute intra-abdominal haemorrhage risk requiring immediate ED resuscitation bay.',
        },
        {
          id: 'o5-l3-t2',
          clinicalSnippet:
            'Two 16-gauge IV cannulae sited; 500 mL 0.9% sodium chloride stat initiated; kept strictly nil by mouth.',
          contextTag: 'Resuscitation Done',
          correctCategory: 'Intervention Already Given',
          criterionCode: 'Continuity Safety',
          explanation:
            'Tells the receiving ED team exactly what fluid resuscitation and surgical fasting are already active.',
        },
        {
          id: 'o5-l3-t3',
          clinicalSnippet:
            'ABG shows acute respiratory acidosis: pH 7.28, PaCO2 8.9 kPa, HCO3 29 mmol/L despite controlled 24% oxygen.',
          contextTag: 'HDU Escalation',
          correctCategory: 'Immediate Red Flag / Vitals',
          criterionCode: 'Urgent Priority',
          explanation:
            'Acidotic hypercapnia is the direct clinical trigger for immediate HDU non-invasive ventilation.',
        },
        {
          id: 'o5-l3-t4',
          clinicalSnippet:
            'Patient worked as a postal clerk until 2018 and keeps two pet budgerigars.',
          contextTag: 'Social Distractor',
          correctCategory: 'Omit in Emergency',
          criterionCode: 'EG-OET-02',
          explanation:
            'Zero relevance to immediate HDU stabilization—omit completely.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Urgent Acute Transfer — Suspected Ectopic Pregnancy vs. Hypercapnic COPD to HDU',
      instructions:
        'Complete the acute triage first, then write a concise 180–200 body-word emergency transfer letter prioritizing instability, interventions given, and safety alerts.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Suspected Ruptured Ectopic Pregnancy — Urgent ED Transfer',
          patientHeaderLine: 'Mrs. Zainab Ali, DOB: 19/07/1996 (29 years)',
          recipientNameAndTitle: 'The Admitting Doctor, Emergency Department',
          recipientAddressLines: [
            'Mercy Women’s & Acute Hospital',
            '210 Harbour Street',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'urgent_acute_transfer',
          writingTaskInstruction:
            'Using the case notes below, write an urgent transfer letter to the Admitting Doctor at the Emergency Department requesting immediate assessment, resuscitation, and surgical review for Mrs. Zainab Ali’s suspected ruptured ectopic pregnancy.',
          expectedPurposeVerbsAndKeywords: [
            'transfer',
            'urgent',
            'emergency',
            'ectopic pregnancy',
          ],
          caseNotes: [
            {
              id: 'o5-l3-m-n1',
              sectionHeading: 'Acute Presentation',
              rawNoteText:
                'Sudden severe right iliac fossa pain starting 3 hours ago, radiating to right shoulder tip; light-headed on standing with mild dark vaginal spotting; LMP 7 weeks ago.',
              expectedDecision: 'keep',
              clinicalKeywords: ['right iliac fossa', 'shoulder tip', '7 weeks'],
              triageRationale:
                'Shoulder-tip pain with 7 weeks amenorrhoea strongly suggests haemoperitoneum from ruptured ectopic pregnancy.',
            },
            {
              id: 'o5-l3-m-n2',
              sectionHeading: 'Unstable Vitals & Bedside Test',
              rawNoteText:
                'Urine beta-hCG strongly positive; pale and clammy; BP 88/54 mmHg, HR 118 bpm, RR 22/min, SpO2 98% on room air, afebrile (36.6°C).',
              expectedDecision: 'keep',
              clinicalKeywords: ['beta-hcg', '88/54', '118 bpm'],
              triageRationale:
                'Positive pregnancy test plus hypovolaemic shock vitals require immediate trauma/resuscitation readiness.',
            },
            {
              id: 'o5-l3-m-n3',
              sectionHeading: 'Abdominal Examination',
              rawNoteText:
                'Marked right lower quadrant guarding and rebound tenderness; bimanual pelvic exam deferred to prevent further rupture.',
              expectedDecision: 'keep',
              clinicalKeywords: ['guarding', 'rebound tenderness'],
              triageRationale:
                'Peritonism signs confirm acute surgical abdomen; documenting deferred bimanual exam shows safe practice.',
            },
            {
              id: 'o5-l3-m-n4',
              sectionHeading: 'Immediate Clinic Resuscitation',
              rawNoteText:
                'Sited two 16-gauge IV cannulae; commenced 500 mL 0.9% sodium chloride stat; kept strictly nil by mouth; ambulance transfer arranged with spouse accompanying.',
              expectedDecision: 'keep',
              clinicalKeywords: ['16-gauge', '500 mL', 'nil by mouth'],
              triageRationale:
                'Receiving ED team needs exact vascular access, fluids started, and fasting status for theatre.',
            },
            {
              id: 'o5-l3-m-n5',
              sectionHeading: 'Gynaecological Risk & Blood Group',
              rawNoteText:
                'Prior pelvic inflammatory disease in 2022; blood group O Rhesus negative (anti-D prophylaxis consideration); no regular medications; allergic to penicillin (rash).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['pelvic inflammatory', 'rhesus negative', 'penicillin'],
              triageRationale:
                'Rhesus-negative status mandates anti-D consideration and cross-match; penicillin allergy prevents unsafe peri-op antibiotics.',
            },
            {
              id: 'o5-l3-m-n6',
              sectionHeading: 'Requested Emergency Action',
              rawNoteText:
                'Immediate group and cross-match, urgent pelvic ultrasound, and gynaecology surgical evaluation.',
              expectedDecision: 'keep',
              clinicalKeywords: ['cross-match', 'ultrasound', 'surgical'],
              triageRationale:
                'Clearly defines immediate ED diagnostics and gynaecology escalation.',
            },
            {
              id: 'o5-l3-m-n7',
              sectionHeading: 'Past Unrelated History',
              rawNoteText:
                'Mild seasonal hay fever during spring; childhood chickenpox aged 6.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hay fever', 'chickenpox'],
              triageRationale:
                'Minor self-limiting childhood and seasonal conditions are irrelevant in acute shock.',
            },
            {
              id: 'o5-l3-m-n8',
              sectionHeading: 'Social Background',
              rawNoteText:
                'Secondary school mathematics teacher; enjoys baking sourdough bread on weekends.',
              expectedDecision: 'omit',
              clinicalKeywords: ['mathematics teacher', 'sourdough bread'],
              triageRationale:
                'Occupation and hobbies add noise to an emergency transfer.',
            },
            {
              id: 'o5-l3-m-n9',
              sectionHeading: 'Routine Screening',
              rawNoteText:
                'Normal cervical screening smear 18 months ago; non-smoker.',
              expectedDecision: 'omit',
              clinicalKeywords: ['cervical screening smear'],
              triageRationale:
                'Routine smear history does not alter acute emergency stabilization.',
            },
            {
              id: 'o5-l3-m-n10',
              sectionHeading: 'Previous Obstetric Detail',
              rawNoteText:
                'Uncomplicated spontaneous vaginal delivery 3 years ago with healthy daughter.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['vaginal delivery'],
              triageRationale:
                'Brief parity context (G2P1) can be noted succinctly if space allows without distracting from shock.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'RIF', expansion: 'right iliac fossa' },
            { shorthand: 'NBM', expansion: 'nil by mouth' },
            { shorthand: 'IV / 16G', expansion: 'intravenous / 16-gauge cannula' },
            { shorthand: 'PID', expansion: 'pelvic inflammatory disease' },
            { shorthand: 'G2P1', expansion: 'gravida 2, para 1' },
            { shorthand: 'stat', expansion: 'immediately (single dose)' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '3h ago', parameterLabel: 'Pain Onset', valueText: 'Sudden severe RIF pain -> R shoulder tip; 7/52 amenorrhoea', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 11:05', parameterLabel: 'Urine beta-hCG', valueText: 'Strongly positive', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 11:08', parameterLabel: 'BP / HR / RR', valueText: 'BP 88/54 mmHg; HR 118 bpm; RR 22/min (shock)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 11:10', parameterLabel: 'Abdo Exam', valueText: 'Pale, clammy; RLQ guarding + rebound; bimanual deferred', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 11:12', parameterLabel: 'Resuscitation Rx', valueText: '2x 16G IV cannulae; 500 mL 0.9% NaCl stat; strict NBM', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Prior Record', parameterLabel: 'Blood Group & Allergy', valueText: 'O Rhesus negative (anti-D needed); penicillin allergy (rash)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 11:15', parameterLabel: 'Temp / SpO2', valueText: 'Temp 36.4°C; SpO2 98% RA', clinicalSignificance: 'normal_omit' },
            { timestampLabel: '18/12 ago', parameterLabel: 'Cervical Smear', valueText: 'Normal routine screening', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `The Admitting Doctor
Emergency Department
Mercy Women’s & Acute Hospital
210 Harbour Street

18 May 2026

Dear Doctor,

Re: Mrs. Zainab Ali, DOB: 19/07/1996

I am writing to arrange the urgent emergency transfer of Mrs. Zainab Ali for immediate resuscitation and surgical assessment of a suspected ruptured ectopic pregnancy.

Mrs. Ali presented with a three-hour history of sudden, severe right iliac fossa pain radiating to the right shoulder tip, accompanied by dizziness on standing and mild vaginal spotting following seven weeks of amenorrhoea. A bedside urine beta-hCG test was strongly positive.

She is haemodynamically unstable, appearing pale and clammy with blood pressure 88/54 mmHg, heart rate 118 bpm, and respiratory rate 22/min. Abdominal examination demonstrated marked right lower quadrant guarding and rebound tenderness; bimanual examination was appropriately deferred.

Prior to ambulance transfer, I sited two 16-gauge intravenous cannulae, initiated 500 mL of 0.9% sodium chloride stat, and kept her strictly nil by mouth. Relevant history includes one prior uncomplicated vaginal delivery, pelvic inflammatory disease in 2022, blood group O Rhesus negative status, and a documented penicillin allergy causing rash.

I would appreciate immediate group and cross-match, urgent pelvic ultrasound, anti-D prophylaxis consideration, and prompt emergency gynaecological surgical review upon her arrival accompanied by her spouse.

Yours faithfully,

Dr. Hamza Tariq
General Practitioner`,
          modelBodyWordCount: 181,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Hypercapnic COPD Deterioration — Ward-to-HDU Transfer',
          patientHeaderLine: 'Mr. Arthur Gallagher, DOB: 05/11/1952 (73 years)',
          recipientNameAndTitle: 'The Charge Nurse, High Dependency Unit (HDU)',
          recipientAddressLines: [
            'Level 3 Respiratory High Dependency Unit',
            'St. Jude Teaching Hospital',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'urgent_acute_transfer',
          writingTaskInstruction:
            'Using the case notes below, write an urgent nursing transfer letter to the Charge Nurse on the High Dependency Unit (HDU) handing over Mr. Arthur Gallagher for immediate non-invasive ventilation (NIV) and close monitoring of acute hypercapnic respiratory failure.',
          expectedPurposeVerbsAndKeywords: [
            'transfer',
            'urgent',
            'high dependency',
            'hypercapnic',
            'non-invasive ventilation',
          ],
          caseNotes: [
            {
              id: 'o5-l3-n-n1',
              sectionHeading: 'Trigger for HDU Escalation',
              rawNoteText:
                'Admitted 6 hours ago with infective COPD exacerbation; over past 60 minutes became increasingly drowsy (GCS 13/15, E3 V4 M6) with worsening accessory muscle use and coarse wheeze.',
              expectedDecision: 'keep',
              clinicalKeywords: ['copd', 'drowsy', 'gcs 13', 'accessory muscle'],
              triageRationale:
                'Falling conscious level and rising work of breathing indicate impending respiratory arrest requiring HDU care.',
            },
            {
              id: 'o5-l3-n-n2',
              sectionHeading: 'Vital Signs & ABG Results',
              rawNoteText:
                'RR 30/min, HR 112 bpm, BP 148/86 mmHg, temp 38.1°C, SpO2 87% on 24% Venturi mask; repeat ABG shows acute respiratory acidosis (pH 7.28, PaCO2 8.9 kPa, PaO2 7.4 kPa, HCO3 29 mmol/L).',
              expectedDecision: 'keep',
              clinicalKeywords: ['rr 30', 'ph 7.28', 'paco2 8.9', '24% venturi'],
              triageRationale:
                'pH < 7.35 with elevated PaCO2 confirms acute hypercapnic acidosis meeting formal NIV criteria.',
            },
            {
              id: 'o5-l3-n-n3',
              sectionHeading: 'Acute Ward Treatment Given',
              rawNoteText:
                'Received back-to-back air-driven nebulised salbutamol 5 mg and ipratropium 500 micrograms, IV hydrocortisone 100 mg, and first dose IV co-amoxiclav 1.2 g; patent 18-gauge cannula in left forearm.',
              expectedDecision: 'keep',
              clinicalKeywords: ['salbutamol 5 mg', 'ipratropium', 'hydrocortisone', 'co-amoxiclav'],
              triageRationale:
                'Prevents duplicate dosing and confirms first-line medical therapy has already been administered prior to NIV.',
            },
            {
              id: 'o5-l3-n-n4',
              sectionHeading: 'Oxygen Safety & Escalation Ceiling',
              rawNoteText:
                'Documented CO2 retainer—strict prescribed target SpO2 88% to 92%; senior respiratory registrar confirmed full escalation for NIV (for ward/HDU BiPAP, not for intubation per advance plan).',
              expectedDecision: 'keep',
              clinicalKeywords: ['88% to 92%', 'bipap', 'escalation', 'intubation'],
              triageRationale:
                'Controlled oxygen ceiling and documented treatment escalation plan are critical HDU safety priorities.',
            },
            {
              id: 'o5-l3-n-n5',
              sectionHeading: 'Allergies & Baseline History',
              rawNoteText:
                'Allergic to clarithromycin (severe nausea); home inhaler tiotropium; ex-smoker (45 pack-years); normally mobile indoors with walking stick and lives with wife (notified of transfer).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['clarithromycin', 'wife', 'tiotropium'],
              triageRationale:
                'Concise allergy, baseline functional status, and family notification ensure safe, compassionate handover.',
            },
            {
              id: 'o5-l3-n-n6',
              sectionHeading: 'Requested HDU Care',
              rawNoteText:
                'Immediate BiPAP initiation, continuous ECG/SpO2 telemetry, repeat ABG at 1 hour post-NIV, and ongoing pressure-area care.',
              expectedDecision: 'keep',
              clinicalKeywords: ['bipap', 'repeat abg', 'telemetry'],
              triageRationale:
                'Specifies exact HDU nursing and monitoring actions required on arrival.',
            },
            {
              id: 'o5-l3-n-n7',
              sectionHeading: 'Past Unrelated Surgery',
              rawNoteText:
                'Right carpal tunnel decompression in 2014.',
              expectedDecision: 'omit',
              clinicalKeywords: ['carpal tunnel'],
              triageRationale:
                'Remote minor hand surgery has no relevance to acute respiratory failure.',
            },
            {
              id: 'o5-l3-n-n8',
              sectionHeading: 'Personal Preferences',
              rawNoteText:
                'Retired postal clerk; prefers weak tea without sugar and keeps two pet budgerigars at home.',
              expectedDecision: 'omit',
              clinicalKeywords: ['postal clerk', 'budgerigars', 'weak tea'],
              triageRationale:
                'Ward dietary trivia and hobbies must be omitted during acute HDU transfer.',
            },
            {
              id: 'o5-l3-n-n9',
              sectionHeading: 'Normal Routine Bloods',
              rawNoteText:
                'Serum calcium, thyroid function, and vitamin B12 normal on admission.',
              expectedDecision: 'omit',
              clinicalKeywords: ['vitamin b12', 'thyroid function'],
              triageRationale:
                'Normal routine metabolic panels do not influence urgent NIV initiation.',
            },
            {
              id: 'o5-l3-n-n10',
              sectionHeading: 'Admission Logistics',
              rawNoteText:
                'Arrived on ward at 08:15 in bed 14 near the window.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bed 14', 'near the window'],
              triageRationale:
                'Previous bed location is irrelevant once transferred to HDU.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'ABG', expansion: 'arterial blood gas' },
            { shorthand: 'NIV / BiPAP', expansion: 'non-invasive ventilation / bi-level positive airway pressure' },
            { shorthand: 'HDU', expansion: 'High Dependency Unit' },
            { shorthand: 'WOB', expansion: 'work of breathing' },
            { shorthand: 'PaCO2', expansion: 'partial pressure of arterial carbon dioxide' },
            { shorthand: 'DNACPR', expansion: 'Do Not Attempt Cardiopulmonary Resuscitation' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Admission', parameterLabel: 'Target SpO2 & Baseline', valueText: 'COPD GOLD III; target SpO2 88–92%; on 24% Venturi', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '2h ago', parameterLabel: 'Respiratory Obs', valueText: 'RR 26/min; SpO2 89% on 24% Venturi; alert', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Now 14:10', parameterLabel: 'Respiratory Obs', valueText: 'RR 30/min; SpO2 84% on 28% Venturi; drowsy (GCS 13/15)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Now 14:15', parameterLabel: 'Arterial Blood Gas', valueText: 'pH 7.28; PaCO2 8.4 kPa; PaO2 7.6 kPa; HCO3- 29 mmol/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Now 14:20', parameterLabel: 'Acute Treatment', valueText: 'Air-driven salbutamol 5 mg + ipratropium 500 mcg; IV hydrocortisone + amoxicillin', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Now 14:25', parameterLabel: 'Escalation Status', valueText: 'Full NIV/HDU escalation agreed; wife updated', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Now 14:25', parameterLabel: 'Capillary Glucose', valueText: '6.9 mmol/L (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Admission', parameterLabel: 'Routine U&Es', valueText: 'Na 138; K 4.3; Cr 82 micromol/L (normal)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `The Charge Nurse
High Dependency Unit (HDU)
Level 3 Respiratory High Dependency Unit
St. Jude Teaching Hospital

18 May 2026

Dear Charge Nurse,

Re: Mr. Arthur Gallagher, DOB: 05/11/1952

I am writing to hand over Mr. Arthur Gallagher for urgent transfer to the High Dependency Unit for immediate non-invasive ventilation and intensive monitoring of acute hypercapnic respiratory failure.

Admitted six hours ago with an infective COPD exacerbation, Mr. Gallagher became increasingly drowsy over the past hour (GCS 13/15) with marked accessory muscle use and widespread wheeze. Current observations show respiratory rate 30/min, heart rate 112 bpm, temperature 38.1°C, and SpO2 87% on a 24% Venturi mask. Repeat arterial blood gas confirmed acute respiratory acidosis (pH 7.28, PaCO2 8.9 kPa, PaO2 7.4 kPa, HCO3 29 mmol/L).

On the ward, he received air-driven nebulised salbutamol 5 mg with ipratropium 500 micrograms, intravenous hydrocortisone 100 mg, and intravenous co-amoxiclav 1.2 g via a patent left forearm 18-gauge cannula.

As a known carbon dioxide retainer, his strict target oxygen saturation is 88% to 92%. His documented escalation plan approves HDU BiPAP but excludes intubation. He is allergic to clarithromycin, normally takes tiotropium, and his wife has been informed of this transfer.

Please initiate urgent BiPAP, continuous telemetry, and a repeat ABG after one hour.

Yours sincerely,

Nurse Imran Khalid
Senior Respiratory Ward Nurse`,
          modelBodyWordCount: 181,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Acute Transfer Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l3-r1',
          question:
            'In an urgent ED or HDU transfer letter, why must interventions already given (IV fluids, loading aspirin, nebulisers) be stated explicitly?',
          options: [
            'To prevent dangerous duplicate dosing and confirm current resuscitation status',
            'To show the examiner you memorized brand names',
            'Because OET requires listing every normal routine lab from the past year',
            'Only to pad the word count above 180 words',
          ],
          correctAnswer:
            'To prevent dangerous duplicate dosing and confirm current resuscitation status',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'Accurate handover of administered doses, vascular access, and fasting status directly protects acute patient safety.',
        },
        {
          id: 'o5-l3-r2',
          question:
            'Which sign-off matches a formal letter opened with "Dear Doctor," (unnamed recipient)?',
          options: [
            'Yours faithfully,',
            'Yours sincerely,',
            'Cheers,',
            'Best wishes,',
          ],
          correctAnswer: 'Yours faithfully,',
          errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          explanation:
            'Standard Commonwealth clinical correspondence pairs unnamed salutations ("Dear Doctor,") with "Yours faithfully," and named salutations ("Dear Dr. Henderson,") with "Yours sincerely,".',
        },
        {
          id: 'o5-l3-r3',
          question:
            'Which vital sign and safety detail is essential in a hypercapnic COPD transfer?',
          options: [
            'ABG pH/PaCO2 and strict prescribed oxygen saturation target (88% to 92%)',
            'The ward bed number the patient just vacated',
            'Childhood immunizations and hobbies',
            'Normal serum vitamin B12',
          ],
          correctAnswer:
            'ABG pH/PaCO2 and strict prescribed oxygen saturation target (88% to 92%)',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Controlled oxygen ceilings and acidotic ABG results directly drive safe NIV setup.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L4 — Hospital Discharge & Community Care Handover Letter
   * ======================================================================== */
  'o5-l4': {
    wardBriefing: {
      clinicalContextLabel: 'Hospital-to-Community Continuity & Medication Reconciliation',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '40 min (5m Discharge Triage + 40m Continuity Handover)',
      targetCriteria: ['Discharge Continuity', 'Medication Changes', 'Follow-Up Ownership'],
      cPlusPlateauTrap:
        'Narrating every minor inpatient ward check (daily blood pressures, routine meal intake, ward physiotherapy notes) while forgetting to state exact discharge medication changes and who owns follow-up labs or staple removal.',
      gradeBPlusClinicalShift:
        'Compress the entire hospital admission into one crisp Paragraph 2 summary, devote Paragraph 3 to discharge medications and functional/wound care, and end with concrete community follow-up dates and red-flag triggers.',
      briefingAudioScript:
        'Welcome to Lesson 4. A hospital discharge letter to a GP or District Nursing Team is not a diary of every shift on the ward. Your recipient wants four things in clear order: why the patient was discharged into their care, a concise summary of the inpatient procedure, exact discharge medications or wound orders, and unambiguous dates for follow-up.',
      strategyMicroCheck: {
        question:
          'You are writing a discharge letter to a GP following a 4-day admission for NSTEMI treated with coronary stenting. Which detail is HIGHEST priority?',
        trapOption:
          'Patient tolerated soft breakfast on Day 2 and watched evening news in the ward lounge.',
        shiftOption:
          '12-month dual antiplatelet therapy (aspirin 75 mg + ticagrelor 90 mg twice daily), repeat renal/lipid bloods in 4 weeks, and cardiac rehabilitation enrolment.',
        explanation:
          'Premature stopping of dual antiplatelet therapy risks fatal stent thrombosis; explicit duration and GP monitoring dates are vital.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l4',
          prerequisiteSkillLabel: 'Structured Continuity Plans',
        },
      ],
      urduBriefingGloss:
        'ڈسچارج لیٹر میں وارڈ کے ہر دن کی کہانی مت لکھیں۔ داخلے کا خلاصہ مختصر رکھیں اور نئی دوائیوں کی خوراک، مدت، زخم کی دیکھ بھال، اور فالو اپ تاریخیں بالکل واضح بیان کریں۔',
    },
    pragmaticShift: {
      title: 'Day-by-Day Ward Log vs. Actionable Community Continuity Plan',
      clinicalRationale:
        'GPs and District Nurses inherit risk the moment a patient leaves hospital. Ambiguity around clip removal dates, DVT prophylaxis duration, or medication changes causes avoidable readmissions.',
      opdTrapSpecimen: {
        label: 'Diary-Style Inpatient Log (Organisation <= 4/7)',
        quote:
          'On Day 1 Mr. Shah went to the cath lab. On Day 2 he walked to the bathroom. On Day 3 his blood pressure was normal. On Day 4 he went home with some heart tablets.',
        whyItLosesMarks:
          'Chronological diary format wastes words on normal ward milestones while omitting exact stent drug regimens and GP action items.',
      },
      patientCenteredModel: {
        label: 'Actionable Continuity Handover (Grade A)',
        quote:
          'I am writing to hand over the ongoing care of Mr. Salman Shah, who is being discharged home today following percutaneous coronary intervention for a non-ST-elevation myocardial infarction.',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Establishes discharge handover immediately, synthesizes inpatient treatment in one tight paragraph, and clarifies exact GP follow-up.',
      },
      urduContrastiveNote:
        'دن بہ دن وارڈ کی تفصیل لکھنے کے بجائے علاج کا نچوڑ، گھر کی دوائیاں، اور جی پی یا کمیونٹی نرس کی ذمہ داریاں ترتیب سے بیان کریں۔',
      keyTakeawayRule:
        'Discharge Formula: Handover Purpose -> Admission & Procedure Summary -> Discharge Regimen / Wound & Mobility Plan -> Explicit Community Action Dates.',
      verificationCheck: {
        question:
          'In a Total Hip Arthroplasty discharge letter to the District Nursing Team, which two details are mandatory?',
        options: [
          'Surgical staple removal date (Day 14 post-op), wound status, and remaining enoxaparin 40 mg daily DVT prophylaxis schedule',
          'The name of the theatre anaesthetist and hospital parking fees',
          'Normal pre-operative chest X-ray from three weeks ago',
        ],
        correctAnswer:
          'Surgical staple removal date (Day 14 post-op), wound status, and remaining enoxaparin 40 mg daily DVT prophylaxis schedule',
        explanation:
          'District nurses need exact clip-removal timing, wound inspection baseline, and anticoagulant administration dates.',
      },
    },
    triageSprint: {
      title: 'Discharge Handover Signal vs. Ward Noise',
      instruction:
        'Sort each discharge note into the right priority bucket for a GP or District Nursing handover.',
      categories: ['Community Action / Safety', 'Concise Inpatient Summary', 'Omit Ward Noise'],
      items: [
        {
          id: 'o5-l4-t1',
          clinicalSnippet:
            'Continue dual antiplatelet therapy (aspirin 75 mg once daily lifelong + ticagrelor 90 mg twice daily for strictly 12 months).',
          contextTag: 'Stent Safety',
          correctCategory: 'Community Action / Safety',
          criterionCode: 'Medication Continuity',
          explanation:
            'Exact antiplatelet drugs, doses, and stop-date prevent premature discontinuation and stent thrombosis.',
        },
        {
          id: 'o5-l4-t2',
          clinicalSnippet:
            'Remove 18 lateral hip surgical staples on Day 14 (30 May 2026); complete remaining 24 days of subcutaneous enoxaparin 40 mg once daily.',
          contextTag: 'District Nursing',
          correctCategory: 'Community Action / Safety',
          criterionCode: 'Handover Precision',
          explanation:
            'Gives the community team exact task dates and DVT prophylaxis duration.',
        },
        {
          id: 'o5-l4-t3',
          clinicalSnippet:
            'Underwent uncomplicated drug-eluting stent placement to the proximal left anterior descending artery; echocardiogram showed LVEF 52%.',
          contextTag: 'Procedure Course',
          correctCategory: 'Concise Inpatient Summary',
          criterionCode: 'Synthesis',
          explanation:
            'Summarizes the entire 4-day inpatient stay in one high-value sentence.',
        },
        {
          id: 'o5-l4-t4',
          clinicalSnippet:
            'Ate 75% of ward lunch on Day 3 and enjoyed visits from his nephew.',
          contextTag: 'Routine Ward Note',
          correctCategory: 'Omit Ward Noise',
          criterionCode: 'EG-OET-02',
          explanation:
            'Routine uneventful ward meals and visitors add zero value to a discharge letter.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Discharge Continuity Handover — Post-NSTEMI PCI vs. Total Hip Arthroplasty',
      instructions:
        'Triage the inpatient chart first, then write a 180–200 body-word discharge handover that gives the community clinician every medication change and follow-up date cleanly.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Post-NSTEMI Percutaneous Coronary Intervention — GP Discharge Letter',
          patientHeaderLine: 'Mr. Salman Shah, DOB: 27/03/1964 (62 years)',
          recipientNameAndTitle: 'Dr. Helen Brooks, General Practitioner',
          recipientAddressLines: [
            'Oakwood Family Medical Practice',
            '62 High Street',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the case notes below, write a discharge summary letter to Dr. Helen Brooks, General Practitioner, handing over Mr. Salman Shah’s ongoing community management following admission for an NSTEMI treated with coronary stenting.',
          expectedPurposeVerbsAndKeywords: [
            'discharge',
            'hand over',
            'nstemi',
            'coronary',
            'ongoing',
          ],
          caseNotes: [
            {
              id: 'o5-l4-m-n1',
              sectionHeading: 'Admission & Diagnosis',
              rawNoteText:
                'Admitted 4 days ago with acute central chest pain and elevated high-sensitivity troponin (420 ng/L); diagnosed with non-ST-elevation myocardial infarction (NSTEMI).',
              expectedDecision: 'keep',
              clinicalKeywords: ['nstemi', 'troponin', '4 days'],
              triageRationale:
                'Summarizes primary inpatient diagnosis cleanly.',
            },
            {
              id: 'o5-l4-m-n2',
              sectionHeading: 'Inpatient Intervention & Recovery',
              rawNoteText:
                'Underwent successful percutaneous coronary intervention (PCI) with one drug-eluting stent to proximal LAD; pre-discharge echocardiogram showed preserved left ventricular ejection fraction (LVEF 52%); chest pain free at discharge.',
              expectedDecision: 'keep',
              clinicalKeywords: ['stent', 'lad', 'lvef 52%'],
              triageRationale:
                'Key procedure details and preserved systolic function guide GP prognosis and medication titration.',
            },
            {
              id: 'o5-l4-m-n3',
              sectionHeading: 'Discharge Medications (New / Adjusted)',
              rawNoteText:
                'Dual antiplatelet therapy: aspirin 75 mg once daily lifelong and ticagrelor 90 mg twice daily for strictly 12 months; atorvastatin 80 mg nightly; bisoprolol 2.5 mg once daily; ramipril 2.5 mg once daily; sublingual GTN spray as required.',
              expectedDecision: 'keep',
              clinicalKeywords: ['aspirin 75 mg', 'ticagrelor 90 mg', '12 months', 'atorvastatin 80 mg', 'ramipril 2.5 mg'],
              triageRationale:
                'Exact post-PCI secondary prevention regimen and mandatory 12-month DAPT duration are critical.',
            },
            {
              id: 'o5-l4-m-n4',
              sectionHeading: 'GP Follow-Up Actions',
              rawNoteText:
                'Check renal function and potassium in 2 weeks prior to uptitrating ramipril and bisoprolol; repeat fasting lipid profile in 3 months (target LDL < 1.4 mmol/L).',
              expectedDecision: 'keep',
              clinicalKeywords: ['renal function', '2 weeks', 'uptitrat', 'lipid'],
              triageRationale:
                'Assigns clear post-discharge monitoring and titration tasks to the GP.',
            },
            {
              id: 'o5-l4-m-n5',
              sectionHeading: 'Rehabilitation & Safety Advice',
              rawNoteText:
                'Referred to outpatient cardiac rehabilitation (starts in 3 weeks); advised 1-week driving restriction post-elective/acute PCI per regulations and smoking cessation support.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['cardiac rehabilitation', 'driving', 'smoking cessation'],
              triageRationale:
                'GP reinforces secondary prevention, driving pause, and rehab attendance.',
            },
            {
              id: 'o5-l4-m-n6',
              sectionHeading: 'Allergies & Discharge Observations',
              rawNoteText:
                'No known drug allergies; discharge BP 124/76 mmHg, HR 64 bpm; radial puncture site clean and healed.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['124/76', 'radial', 'allergies'],
              triageRationale:
                'Concise discharge baseline confirms stability.',
            },
            {
              id: 'o5-l4-m-n7',
              sectionHeading: 'Routine Ward Catering',
              rawNoteText:
                'Consumed low-salt ward diet well; drank 1.8 L water daily during admission.',
              expectedDecision: 'omit',
              clinicalKeywords: ['low-salt ward diet', '1.8 L water'],
              triageRationale:
                'Routine uneventful inpatient intake does not guide GP follow-up.',
            },
            {
              id: 'o5-l4-m-n8',
              sectionHeading: 'Hospital Visitors',
              rawNoteText:
                'Visited daily by brother and two nephews from neighbouring town.',
              expectedDecision: 'omit',
              clinicalKeywords: ['nephews', 'neighbouring town'],
              triageRationale:
                'Social visitor logs are irrelevant to clinical handover.',
            },
            {
              id: 'o5-l4-m-n9',
              sectionHeading: 'Past Unrelated History',
              rawNoteText:
                'Left forearm Colles fracture aged 19; healed without deficit.',
              expectedDecision: 'omit',
              clinicalKeywords: ['colles fracture'],
              triageRationale:
                'Remote childhood/young-adult fracture has zero bearing on post-NSTEMI care.',
            },
            {
              id: 'o5-l4-m-n10',
              sectionHeading: 'Ward Housekeeping',
              rawNoteText:
                'Transferred from CCU bed 4 to cardiology step-down ward on Day 2.',
              expectedDecision: 'omit',
              clinicalKeywords: ['ccu bed 4'],
              triageRationale:
                'Internal bed transfers do not impact GP management.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'NSTEMI', expansion: 'non-ST-elevation myocardial infarction' },
            { shorthand: 'PCI / DES', expansion: 'percutaneous coronary intervention / drug-eluting stent' },
            { shorthand: 'LAD', expansion: 'left anterior descending artery' },
            { shorthand: 'DAPT', expansion: 'dual antiplatelet therapy' },
            { shorthand: 'LVEF', expansion: 'left ventricular ejection fraction' },
            { shorthand: 'OD / BD', expansion: 'once daily / twice daily (write in full in letters)' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Day 0 (Adm)', parameterLabel: 'hs-Troponin I', valueText: '842 ng/L (elevated — NSTEMI confirmed)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 1', parameterLabel: 'Coronary Angiography', valueText: '90% proximal LAD stenosis -> single DES deployed cleanly', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 2', parameterLabel: 'Echocardiogram', valueText: 'Preserved LVEF 54%; nil significant valve lesion', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 3 (D/C)', parameterLabel: 'Lipid / Renal Labs', valueText: 'LDL 3.9 mmol/L; eGFR 80 mL/min; K+ 4.4 mmol/L', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 3 (D/C)', parameterLabel: 'Discharge DAPT & Rx', valueText: 'Aspirin 75 mg lifelong + ticagrelor 90 mg BD x12/12; atorvastatin 80 mg; ramipril 2.5 mg; bisoprolol 2.5 mg', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 3 (D/C)', parameterLabel: 'Driving & Rehab Advice', valueText: 'No driving x1/52 (DVLA); cardiac rehab booked; GP U&Es/BP in 2/52', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 3 (D/C)', parameterLabel: 'Radial Puncture Site', valueText: 'Clean, dry, intact radial pulse; nil haematoma', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 3 (D/C)', parameterLabel: 'Discharge Temp / SpO2', valueText: 'Temp 36.6°C; SpO2 98% RA', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. Helen Brooks
General Practitioner
Oakwood Family Medical Practice
62 High Street

20 May 2026

Dear Dr. Brooks,

Re: Mr. Salman Shah, DOB: 27/03/1964

I am writing to hand over the ongoing community management of Mr. Salman Shah, who is being discharged home today following a four-day admission for a non-ST-elevation myocardial infarction (NSTEMI).

Mr. Shah presented with acute central chest pain and elevated troponin (420 ng/L). He underwent uncomplicated percutaneous coronary intervention with a drug-eluting stent to the proximal LAD. Pre-discharge echocardiography confirmed preserved systolic function (LVEF 52%), his radial access site is clean, and discharge observations were stable (BP 124/76 mmHg, HR 64 bpm).

His discharge regimen comprises lifelong aspirin 75 mg once daily, ticagrelor 90 mg twice daily for strictly 12 months, atorvastatin 80 mg nightly, bisoprolol 2.5 mg once daily, ramipril 2.5 mg once daily, and sublingual GTN spray as required, with no known drug allergies.

He has been enrolled in outpatient cardiac rehabilitation starting in three weeks and counselled regarding smoking cessation and temporary driving restrictions. I would be grateful if you could check renal function and potassium in two weeks before uptitrating ramipril and bisoprolol, and repeat a fasting lipid profile in three months targeting LDL below 1.4 mmol/L.

Yours sincerely,

Dr. Usman Siddiqui
Cardiology Registrar`,
          modelBodyWordCount: 181,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Total Hip Arthroplasty — District Nursing Discharge Handover',
          patientHeaderLine: 'Mrs. Margaret Collins, DOB: 16/06/1948 (77 years)',
          recipientNameAndTitle: 'The Team Leader, District Nursing Service',
          recipientAddressLines: [
            'Northbridge Community Health Hub',
            '14 Elm Tree Close',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the case notes below, write a discharge handover letter to the Team Leader, District Nursing Service, requesting post-operative home wound review, surgical staple removal, and DVT prophylaxis support for Mrs. Margaret Collins following right total hip arthroplasty.',
          expectedPurposeVerbsAndKeywords: [
            'hand over',
            'discharge',
            'district nursing',
            'total hip',
            'staple',
          ],
          caseNotes: [
            {
              id: 'o5-l4-n-n1',
              sectionHeading: 'Surgical Summary',
              rawNoteText:
                'Underwent elective right total hip arthroplasty (posterior approach) 4 days ago for severe osteoarthritis; uncomplicated recovery, haemoglobin 11.2 g/dL post-op.',
              expectedDecision: 'keep',
              clinicalKeywords: ['total hip arthroplasty', 'posterior approach', '4 days'],
              triageRationale:
                'Posterior approach directly dictates hip-dislocation precautions during home visits.',
            },
            {
              id: 'o5-l4-n-n2',
              sectionHeading: 'Wound & Staple Plan',
              rawNoteText:
                'Right lateral hip incision closed with 18 surgical staples; clean, dry, intact under waterproof film dressing; requires wound check in 48 hours and staple removal on Day 14 (30 May 2026).',
              expectedDecision: 'keep',
              clinicalKeywords: ['18 surgical staples', 'clean, dry', '30 may 2026'],
              triageRationale:
                'Exact wound baseline, closure count, and removal date are core District Nursing actions.',
            },
            {
              id: 'o5-l4-n-n3',
              sectionHeading: 'DVT Prophylaxis & Analgesia',
              rawNoteText:
                'Prescribed subcutaneous enoxaparin 40 mg once daily for 28 days total (24 doses remaining); patient has mild hand arthritis and needs daily administration/supervision plus anti-embolism stockings for 6 weeks; oral paracetamol 1 g four times daily as required.',
              expectedDecision: 'keep',
              clinicalKeywords: ['enoxaparin 40 mg', '24 doses', 'stockings', 'paracetamol'],
              triageRationale:
                'Hand arthritis makes independent self-injection unsafe; specifies exact remaining doses and stocking care.',
            },
            {
              id: 'o5-l4-n-n4',
              sectionHeading: 'Mobility & Hip Precautions',
              rawNoteText:
                'Mobilising safely indoors with wheeled Zimmer frame; strict posterior hip precautions for 6 weeks (no flexion > 90 degrees, no leg crossing); raised toilet seat installed at home.',
              expectedDecision: 'keep',
              clinicalKeywords: ['zimmer frame', '90 degrees', 'leg crossing'],
              triageRationale:
                'Home nurses must reinforce safe transfers and dislocation precautions.',
            },
            {
              id: 'o5-l4-n-n5',
              sectionHeading: 'Social Support & Allergies',
              rawNoteText:
                'Lives alone in ground-floor flat with key-safe access; neighbour checks in daily; allergic to tramadol (dizziness); orthopaedic outpatient review booked at 6 weeks.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['lives alone', 'tramadol', '6 weeks'],
              triageRationale:
                'Key-safe access, solo living, allergy, and clinic date complete safe domiciliary coordination.',
            },
            {
              id: 'o5-l4-n-n6',
              sectionHeading: 'Red-Flag Monitoring',
              rawNoteText:
                'Monitor for wound erythema, purulent discharge, fever, or unilateral calf swelling/tenderness.',
              expectedDecision: 'keep',
              clinicalKeywords: ['erythema', 'calf swelling'],
              triageRationale:
                'Defines community escalation criteria for SSI or DVT.',
            },
            {
              id: 'o5-l4-n-n7',
              sectionHeading: 'Pre-Op Routine Tests',
              rawNoteText:
                'Pre-operative ECG and chest X-ray three weeks ago were completely normal.',
              expectedDecision: 'omit',
              clinicalKeywords: ['chest x-ray', 'three weeks ago'],
              triageRationale:
                'Normal pre-operative screening does not guide post-op nursing visits.',
            },
            {
              id: 'o5-l4-n-n8',
              sectionHeading: 'Ward Meals & Sleep',
              rawNoteText:
                'Slept 7 hours nightly on ward and enjoyed hospital porridge each morning.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hospital porridge', 'slept 7 hours'],
              triageRationale:
                'Uneventful ward routines should be excluded.',
            },
            {
              id: 'o5-l4-n-n9',
              sectionHeading: 'Personal Hobbies',
              rawNoteText:
                'Enjoys crossword puzzles and feeds garden robins from her patio.',
              expectedDecision: 'omit',
              clinicalKeywords: ['crossword puzzles', 'garden robins'],
              triageRationale:
                'Non-clinical hobbies distract from nursing care instructions.',
            },
            {
              id: 'o5-l4-n-n10',
              sectionHeading: 'Theatre Logistics',
              rawNoteText:
                'Operation took 85 minutes in Theatre 3 under spinal anaesthetic.',
              expectedDecision: 'omit',
              clinicalKeywords: ['theatre 3', '85 minutes'],
              triageRationale:
                'Operating room number and duration have zero community relevance.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'THA', expansion: 'total hip arthroplasty' },
            { shorthand: 'VTE', expansion: 'venous thromboembolism' },
            { shorthand: 'SC / OD', expansion: 'subcutaneous / once daily' },
            { shorthand: 'PRN / QDS', expansion: 'as required / four times daily' },
            { shorthand: 'ROS', expansion: 'removal of staples/sutures' },
            { shorthand: 'OA', expansion: 'osteoarthritis' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '3/52 Pre-Op', parameterLabel: 'Pre-Assessment ECG / CXR', valueText: 'Normal sinus rhythm; clear lung fields', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 0 (Op)', parameterLabel: 'Surgery', valueText: 'Uncomplicated R posterior THA for OA; 18 skin staples', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 2', parameterLabel: 'Post-Op Hb', valueText: '11.4 g/dL (stable, nil transfusion needed)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'R Hip Wound', valueText: '18 staples clean, dry, intact; inspect < 48h, ROS Day 14 (30 May)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'VTE Prophylaxis', valueText: 'TED stockings x6/52 + SC enoxaparin 40 mg OD x24 remaining doses (needs nurse admin)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Analgesia & Allergy', valueText: 'Paracetamol 1 g QDS PRN; ALLERGY: tramadol', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Mobility & Precautions', valueText: 'Wheeled Zimmer indoors; strict posterior precautions (< 90 deg flexion, no leg crossing)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 4 (D/C)', parameterLabel: 'Discharge Obs', valueText: 'BP 132/76; HR 72; Temp 36.7°C; SpO2 98% RA', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `The Team Leader
District Nursing Service
Northbridge Community Health Hub
14 Elm Tree Close

20 May 2026

Dear Team Leader,

Re: Mrs. Margaret Collins, DOB: 16/06/1948

I am writing to hand over the post-operative home care of Mrs. Margaret Collins, who is being discharged today four days after an uncomplicated right total hip arthroplasty via a posterior approach for osteoarthritis.

Her right lateral hip wound is closed with 18 surgical staples and currently remains clean, dry, and intact under a waterproof dressing. She requires a wound inspection within 48 hours and surgical staple removal on Day 14 (30 May 2026), with ongoing monitoring for spreading erythema, discharge, or unilateral calf swelling.

For venous thromboembolism prophylaxis, Mrs. Collins must wear anti-embolism stockings for six weeks and complete 24 remaining daily doses of subcutaneous enoxaparin 40 mg. Because mild hand arthritis impairs safe self-injection, she requires daily nursing administration. Analgesia comprises oral paracetamol 1 g four times daily as required; please note an allergy to tramadol.

Mrs. Collins lives alone in a ground-floor flat with key-safe access, supported daily by a neighbour, and mobilises indoors with a wheeled Zimmer frame while observing strict posterior hip precautions (no flexion beyond 90 degrees or leg crossing) ahead of her six-week orthopaedic review.

Yours faithfully,

Nurse Maria Javed
Orthopaedic Ward Nurse`,
          modelBodyWordCount: 182,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Discharge Handover Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l4-r1',
          question:
            'In a post-PCI discharge letter to a GP, which detail prevents a potentially fatal complication?',
          options: [
            'Exact dual antiplatelet drugs, dosages, and mandatory 12-month duration',
            'Which CCU bed number the patient occupied on Day 1',
            'How much lunch the patient ate on Day 3',
            'Names of family visitors during admission',
          ],
          correctAnswer:
            'Exact dual antiplatelet drugs, dosages, and mandatory 12-month duration',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Medication reconciliation with exact stop dates is the single highest-impact safety item in discharge continuity.',
        },
        {
          id: 'o5-l4-r2',
          question:
            'How should a 4-day inpatient stay be structured inside a 190-word discharge letter?',
          options: [
            'Compressed into one concise summary paragraph rather than a Day 1 / Day 2 / Day 3 diary',
            'Written as four separate daily progress logs with every normal BP reading',
            'Copied as bullet points directly from nursing shift notes',
            'Placed in Paragraph 4 after hobbies and social history',
          ],
          correctAnswer:
            'Compressed into one concise summary paragraph rather than a Day 1 / Day 2 / Day 3 diary',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Synthesizing inpatient care frees word budget for discharge medications, functional precautions, and community follow-up dates.',
        },
        {
          id: 'o5-l4-r3',
          question:
            'Why must a District Nursing handover note that a hip-replacement patient has hand arthritis?',
          options: [
            'It explains why she needs daily nursing support to administer subcutaneous enoxaparin safely',
            'It is just polite background information',
            'It replaces the need to state the staple removal date',
            'It means she should stop anti-embolism stockings',
          ],
          correctAnswer:
            'It explains why she needs daily nursing support to administer subcutaneous enoxaparin safely',
          errorGenomeId: 'eg_oet_08_tense_shift_timeline',
          explanation:
            'Every retained clinical detail should directly justify a specific action by the receiving team.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L5 — Known-Case GP Update & Inter-Professional Information Letter
   * ======================================================================== */
  'o5-l5': {
    wardBriefing: {
      clinicalContextLabel: 'Known-Recipient Calibration — Zero Baseline Re-Dumping',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '38 min (5m Known-Case Subtraction + 40m Update Letter)',
      targetCriteria: ['Recipient Calibration', 'Conciseness & Clarity', 'Interval Changes Only'],
      cPlusPlateauTrap:
        'Re-explaining a patient’s 8-year baseline diagnosis, old 2019 diagnostic scans, and unchanged background history to the very GP or Hospice Nurse who originally referred and already knows the patient well.',
      gradeBPlusClinicalShift:
        'Check whether the recipient is a KNOWN clinician first. Omit baseline history they already hold, and spotlight strictly interval changes, new lab/symptom abnormalities, medication holds/titrations, and next review plans.',
      briefingAudioScript:
        'Welcome to Lesson 5. One of the sneakiest OET Writing traps is the known-recipient update letter. If you are updating the patient’s own GP or regular hospice nurse, they already know the patient’s baseline diagnosis from five years ago. Repeating that entire history wastes fifty words and lowers Conciseness and Clarity. Focus sharply on what changed today.',
      strategyMicroCheck: {
        question:
          'You are a Rheumatology registrar writing an interval update to Dr. Patel (the patient’s regular GP for 10 years) after holding methotrexate due to rising ALT (142 U/L). Which note MUST you omit?',
        trapOption:
          'Repeat ALT/FBC in 2 weeks and keep methotrexate paused pending hepatic review.',
        shiftOption:
          'Full 2018 diagnostic rheumatoid factor titres, initial 2018 hand X-rays, and lifelong residential address history.',
        explanation:
          'The patient’s long-standing GP already holds 2018 baseline diagnostics; they urgently need today’s transaminitis, methotrexate hold, and 2-week repeat blood plan.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l5',
          prerequisiteSkillLabel: 'Audience-Calibrated Formal Register',
        },
      ],
      urduBriefingGloss:
        'جب خط ایسے ڈاکٹر یا نرس کو لکھا جا رہا ہو جو مریض کو پہلے سے جانتا ہے تو برسوں پرانی تشخیص اور پرانے ٹیسٹ دہرانے سے گریز کریں۔ صرف نئی تبدیلی، تازہ لیب رپورٹ، اور اگلا لائحہ عمل لکھیں۔',
    },
    pragmaticShift: {
      title: 'Repeating Known Baseline Biography vs. Crisp Interval-Change Update',
      clinicalRationale:
        'Demonstrating awareness of shared clinical knowledge is a hallmark of Grade A Conciseness & Clarity and Genre & Style.',
      opdTrapSpecimen: {
        label: 'Known-History Re-Dumping (Conciseness <= 4/7)',
        quote:
          'As you know, Mrs. Latif was diagnosed with seropositive rheumatoid arthritis in 2018 with positive anti-CCP, joint stiffness in both wrists, and tried sulfasalazine in 2019 before starting methotrexate in 2020.',
        whyItLosesMarks:
          'Wastes 36 words lecturing the referring GP on their own patient’s 8-year history before mentioning today’s hepatotoxicity.',
      },
      patientCenteredModel: {
        label: 'Known-Recipient Interval Update (Grade A)',
        quote:
          'I am writing to update you following today’s rheumatology clinic review of Mrs. Shazia Latif, whose oral methotrexate has been temporarily withheld due to newly elevated liver transaminases.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Respects the GP’s existing knowledge, announces the urgent medication hold in Sentence 1, and focuses 100% on interval lab trends and interim flare cover.',
      },
      urduContrastiveNote:
        'معلوم معالج کو لکھتے وقت "جیسا کہ آپ جانتے ہیں" کہہ کر پرانی ہسٹری نہ دوہرائیں؛ براہِ راست آج کی تبدیلی اور اگلے ٹیسٹ بتائیں۔',
      keyTakeawayRule:
        'Known Recipient Rule: Cut known baseline diagnosis narratives; keep ONLY interval changes, new risks, dose adjustments, and shared monitoring dates.',
      verificationCheck: {
        question:
          'When updating a patient’s regular Hospice Nurse after titrating a subcutaneous syringe driver for breakthrough cancer pain, what should be OMITTED?',
        options: [
          'Detailed 2023 original oncology biopsy staging notes that the hospice team already holds on file',
          'Today’s increase in subcutaneous morphine from 30 mg to 45 mg over 24 hours and addition of haloperidol 1.5 mg',
          'Updated breakthrough subcutaneous dose (7.5 mg hourly as required) and tomorrow’s pain reassessment visit',
        ],
        correctAnswer:
          'Detailed 2023 original oncology biopsy staging notes that the hospice team already holds on file',
        explanation:
          'The hospice team already manages her known palliative diagnosis; they need exact new syringe-driver doses, breakthrough adjustments, and symptom response.',
      },
    },
    triageSprint: {
      title: 'Known-Recipient Subtraction Sprint',
      instruction:
        'Decide which items belong in an interval update to a KNOWN GP or Hospice Nurse versus known baseline history to omit.',
      categories: ['Keep (Interval Change / Action)', 'Omit (Already Known Baseline)'],
      items: [
        {
          id: 'o5-l5-t1',
          clinicalSnippet:
            'ALT rose sharply from 34 U/L to 142 U/L (over 3x ULN); methotrexate 15 mg weekly suspended immediately today.',
          contextTag: 'New Toxicity',
          correctCategory: 'Keep (Interval Change / Action)',
          criterionCode: 'Patient Safety',
          explanation:
            'New hepatotoxicity and medication suspension are the exact reason for today’s GP update.',
        },
        {
          id: 'o5-l5-t2',
          clinicalSnippet:
            'Original 2018 rheumatoid factor titre 180 IU/mL and 2018 bilateral wrist X-ray erosions.',
          contextTag: '8-Year Old Baseline',
          correctCategory: 'Omit (Already Known Baseline)',
          criterionCode: 'EG-OET-02',
          explanation:
            'The regular GP already holds the original 2018 diagnostic workup.',
        },
        {
          id: 'o5-l5-t3',
          clinicalSnippet:
            'Syringe driver increased from morphine 30 mg to 45 mg over 24 hours plus haloperidol 1.5 mg for nausea; breakthrough morphine updated to 7.5 mg SC.',
          contextTag: 'Pump Titration',
          correctCategory: 'Keep (Interval Change / Action)',
          criterionCode: 'Dosing Accuracy',
          explanation:
            'Exact 24-hour pump contents and PRN dose changes prevent dangerous administration discrepancies.',
        },
        {
          id: 'o5-l5-t4',
          clinicalSnippet:
            'Initial 2023 histological biopsy report confirming pancreatic adenocarcinoma and 2023 staging CT findings.',
          contextTag: 'Known Oncology File',
          correctCategory: 'Omit (Already Known Baseline)',
          criterionCode: 'EG-OET-02',
          explanation:
            'Already well documented in the hospice team’s active chart; omit from a titration update.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Known-Recipient Update — Methotrexate Hepatotoxicity vs. Palliative Pump Titration',
      instructions:
        'Tag out known baseline history during the 5-minute triage, then draft a sharp 180–200 body-word interval update letter.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Methotrexate Hepatotoxicity — Interval Update to Known GP',
          patientHeaderLine: 'Mrs. Shazia Latif, DOB: 08/01/1973 (53 years)',
          recipientNameAndTitle: 'Dr. Vikram Patel, General Practitioner',
          recipientAddressLines: [
            'Greenfield Surgery',
            '29 Manor Road',
          ],
          recipientAudience: 'known_clinician',
          letterGenre: 'known_recipient_update',
          writingTaskInstruction:
            'Using the case notes below, write an interval update letter to Mrs. Shazia Latif’s regular GP, Dr. Vikram Patel, informing him of her methotrexate suspension due to elevated liver enzymes and outlining shared blood monitoring and interim symptom cover.',
          expectedPurposeVerbsAndKeywords: [
            'update',
            'methotrexate',
            'liver',
            'transaminas',
            'alt',
          ],
          caseNotes: [
            {
              id: 'o5-l5-m-n1',
              sectionHeading: 'Interval Lab Abnormality',
              rawNoteText:
                'Routine DMARD monitoring today showed sharp rise in ALT to 142 U/L (baseline 34 U/L three months ago; > 3x upper limit of normal) and AST 116 U/L; bilirubin, albumin, and INR remain normal; FBC stable.',
              expectedDecision: 'keep',
              clinicalKeywords: ['alt', '142', 'ast 116', 'bilirubin'],
              triageRationale:
                'Quantifies acute transaminitis while reassuring GP that synthetic liver function remains intact.',
            },
            {
              id: 'o5-l5-m-n2',
              sectionHeading: 'Symptom & Trigger Assessment',
              rawNoteText:
                'Asymptomatic (no jaundice, pruritus, or abdominal pain); denies alcohol intake; recently self-medicated with over-the-counter ibuprofen 400 mg thrice daily for 10 days for shoulder strain.',
              expectedDecision: 'keep',
              clinicalKeywords: ['asymptomatic', 'ibuprofen', 'alcohol'],
              triageRationale:
                'Concurrent NSAID use likely precipitated hepatic irritation; patient advised to stop OTC NSAIDs.',
            },
            {
              id: 'o5-l5-m-n3',
              sectionHeading: 'Medication Changes Made Today',
              rawNoteText:
                'Temporarily withheld oral methotrexate 15 mg weekly; continued folic acid 5 mg once weekly; advised strict cessation of ibuprofen and paracetamol limit <= 2 g/day; prescribed short bridging oral prednisolone 10 mg once daily for 10 days if joint stiffness flares.',
              expectedDecision: 'keep',
              clinicalKeywords: ['withheld', 'methotrexate 15 mg', 'folic acid', 'prednisolone 10 mg'],
              triageRationale:
                'GP prescribing record must be updated immediately so repeat methotrexate is paused and bridging steroid is documented.',
            },
            {
              id: 'o5-l5-m-n4',
              sectionHeading: 'Workup Ordered Today',
              rawNoteText:
                'Viral hepatitis serology (HBV/HCV) and liver ultrasound requested from clinic to exclude alternative hepatic pathology.',
              expectedDecision: 'keep',
              clinicalKeywords: ['hepatitis', 'ultrasound'],
              triageRationale:
                'Prevents duplicate testing by clarifying what rheumatology has already ordered.',
            },
            {
              id: 'o5-l5-m-n5',
              sectionHeading: 'GP Shared-Care Request',
              rawNoteText:
                'Please pause automated repeat methotrexate prescriptions, arrange repeat LFTs in 2 weeks (copy to rheumatology), and review promptly if jaundice or worsening fatigue develops.',
              expectedDecision: 'keep',
              clinicalKeywords: ['repeat', '2 weeks', 'jaundice'],
              triageRationale:
                'Concrete safety action for the GP prior to her 4-week rheumatology review.',
            },
            {
              id: 'o5-l5-m-n6',
              sectionHeading: 'Clinic Follow-Up Plan',
              rawNoteText:
                'Booked back in rheumatology clinic in 4 weeks to consider re-challenging at reduced dose or switching to sulfasalazine once ALT normalises.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['4 weeks', 'sulfasalazine'],
              triageRationale:
                'Gives the GP clear sightline on long-term DMARD decision timeline.',
            },
            {
              id: 'o5-l5-m-n7',
              sectionHeading: 'Known 2018 Diagnostic Baseline',
              rawNoteText:
                'Diagnosed with seropositive rheumatoid arthritis in 2018 (RF 180 IU/mL, positive anti-CCP, bilateral MCP erosions on 2018 X-ray); managed jointly with Dr. Patel since diagnosis.',
              expectedDecision: 'omit',
              clinicalKeywords: ['rf 180', 'anti-ccp', '2018 x-ray'],
              triageRationale:
                'Regular GP already holds full 2018 diagnostic records—do not re-dump baseline serology.',
            },
            {
              id: 'o5-l5-m-n8',
              sectionHeading: 'Known Old Medication Trial',
              rawNoteText:
                'Discontinued hydroxychloroquine in 2019 due to mild rash before switching to methotrexate in 2020.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hydroxychloroquine in 2019'],
              triageRationale:
                'Historical 2019 switch is already known to the regular GP.',
            },
            {
              id: 'o5-l5-m-n9',
              sectionHeading: 'Known Social Background',
              rawNoteText:
                'Lives locally with husband; works part-time as a florist; drives own car.',
              expectedDecision: 'omit',
              clinicalKeywords: ['florist', 'drives own car'],
              triageRationale:
                'Already known social trivia with zero relevance to acute LFT monitoring.',
            },
            {
              id: 'o5-l5-m-n10',
              sectionHeading: 'Normal Unrelated Check',
              rawNoteText:
                'Recent bone density DEXA scan last year showed normal T-scores.',
              expectedDecision: 'omit',
              clinicalKeywords: ['dexa scan', 't-scores'],
              triageRationale:
                'Normal past DEXA scan does not affect hepatotoxicity follow-up.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'MTX', expansion: 'methotrexate' },
            { shorthand: 'LFTs', expansion: 'liver function tests' },
            { shorthand: 'ALT / AST', expansion: 'alanine / aspartate aminotransferase' },
            { shorthand: 'OTC', expansion: 'over-the-counter' },
            { shorthand: 'FBC / INR', expansion: 'full blood count / international normalised ratio' },
            { shorthand: 'TDS / OD', expansion: 'three times daily / once daily' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '3/12 ago', parameterLabel: 'ALT / AST (Baseline)', valueText: 'ALT 34 U/L; AST 28 U/L (normal on MTX 15 mg weekly)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '2/52 ago', parameterLabel: 'OTC NSAID Exposure', valueText: 'Self-medicated ibuprofen 400 mg TDS x10/7 for shoulder strain', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'ALT / AST (Current)', valueText: 'ALT 142 U/L (4x jump); AST 116 U/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Synthetic Liver / FBC', valueText: 'Bilirubin 12; Albumin 41; INR 1.0; FBC normal', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today', parameterLabel: 'Clinical Symptoms', valueText: 'Asymptomatic; nil jaundice; nil alcohol intake', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today', parameterLabel: 'Clinic Action Taken', valueText: 'MTX 15 mg suspended; folic acid 5 mg cont; optional prednisolone 10 mg OD x10/7; viral serology + liver USS ordered', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'GP Action', parameterLabel: 'Shared-Care Tasks', valueText: 'Pause automated MTX repeats; repeat LFTs in 2/52; urgent review if jaundice/fatigue', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '12/12 ago', parameterLabel: 'DEXA Bone Density', valueText: 'Normal lumbar/hip T-scores', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. Vikram Patel
General Practitioner
Greenfield Surgery
29 Manor Road

22 May 2026

Dear Dr. Patel,

Re: Mrs. Shazia Latif, DOB: 08/01/1973

I am writing to update you following today’s rheumatology review of Mrs. Shazia Latif, whose oral methotrexate has been temporarily withheld due to newly elevated liver transaminases.

Routine monitoring revealed a sharp rise in ALT to 142 U/L (from 34 U/L three months ago) and AST to 116 U/L, although bilirubin, albumin, INR, and full blood count remain normal. She is clinically asymptomatic without jaundice and denies alcohol use, though she recently took over-the-counter ibuprofen 400 mg three times daily for ten days for a shoulder strain.

Today I suspended oral methotrexate 15 mg weekly while continuing folic acid 5 mg weekly, advised complete cessation of ibuprofen, and provided optional bridging oral prednisolone 10 mg once daily for ten days should joint stiffness flare. I have also requested viral hepatitis serology and a liver ultrasound.

I would be grateful if you could pause automated repeat methotrexate prescriptions, arrange repeat liver function tests in two weeks copied to our clinic, and review her urgently if jaundice or worsening fatigue develops. I will reassess her in four weeks to consider dose reduction or switching to sulfasalazine.

Yours sincerely,

Dr. Tariq Aziz
Rheumatology Registrar`,
          modelBodyWordCount: 184,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Palliative Syringe-Driver Titration — Update to Known Hospice Nurse',
          patientHeaderLine: 'Mr. Peter Holloway, DOB: 12/10/1949 (76 years)',
          recipientNameAndTitle: 'Ms. Claire Donovan, Community Hospice Clinical Nurse Specialist',
          recipientAddressLines: [
            'St. Luke’s Community Palliative Team',
            '9 Willow Court',
          ],
          recipientAudience: 'known_clinician',
          letterGenre: 'known_recipient_update',
          writingTaskInstruction:
            'Using the case notes below, write an update letter to Mr. Peter Holloway’s regular Hospice Nurse, Ms. Claire Donovan, reporting today’s subcutaneous syringe-driver dose titration, breakthrough analgesia update, and next-day reassessment plan.',
          expectedPurposeVerbsAndKeywords: [
            'update',
            'syringe',
            'titration',
            'morphine',
            'pain',
          ],
          caseNotes: [
            {
              id: 'o5-l5-n-n1',
              sectionHeading: 'Interval Symptom Escalation',
              rawNoteText:
                'Over past 48 hours required 4 subcutaneous breakthrough doses of morphine 5 mg/day for worsening dull epigastric pain (pain score 7/10 at visit) plus mild intermittent nausea without vomiting.',
              expectedDecision: 'keep',
              clinicalKeywords: ['breakthrough', '7/10', 'epigastric pain', 'nausea'],
              triageRationale:
                'Four PRN doses in 24–48 hours directly justifies background opioid titration.',
            },
            {
              id: 'o5-l5-n-n2',
              sectionHeading: 'Syringe-Driver Dose Titration Today',
              rawNoteText:
                'Following palliative doctor prescription, increased 24-hour subcutaneous syringe driver from morphine sulfate 30 mg to 45 mg and added haloperidol 1.5 mg over 24 hours (diluted in water for injection).',
              expectedDecision: 'keep',
              clinicalKeywords: ['morphine sulfate', '45 mg', 'haloperidol 1.5 mg'],
              triageRationale:
                'Exact 24-hour drug additions and diluent prevent infusion errors at the next recharge.',
            },
            {
              id: 'o5-l5-n-n3',
              sectionHeading: 'Breakthrough & Bowel Regime Updates',
              rawNoteText:
                'Increased PRN breakthrough subcutaneous morphine to 7.5 mg every 1 to 2 hours as required; bowel opened 2 days ago (soft)—continued regular laxido one sachet twice daily; no opioid toxicity (alert, RR 14/min, no myoclonus).',
              expectedDecision: 'keep',
              clinicalKeywords: ['7.5 mg', 'laxido', 'opioid toxicity', 'rr 14'],
              triageRationale:
                'Ensures PRN dose matches 1/6th of new 24-hour total and confirms absence of opioid neurotoxicity.',
            },
            {
              id: 'o5-l5-n-n4',
              sectionHeading: 'Infusion Site & Family Check',
              rawNoteText:
                'Resited subcutaneous butterfly cannula cleanly to left upper chest (previous right abdomen site mildly pink, no induration); wife reassured and shown updated medication chart.',
              expectedDecision: 'keep',
              clinicalKeywords: ['left upper chest', 'cannula', 'wife'],
              triageRationale:
                'Documents active cannula location and confirms carer alignment.',
            },
            {
              id: 'o5-l5-n-n5',
              sectionHeading: 'Requested Hospice Follow-Up',
              rawNoteText:
                'Please reassess pain score, nausea control, and sedation tomorrow morning (23 May) at routine syringe-driver recharge, and review if more than 2 breakthrough doses are needed overnight.',
              expectedDecision: 'keep',
              clinicalKeywords: ['tomorrow', 'recharge', 'sedation'],
              triageRationale:
                'Establishes clear 24-hour titration safety review.',
            },
            {
              id: 'o5-l5-n-n6',
              sectionHeading: 'Stock Check',
              rawNoteText:
                'Home anticipatory box holds 4 days of morphine and haloperidol ampoules; GP alerted for fresh repeat supply by Monday.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['anticipatory', 'ampoules'],
              triageRationale:
                'Brief medication stock note avoids weekend supply shortages.',
            },
            {
              id: 'o5-l5-n-n7',
              sectionHeading: 'Known 2023 Oncology Diagnosis',
              rawNoteText:
                'Diagnosed with locally advanced pancreatic adenocarcinoma in November 2023 via EUS biopsy; completed 6 cycles of palliative FOLFIRINOX chemotherapy ending July 2024; known to hospice team since August 2024.',
              expectedDecision: 'omit',
              clinicalKeywords: ['eus biopsy', 'folfirinox', 'november 2023'],
              triageRationale:
                'Already fully known to his regular hospice CNS—repeating 2023 chemo history wastes word budget.',
            },
            {
              id: 'o5-l5-n-n8',
              sectionHeading: 'Known Social Background',
              rawNoteText:
                'Retired shipwright; lived in same terraced cottage for 42 years; three adult children live nearby.',
              expectedDecision: 'omit',
              clinicalKeywords: ['shipwright', 'terraced cottage', '42 years'],
              triageRationale:
                'Already known family background with no effect on today’s pump titration.',
            },
            {
              id: 'o5-l5-n-n9',
              sectionHeading: 'Known Advance Care Status',
              rawNoteText:
                'Preferred place of care documented as home since September 2024; DNACPR certificate already filed in yellow folder.',
              expectedDecision: 'omit',
              clinicalKeywords: ['september 2024', 'yellow folder'],
              triageRationale:
                'Unchanged 2024 administrative documentation already on the hospice team’s record.',
            },
            {
              id: 'o5-l5-n-n10',
              sectionHeading: 'Past Unrelated History',
              rawNoteText:
                'Benign left inguinal hernia repair in 2001.',
              expectedDecision: 'omit',
              clinicalKeywords: ['inguinal hernia repair'],
              triageRationale:
                'Irrelevant 25-year-old surgery.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'CSCI', expansion: 'continuous subcutaneous infusion (syringe driver)' },
            { shorthand: 'PRN', expansion: 'as required' },
            { shorthand: 'SC / 24h', expansion: 'subcutaneous / over 24 hours' },
            { shorthand: 'BT pain', expansion: 'breakthrough pain' },
            { shorthand: 'CNS', expansion: 'Clinical Nurse Specialist' },
            { shorthand: 'eGFR', expansion: 'estimated glomerular filtration rate' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '4/7 ago', parameterLabel: 'Previous CSCI Dose', valueText: 'Oxycodone 20 mg + metoclopramide 30 mg over 24h', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Past 48h', parameterLabel: 'Breakthrough Usage', valueText: '4x PRN SC oxycodone 5 mg doses/24h for escalating pain', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Updated CSCI Dose', valueText: 'Oxycodone increased to 30 mg/24h + haloperidol 1.5 mg/24h (nausea)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'PRN Breakthrough Order', valueText: 'SC oxycodone 5 mg q1h PRN; midazolam 2.5 mg PRN agitation', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Site & Bowel Care', valueText: 'Upper abdomen site rotated, clean/non-erythematous; laxatives cont', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today', parameterLabel: 'Family Support', valueText: 'Daughter trained on comfort care; calm, requesting reassurance visit', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today', parameterLabel: 'Routine Temp / SpO2', valueText: 'Temp 36.5°C; comfortable breathing at rest', clinicalSignificance: 'normal_omit' },
            { timestampLabel: '25y ago', parameterLabel: 'Past Surgery', valueText: 'Inguinal hernia repair (resolved)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Ms. Claire Donovan
Community Hospice Clinical Nurse Specialist
St. Luke’s Community Palliative Team
9 Willow Court

22 May 2026

Dear Ms. Donovan,

Re: Mr. Peter Holloway, DOB: 12/10/1949

I am writing to update you regarding today’s subcutaneous syringe-driver titration for Mr. Peter Holloway following escalating breakthrough pain and mild nausea.

Over the past 48 hours, Mr. Holloway required four subcutaneous breakthrough doses of morphine 5 mg daily for worsening epigastric pain (rated 7/10 today) alongside intermittent nausea without vomiting. Encouragingly, he showed no signs of opioid toxicity, remaining alert with respiratory rate 14/min and no myoclonus.

Following palliative medical review, I increased his 24-hour subcutaneous syringe driver from morphine sulfate 30 mg to 45 mg and added haloperidol 1.5 mg diluted in water for injection. His breakthrough subcutaneous morphine dose was correspondingly adjusted to 7.5 mg every one to two hours as required, while regular laxido continues twice daily with satisfactory bowel function.

I resited the subcutaneous cannula cleanly to his left upper chest after mild redness at the previous abdominal site, updated the home chart with his wife, and confirmed four days of anticipatory ampoule stock.

Please reassess pain, nausea, and sedation at tomorrow’s syringe-driver recharge, or earlier if more than two breakthrough doses are required overnight.

Yours sincerely,

Nurse Hina Qadir
District Palliative Care Nurse`,
          modelBodyWordCount: 180,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Known-Recipient Calibration Recall',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l5-r1',
          question:
            'When writing an update letter to a patient’s regular GP who already knows the diagnosis, what is the biggest OET Conciseness trap?',
          options: [
            'Re-dumping old baseline diagnostic history instead of focusing on interval changes and new actions',
            'Including today’s abnormal ALT value',
            'Stating that methotrexate was suspended today',
            'Requesting repeat LFTs in 2 weeks',
          ],
          correctAnswer:
            'Re-dumping old baseline diagnostic history instead of focusing on interval changes and new actions',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Known-recipient letters test whether you adjust content to what the reader ALREADY knows.',
        },
        {
          id: 'o5-l5-r2',
          question:
            'In a syringe-driver titration update, why must the breakthrough PRN dose also be updated alongside the 24-hour infusion?',
          options: [
            'Breakthrough opioid dosing scales proportionally (typically 1/6th) to the new 24-hour background total',
            'PRN doses never change once initially prescribed',
            'Only to mention more numbers in the letter',
            'Because haloperidol replaces breakthrough morphine',
          ],
          correctAnswer:
            'Breakthrough opioid dosing scales proportionally (typically 1/6th) to the new 24-hour background total',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'Communicating both the 24-hour continuous dose (45 mg) and proportional breakthrough dose (7.5 mg) ensures safe palliative continuity.',
        },
        {
          id: 'o5-l5-r3',
          question:
            'Why should a rheumatology update inform the GP that hepatitis serology and liver ultrasound were already ordered from clinic?',
          options: [
            'To prevent unnecessary duplicate ordering and clarify responsibility boundaries',
            'So the GP orders the same ultrasound twice',
            'Because OET requires listing every hospital test ever performed',
            'To avoid stating a 2-week repeat LFT plan',
          ],
          correctAnswer:
            'To prevent unnecessary duplicate ordering and clarify responsibility boundaries',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Explicitly separating hospital-ordered diagnostics from GP shared-care bloods demonstrates high clinical precision.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L6 — Patient / Carer Lay Advice Letter (Zero Jargon Register Shift)
   * ======================================================================== */
  'o5-l6': {
    wardBriefing: {
      clinicalContextLabel: 'Patient & Carer Lay Advice Letter — Zero Biomedical Jargon',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '38 min (5m Lay-Register Triage + 40m Family Advice Letter)',
      targetCriteria: ['Genre & Style (0–7)', 'Zero Jargon Leakage', 'Supportive Non-Authoritarian Tone'],
      cPlusPlateauTrap:
        'Copying medical Latin/Greek directly from clinical notes ("pyrexia", "antipyretic", "bronchospasm", "prn", "b.d.") or issuing harsh orders ("You must never miss a dose!") in a letter written directly to anxious parents or carers—capping Genre & Style at 4/7.',
      gradeBPlusClinicalShift:
        'Translate every clinical term into clear, reassuring everyday English ("high fever", "fever-reducing medicine", "twice daily") and frame safety steps warmly using supportive collaborative language ("Please remember to...", "It helps to...").',
      briefingAudioScript:
        'Welcome to Lesson 6. Occasionally OET Writing asks you to write directly to a patient, parent, or carer rather than another clinician. This requires an instant register switch. Strip out every Latin abbreviation and biomedical term, reassure the family warmly, and explain step-by-step home care and emergency red flags in plain everyday English.',
      strategyMicroCheck: {
        question:
          'You are writing a home-safety advice letter to parents after their 2-year-old son experienced a simple febrile seizure. Which sentence earns Genre & Style 7/7?',
        trapOption:
          'You must administer antipyretic analgesia prn for pyrexia above 38.5°C and observe for post-ictal lethargy or cyanosis.',
        shiftOption:
          'If your son develops a high temperature, you can offer weight-based children’s paracetamol to keep him comfortable, and call an ambulance immediately if any shaking lasts longer than five minutes.',
        explanation:
          'Replaces "antipyretic", "prn", "pyrexia", and "You must" with calm, actionable plain English any frightened parent can follow at 2 a.m.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u9',
          coreLessonId: 'u9-l5',
          prerequisiteSkillLabel: 'Warm Supportive Written Tone',
        },
      ],
      urduBriefingGloss:
        'مریض یا والدین کے نام خط میں مشکل طبی اصطلاحات (جیسے pyrexia، dyspnoea، prn) اور سخت حکمیہ لہجہ (You must) ہرگز استعمال نہ کریں۔ سادہ، ہمدردانہ، اور واضح گھریلو ہدایات لکھیں۔',
    },
    pragmaticShift: {
      title: 'Clinical Jargon & Authoritarian Orders vs. Warm Plain-English Coaching',
      clinicalRationale:
        'Parents and carers reading discharge advice under stress misunderstand Latin abbreviations and withdraw from scolding imperatives. Plain language directly improves safe medication adherence.',
      opdTrapSpecimen: {
        label: 'Jargon-Heavy Directive Tone (Genre & Style <= 4/7)',
        quote:
          'Your child suffered a febrile convulsion with pyrexia and post-ictal somnolence. You must give paracetamol q.d.s. and do not fail to attend follow-up.',
        whyItLosesMarks:
          'Leaks four biomedical/Latin terms and uses scolding imperatives ("You must", "do not fail to") inappropriate for a worried family.',
      },
      patientCenteredModel: {
        label: 'Reassuring Lay-Register Model (Genre & Style 7/7)',
        quote:
          'Seeing your little boy shake during a high fever is deeply frightening, yet simple fever-triggered fits in toddlers are common and rarely cause lasting harm.',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Validates parental fear warmly, translates pathology into crystal-clear everyday words, and sets up calm home-care instructions.',
      },
      urduContrastiveNote:
        'والدین یا تیماردار کو پہلے تسلی دیں، پھر مشکل انگریزی طبی الفاظ کا آسان متبادل لکھیں تاکہ وہ گھبراہٹ میں بھی دوا اور ایمرجنسی کی علامات بخوبی سمجھ سکیں۔',
      keyTakeawayRule:
        'Lay Letter Law: Zero biomedical jargon, zero Latin abbreviations (b.d./prn), zero "You must" commands—use warm, reassuring plain English.',
      verificationCheck: {
        question:
          'How should "inhaled corticosteroid prophylaxis b.d. via spacer + SABA prn for bronchospasm" be written in a carer advice letter?',
        options: [
          'Use the daily brown preventer inhaler through the spacer morning and evening, and use the blue reliever inhaler whenever tight breathing or wheezing starts',
          'Administer ICS prophylaxis b.d. and SABA prn during acute bronchospasm episodes',
          'You must obey the corticosteroid protocol twice daily without fail',
        ],
        correctAnswer:
          'Use the daily brown preventer inhaler through the spacer morning and evening, and use the blue reliever inhaler whenever tight breathing or wheezing starts',
        explanation:
          'Everyday inhaler colours, roles (preventer vs. reliever), and plain frequency ("morning and evening") maximize real-world carer safety.',
      },
    },
    triageSprint: {
      title: 'Lay-Letter Register & Jargon Detector',
      instruction:
        'Classify each draft sentence as Warm Lay English or Jargon / Authoritarian Trap.',
      categories: ['Warm Plain Lay English', 'Jargon / Authoritarian Trap'],
      items: [
        {
          id: 'o5-l6-t1',
          clinicalSnippet:
            'If a fever fit happens again, gently place your son on his side on a soft flat surface, time the episode, and avoid putting anything in his mouth.',
          contextTag: 'Parent Safety',
          correctCategory: 'Warm Plain Lay English',
          criterionCode: 'Genre & Style',
          explanation:
            'Actionable, calm, completely free of clinical jargon.',
        },
        {
          id: 'o5-l6-t2',
          clinicalSnippet:
            'You must strictly monitor for febrile convulsion recurrence, pyrexia, or post-ictal cyanosis and give antipyretic analgesia prn.',
          contextTag: 'Jargon Leak',
          correctCategory: 'Jargon / Authoritarian Trap',
          criterionCode: 'EG-OET-01 / EG-OET-04',
          explanation:
            'Combines five forbidden biomedical terms with authoritarian "You must".',
        },
        {
          id: 'o5-l6-t3',
          clinicalSnippet:
            'Please encourage your child to rinse his mouth and spit out the water after using the daily brown preventer puffer to keep his throat comfortable.',
          contextTag: 'Asthma Carer',
          correctCategory: 'Warm Plain Lay English',
          criterionCode: 'Genre & Style',
          explanation:
            'Explains spacer hygiene gently and gives the practical reason without jargon like "oropharyngeal candidiasis".',
        },
        {
          id: 'o5-l6-t4',
          clinicalSnippet:
            'Do not fail to use the bronchodilator b.d. if nocturnal dyspnoea and wheeze persist.',
          contextTag: 'Latin & Tone Trap',
          correctCategory: 'Jargon / Authoritarian Trap',
          criterionCode: 'EG-OET-01',
          explanation:
            'Uses authoritarian phrasing ("Do not fail to") alongside "b.d." and "dyspnoea".',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Lay Patient/Carer Advice Studio — Paediatric Fever Fit vs. Asthma Spacer Plan',
      instructions:
        'Triage the family care notes first, then draft a warm, jargon-free 180–200 body-word home-safety letter (avoiding Latin abbreviations and harsh imperatives).',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Simple Febrile Seizure — Home-Safety Advice Letter to Parents',
          patientHeaderLine: 'Master Zain Ahmed, aged 2 years (Weight: 12 kg)',
          recipientNameAndTitle: 'Mr. and Mrs. Bilal Ahmed',
          recipientAddressLines: [
            '17 Cedar Avenue',
            'Brookfield',
          ],
          recipientAudience: 'lay_patient_or_carer',
          letterGenre: 'lay_patient_carer_advice',
          writingTaskInstruction:
            'Using the case notes below, write a reassuring home-care advice letter directly to Zain’s parents, Mr. and Mrs. Bilal Ahmed, following his discharge from hospital after a brief simple fever-triggered fit. Use clear, warm everyday language with zero medical jargon.',
          expectedPurposeVerbsAndKeywords: [
            'discharge',
            'advice',
            'fever',
            'fit',
            'safe',
          ],
          forbiddenJargonForLayLetter: [
            'febrile convulsion',
            'pyrexia',
            'antipyretic',
            'post-ictal',
            'prophylaxis',
            'cyanosis',
            'tachycardia',
            'analgesia',
            'prn',
            'b.d.',
            'q.d.s.',
          ],
          caseNotes: [
            {
              id: 'o5-l6-m-n1',
              sectionHeading: 'Reassurance About Diagnosis',
              rawNoteText:
                '2-minute generalized shaking episode during ear infection fever (39.1°C); examined fully and recovered brightly; simple fever-triggered fits in toddlers are common and do not cause brain damage or epilepsy.',
              expectedDecision: 'keep',
              clinicalKeywords: ['ear infection', 'common', 'brain damage'],
              triageRationale:
                'Directly addresses the parents’ biggest unspoken terror (permanent brain injury).',
            },
            {
              id: 'o5-l6-m-n2',
              sectionHeading: 'First-Aid Steps If Another Fit Happens',
              rawNoteText:
                'Stay calm, gently place Zain on his side on a soft flat surface, move hard objects away, note the exact start time, and never place anything in his mouth or restrain his movements.',
              expectedDecision: 'keep',
              clinicalKeywords: ['on his side', 'time', 'mouth'],
              triageRationale:
                'Concrete safe first-aid steps protect airway and prevent injury if a recurrence occurs.',
            },
            {
              id: 'o5-l6-m-n3',
              sectionHeading: 'When to Call an Ambulance Urgently',
              rawNoteText:
                'Call emergency services straight away if shaking lasts longer than 5 minutes, he struggles to breathe or turns pale/blue, another fit occurs within 24 hours, or he becomes unusually drowsy or develops a stiff neck or non-blanching rash.',
              expectedDecision: 'keep',
              clinicalKeywords: ['5 minutes', 'ambulance', 'drowsy', 'rash'],
              triageRationale:
                'Unambiguous emergency red flags ensure safe home safety-netting.',
            },
            {
              id: 'o5-l6-m-n4',
              sectionHeading: 'Comfort & Fever Care at Home',
              rawNoteText:
                'Offer frequent small sips of water or milk, dress in light cotton clothing (avoid cold baths or ice sponging), and offer children’s liquid paracetamol 180 mg (7.5 mL of 120 mg/5 mL syrup) every 4 to 6 hours if uncomfortable—max 4 doses in 24 hours; note medicine eases discomfort rather than preventing fits.',
              expectedDecision: 'keep',
              clinicalKeywords: ['paracetamol', 'light', 'cold baths', '4 doses'],
              triageRationale:
                'Corrects common parental myths (cold-water sponging) and gives safe weight-matched comfort dosing.',
            },
            {
              id: 'o5-l6-m-n5',
              sectionHeading: 'Ear Infection Follow-Up',
              rawNoteText:
                'Complete the 5-day liquid amoxicillin course prescribed for his middle-ear infection and book a routine check with your family doctor in 2 to 3 days.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['amoxicillin', 'family doctor'],
              triageRationale:
                'Ensures underlying infection resolves cleanly.',
            },
            {
              id: 'o5-l6-m-n6',
              sectionHeading: 'Supportive Tone',
              rawNoteText:
                'Parents were visibly tearful in ED; invite them to contact clinic if any questions arise.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['frightening', 'questions'],
              triageRationale:
                'Empathetic closing builds parental confidence.',
            },
            {
              id: 'o5-l6-m-n7',
              sectionHeading: 'Normal Ward Labs & Codes',
              rawNoteText:
                'Capillary blood glucose 5.4 mmol/L, venous bicarbonate 22 mmol/L, normal urine dipstick, ICD-10 R56.0 logged.',
              expectedDecision: 'omit',
              clinicalKeywords: ['icd-10', 'venous bicarbonate', 'capillary blood glucose'],
              triageRationale:
                'Technical lab biochemistry and billing codes confuse lay parents—omit.',
            },
            {
              id: 'o5-l6-m-n8',
              sectionHeading: 'Hospital Administrative Detail',
              rawNoteText:
                'Observed in Paediatric Assessment Bay 3 from 14:10 until 18:45; ward nurse handover completed.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bay 3', '14:10'],
              triageRationale:
                'Internal bed bay numbers have zero home-care value.',
            },
            {
              id: 'o5-l6-m-n9',
              sectionHeading: 'Birth History',
              rawNoteText:
                'Born at 39 weeks weighing 3.3 kg; normal 12-month health visitor developmental screen.',
              expectedDecision: 'omit',
              clinicalKeywords: ['3.3 kg', '39 weeks'],
              triageRationale:
                'Parents already know their child’s birth weight.',
            },
            {
              id: 'o5-l6-m-n10',
              sectionHeading: 'Unrelated Note',
              rawNoteText:
                'Older sister attends local nursery school nearby.',
              expectedDecision: 'omit',
              clinicalKeywords: ['nursery school'],
              triageRationale:
                'Irrelevant household detail.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'URTI', expansion: 'upper respiratory tract infection (viral cold)' },
            { shorthand: 'Temp', expansion: 'body temperature' },
            { shorthand: 'PRN', expansion: 'as needed (never use PRN in parent letters)' },
            { shorthand: 'ED', expansion: 'Emergency Department' },
            { shorthand: 'OBS', expansion: 'vital-sign observations' },
            { shorthand: 'NKDA', expansion: 'no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'ED Arrival', parameterLabel: 'Event Duration', valueText: '2-min generalized febrile fit at home; resolved spontaneously', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'ED Arrival', parameterLabel: 'Temperature', valueText: '39.4°C (viral cold/ear focus); nil meningitis red flags', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'ED +2h', parameterLabel: 'Post-Paracetamol Obs', valueText: 'Temp 37.8°C; alert, drinking fluids, playful', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'ED +4h', parameterLabel: 'Discharge Obs', valueText: 'Temp 37.4°C; HR 116; SpO2 99% RA; normal neuro exam', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Discharge Plan', parameterLabel: 'Home Fever Comfort', valueText: 'Liquid paracetamol or ibuprofen for comfort; light clothing; extra fluids (no cold baths)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge Plan', parameterLabel: 'First-Aid & 999 Rules', valueText: 'Recovery position; time fit; call ambulance if > 5 min, breathing trouble, or non-blanching rash', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'ED Lab', parameterLabel: 'Capillary Glucose', valueText: '5.2 mmol/L (normal — omit raw number in lay letter)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'ED Admin', parameterLabel: 'Triage Cubicle', valueText: 'Paediatric ED Bay 2 (omit)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Mr. and Mrs. Bilal Ahmed
17 Cedar Avenue
Brookfield

24 May 2026

Dear Mr. and Mrs. Ahmed,

I am writing to provide clear home-care advice following Zain’s hospital discharge today after his brief fever-triggered fit caused by a mild ear infection.

Watching your little boy shake during a high fever is deeply frightening, so I want to reassure you first that simple fever fits are common in toddlers and do not cause brain damage or long-term epilepsy. Zain recovered brightly and looks well.

At home, please dress Zain in light cotton clothing, offer regular small drinks, and avoid cold baths or sponging. If he seems uncomfortable, children’s liquid paracetamol 180 mg may be given every four to six hours (maximum four doses in 24 hours), remembering it improves comfort rather than preventing future fits. Please also finish his five-day liquid amoxicillin course and arrange a routine family doctor check within three days.

If another fit ever occurs, gently place Zain on his side on a soft flat surface, note the start time, and keep everything out of his mouth. Please call an ambulance immediately if shaking lasts over 5 minutes, he struggles to breathe, becomes unusually drowsy, or develops a new rash.

Please reach out if any questions arise.

Yours sincerely,

Dr. Hannah Malik
Paediatric Registrar`,
          modelBodyWordCount: 192,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Asthma Spacer & Home Action Plan — Discharge Advice Letter to Carer',
          patientHeaderLine: 'Master Daniyal Raza, aged 7 years',
          recipientNameAndTitle: 'Mrs. Samina Raza (Mother & Carer)',
          recipientAddressLines: [
            '54 Birchwood Lane',
            'Oakridge',
          ],
          recipientAudience: 'lay_patient_or_carer',
          letterGenre: 'lay_patient_carer_advice',
          writingTaskInstruction:
            'Using the case notes below, write a clear, supportive home-care advice letter to Mrs. Samina Raza explaining Daniyal’s post-discharge asthma spacer routine, daily preventer use, and emergency warning signs in plain everyday English with zero medical jargon.',
          expectedPurposeVerbsAndKeywords: [
            'discharge',
            'advice',
            'asthma',
            'spacer',
            'inhaler',
          ],
          forbiddenJargonForLayLetter: [
            'bronchospasm',
            'dyspnoea',
            'dyspnea',
            'inhalation corticosteroid',
            'prophylaxis',
            'hypoxia',
            'tachycardia',
            'saba',
            'ics',
            'prn',
            'b.d.',
            'exacerbation',
          ],
          caseNotes: [
            {
              id: 'o5-l6-n-n1',
              sectionHeading: 'Purpose & Discharge Reassurance',
              rawNoteText:
                'Discharged today after overnight observation for a sudden asthma flare; breathing settled nicely and he is safe to recover at home with a simple written Asthma Action Plan.',
              expectedDecision: 'keep',
              clinicalKeywords: ['asthma', 'action plan', 'recover'],
              triageRationale:
                'Warmly anchors the purpose of the letter and reassures the mother.',
            },
            {
              id: 'o5-l6-n-n2',
              sectionHeading: 'Daily Preventer Routine',
              rawNoteText:
                'Use the daily brown preventer puffer (1 puff morning and evening) through his clear plastic spacer every single day, even when Daniyal feels completely well; ask him to rinse his mouth and spit water afterwards to prevent a sore throat.',
              expectedDecision: 'keep',
              clinicalKeywords: ['brown preventer', 'morning and evening', 'rinse his mouth'],
              triageRationale:
                'Prevents the #1 relapse error (stopping the preventer once symptoms fade).',
            },
            {
              id: 'o5-l6-n-n3',
              sectionHeading: 'Spacer Technique & Blue Reliever',
              rawNoteText:
                'Always shake the puffer before each spray, fire one puff at a time into the spacer, and ask Daniyal to take five slow deep breaths; give the blue reliever puffer whenever coughing, wheezing, or tight chest symptoms appear (and finish the remaining 2 days of morning steroid liquid).',
              expectedDecision: 'keep',
              clinicalKeywords: ['one puff at a time', 'five slow', 'blue reliever', 'steroid'],
              triageRationale:
                'Ensures effective lung delivery rather than wasted spray in the throat.',
            },
            {
              id: 'o5-l6-n-n4',
              sectionHeading: 'Spacer Care & Triggers',
              rawNoteText:
                'Wash the plastic spacer monthly in warm soapy water and let it air-dry without towel wiping (to prevent static clinging); keep home smoke-free and share a spare blue puffer with his school nurse.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['air-dry', 'smoke-free', 'school'],
              triageRationale:
                'Simple practical tips reduce static medicine loss and prevent school emergencies.',
            },
            {
              id: 'o5-l6-n-n5',
              sectionHeading: 'Emergency Warning Signs',
              rawNoteText:
                'Call an ambulance immediately if Daniyal cannot finish full sentences, his tummy or ribs pull in hard with each breath, his lips look pale or blue, or the blue reliever does not ease symptoms within four hours.',
              expectedDecision: 'keep',
              clinicalKeywords: ['ambulance', 'full sentences', 'ribs', 'four hours'],
              triageRationale:
                'Clear visual warning signs empower the carer to act without delay.',
            },
            {
              id: 'o5-l6-n-n6',
              sectionHeading: 'GP Follow-Up',
              rawNoteText:
                'Book a check-up with your family doctor or asthma nurse within 48 hours to review his breathing and inhaler technique.',
              expectedDecision: 'keep',
              clinicalKeywords: ['48 hours', 'family doctor'],
              triageRationale:
                'Post-discharge 48-hour asthma review is mandatory national safety guidance.',
            },
            {
              id: 'o5-l6-n-n7',
              sectionHeading: 'Hospital Spirometry & Blood Gas',
              rawNoteText:
                'Admission capillary pH 7.41, PEFR 68% predicted rising to 92% predicted pre-discharge.',
              expectedDecision: 'omit',
              clinicalKeywords: ['capillary ph', 'pefr 68%'],
              triageRationale:
                'Raw pulmonary physiology indices belong in clinician letters, not carer letters.',
            },
            {
              id: 'o5-l6-n-n8',
              sectionHeading: 'Ward Documentation',
              rawNoteText:
                'Admitted via Paediatric ED cubicle 5; discharged by Ward 4B evening shift team.',
              expectedDecision: 'omit',
              clinicalKeywords: ['cubicle 5', 'ward 4b'],
              triageRationale:
                'Internal hospital logistics add zero value to the parent.',
            },
            {
              id: 'o5-l6-n-n9',
              sectionHeading: 'Hobbies',
              rawNoteText:
                'Loves drawing dinosaurs and playing football in Year 3.',
              expectedDecision: 'omit',
              clinicalKeywords: ['drawing dinosaurs', 'year 3'],
              triageRationale:
                'Unnecessary personal trivia.',
            },
            {
              id: 'o5-l6-n-n10',
              sectionHeading: 'Past Minor Illness',
              rawNoteText:
                'Had mild hand-foot-and-mouth viral rash at age 3.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hand-foot-and-mouth'],
              triageRationale:
                'Unrelated past toddler illness.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'PEFR', expansion: 'peak expiratory flow rate (omit raw % in lay letter)' },
            { shorthand: 'SABA', expansion: 'short-acting reliever (blue inhaler)' },
            { shorthand: 'ICS', expansion: 'inhaled preventer steroid (brown inhaler)' },
            { shorthand: 'BD', expansion: 'morning and evening (avoid Latin BD in carer letters)' },
            { shorthand: 'PRN', expansion: 'whenever needed (avoid PRN in carer letters)' },
            { shorthand: 'GP', expansion: 'family doctor / General Practitioner' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Admission', parameterLabel: 'Capillary pH / PEFR', valueText: 'pH 7.41; PEFR 68% predicted (omit raw lab values in carer letter)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 2 (D/C)', parameterLabel: 'Pre-Discharge PEFR', valueText: '92% predicted; chest clear, breathing settled', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Discharge Rx', parameterLabel: 'Brown Preventer', valueText: '1 puff via spacer morning & evening daily + rinse and spit', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge Rx', parameterLabel: 'Oral Steroid Liquid', valueText: 'Finish final 2 morning doses as prescribed', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge Rx', parameterLabel: 'Blue Reliever + Spacer', valueText: 'Shake, 1 puff at a time, 5 slow breaths; wash spacer monthly in warm soapy water', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Home Safety', parameterLabel: 'Environment & School', valueText: 'Keep home smoke-free; give spare blue inhaler to school', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Follow-Up', parameterLabel: 'GP & Emergency Signs', valueText: 'Family doctor review within 48h; ambulance if unable to finish sentences, ribs pulling in, or blue inhaler < 4h', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Ward Admin', parameterLabel: 'Bed / Shift Log', valueText: 'Ward 4B evening shift discharge (omit)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Mrs. Samina Raza
54 Birchwood Lane
Oakridge

24 May 2026

Dear Mrs. Raza,

I am writing to share clear home-care advice and Daniyal’s asthma spacer plan following his hospital discharge today. His breathing has settled nicely, and he is ready to recover safely at home.

To keep his airways calm, please give Daniyal one puff of his brown preventer inhaler through the clear spacer every morning and evening, even on days when he feels completely well. Encouraging him to rinse his mouth and spit out the water afterwards helps avoid a sore throat. Please also finish the final two morning doses of his prescribed steroid liquid.

Whenever coughing, wheezing, or a tight chest appears, give his blue reliever inhaler through the spacer: shake the puffer, release one puff at a time, and let him take five slow breaths. Washing the spacer monthly in warm soapy water and letting it air-dry keeps it working well. Keeping your home smoke-free and giving a spare blue inhaler to his school will also help.

Please arrange a check-up with your family doctor within 48 hours. Call an ambulance straight away if Daniyal cannot finish full sentences, his ribs pull in hard, or his blue inhaler fails to last four hours.

Yours sincerely,

Nurse Farah Naz
Paediatric Respiratory Nurse`,
          modelBodyWordCount: 193,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Lay-Register Shift Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l6-r1',
          question:
            'Using two or more biomedical jargon terms (e.g., "pyrexia", "antipyretic", "prn") in a letter to a parent caps which OET criterion?',
          options: [
            'Genre & Style (capped at 4/7)',
            'Only Purpose',
            'Only word count',
            'None—doctors should always use Latin terminology',
          ],
          correctAnswer: 'Genre & Style (capped at 4/7)',
          errorGenomeId: 'eg_oet_01_jargon_leakage',
          explanation:
            'Genre & Style directly assesses whether register and vocabulary match the specific recipient.',
        },
        {
          id: 'o5-l6-r2',
          question:
            'Why should "You must not fail to rinse his mouth!" be rewritten in a carer advice letter?',
          options: [
            'Authoritarian imperatives undermine warmth and patient partnership; collaborative phrasing improves adherence',
            'Because rinsing the mouth is clinically unimportant',
            'Because carer letters must be written in passive voice only',
            'Because "rinse" is medical jargon',
          ],
          correctAnswer:
            'Authoritarian imperatives undermine warmth and patient partnership; collaborative phrasing improves adherence',
          errorGenomeId: 'eg_oet_04_direct_imperative_advice',
          explanation:
            'Warm, empowering phrasing ("Encouraging him to rinse his mouth helps avoid a sore throat") achieves Grade A Genre & Style.',
        },
        {
          id: 'o5-l6-r3',
          question:
            'Which clinical detail should be OMITTED when writing a paediatric discharge advice letter to parents?',
          options: [
            'Internal ward bay numbers, ICD-10 billing codes, and venous bicarbonate lab figures',
            'Clear ambulance red-flag signs (e.g., fit lasting over 5 minutes)',
            'Exact liquid paracetamol weight-matched comfort dosing',
            'Family doctor follow-up timeframe',
          ],
          correctAnswer:
            'Internal ward bay numbers, ICD-10 billing codes, and venous bicarbonate lab figures',
          errorGenomeId: 'eg_oet_01_jargon_leakage',
          explanation:
            'Technical lab chemistry and billing codes confuse lay families and detract from life-saving home instructions.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L7 — Clinical Timeline Tenses & Nominalization Compression
   * ======================================================================== */
  'o5-l7': {
    wardBriefing: {
      clinicalContextLabel: 'Clinical Timeline Aspect Control & Concise Nominalization',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '36 min (5m Timeline Triage + 40m Tight-Prose Drafting)',
      targetCriteria: ['Language (0–7)', 'Clinical Tense Control', 'Concise Nominalization'],
      cPlusPlateauTrap:
        'Using South Asian continuous-tense transfer ("is having palpitations since six weeks", "has been diagnosed in 2023", "was taking carbimazole since two years") and wordy clause repetition—capping Language at 4/7.',
      gradeBPlusClinicalShift:
        'Lock in the 3-Tense Clinical Timeline Matrix: Past Simple for completed dated events ("was diagnosed in 2023"), Present Perfect for ongoing symptoms up to today ("has experienced palpitations for six weeks"), and Present Simple for active regimens ("takes propranolol 40 mg").',
      briefingAudioScript:
        'Welcome to Lesson 7. Language accuracy in OET Writing lives and dies on clinical timelines. Mixing up Past Simple, Present Perfect, and Present Continuous makes it unclear whether a symptom resolved last year or is actively worsening today. Master the three-tense timeline rule and tighten wordy clauses using crisp clinical nominalizations.',
      strategyMicroCheck: {
        question:
          'A patient’s Graves’ disease relapsed six weeks ago and she STILL has tremor and weight loss today. Which sentence uses accurate clinical aspect?',
        trapOption:
          'Ms. Khan is having hand tremor and weight loss since six weeks after she has stopped carbimazole in 2024.',
        shiftOption:
          'Following cessation of carbimazole in 2024, Ms. Khan has experienced progressive hand tremor and weight loss for six weeks.',
        explanation:
          'Uses nominalization ("Following cessation of... in 2024") plus Present Perfect + "for" ("has experienced ... for six weeks") cleanly.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u14',
          coreLessonId: 'u14-l2',
          prerequisiteSkillLabel: 'Complex Clinical Clause Linkage',
        },
      ],
      urduBriefingGloss:
        'اردو کے اثر سے "is having pain since two weeks" یا "has been admitted yesterday" جیسی غلطیاں عام ہیں۔ جاری علامات کے لیے Present Perfect + for/since اور ماضی کی مکمل تاریخ کے لیے Past Simple استعمال کریں۔',
    },
    pragmaticShift: {
      title: 'Urdu-Transfer Tense Drift vs. Precision Clinical Aspect & Nominalization',
      clinicalRationale:
        'Clinical colleagues rely on verb tense to tell active deterioration apart from resolved historical events. One tense error can miscommunicate whether a drug was stopped or is still being taken.',
      opdTrapSpecimen: {
        label: 'Tense Drift & Double-Conjunction Slip (Language <= 4/7)',
        quote:
          'Although she has been admitted last month for fluid overload, but she is having ankle swelling since three weeks and was diagnosed with heart failure since four years.',
        whyItLosesMarks:
          'Stacks four classic interlanguage slips: "Although ... but", "has been admitted last month", "is having ... since three weeks", and "since four years".',
      },
      patientCenteredModel: {
        label: 'Compressed Grade A Clinical Timeline (Language 7/7)',
        quote:
          'Despite hospital admission for fluid overload last month, Mrs. Dawson has experienced progressive ankle oedema for three weeks on a four-year background of chronic heart failure.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Eliminates all four grammar slips and compresses 30 awkward words into 27 effortless Grade A clinical words.',
      },
      urduContrastiveNote:
        '"Although" کے ساتھ "but" مت لگائیں، مدت (three weeks) کے ساتھ "for" لگائیں، اور ماضی کے متعین وقت (yesterday / last month) کے ساتھ ہمیشہ Past Simple استعمال کریں۔',
      keyTakeawayRule:
        'Dated Past = Past Simple | Ongoing to Now = Present Perfect (+ "for" span / "since" start date) | Current Regimen = Present Simple.',
      verificationCheck: {
        question:
          'Which sentence correctly distinguishes a completed past hospital stay from an ongoing current symptom?',
        options: [
          'He was discharged two weeks ago but has gained 4 kg over the past five days.',
          'He has been discharged two weeks ago and is gaining 4 kg since five days.',
          'Although he was discharged two weeks ago, yet he gained 4 kg since five days.',
        ],
        correctAnswer:
          'He was discharged two weeks ago but has gained 4 kg over the past five days.',
        explanation:
          'Past Simple ("was discharged two weeks ago") pairs cleanly with Present Perfect ("has gained 4 kg over the past five days").',
      },
    },
    triageSprint: {
      title: 'Clinical Timeline & Grammar Repair Sprint',
      instruction:
        'Identify whether each sentence has accurate clinical tense/syntax or contains a Language ceiling slip.',
      categories: ['Accurate Grade B/A Syntax', 'Timeline / Grammar Slip (EG-OET-08)'],
      items: [
        {
          id: 'o5-l7-t1',
          clinicalSnippet:
            'Ms. Qureshi was diagnosed with Graves’ hyperthyroidism in 2022 and has experienced recurrent palpitations for six weeks.',
          contextTag: 'Past vs Present Perfect',
          correctCategory: 'Accurate Grade B/A Syntax',
          criterionCode: 'Language 7/7',
          explanation:
            'Correctly separates dated past diagnosis (Past Simple) from ongoing 6-week relapse (Present Perfect + "for").',
        },
        {
          id: 'o5-l7-t2',
          clinicalSnippet:
            'She is having heat intolerance and palpitations since six weeks and has been reviewed yesterday.',
          contextTag: 'Aspect Transfer',
          correctCategory: 'Timeline / Grammar Slip (EG-OET-08)',
          criterionCode: 'EG-OET-08',
          explanation:
            'Double error: continuous "is having ... since [span]" and Present Perfect with finished past anchor "yesterday".',
        },
        {
          id: 'o5-l7-t3',
          clinicalSnippet:
            'Although his diuretic dose was increased, but his orthopnoea worsened.',
          contextTag: 'Double Conjunction',
          correctCategory: 'Timeline / Grammar Slip (EG-OET-08)',
          criterionCode: 'EG-OET-08',
          explanation:
            'Drop "but" after "Although".',
        },
        {
          id: 'o5-l7-t4',
          clinicalSnippet:
            'Following upward titration of oral furosemide to 80 mg daily, his breathlessness showed only partial improvement.',
          contextTag: 'Nominalization',
          correctCategory: 'Accurate Grade B/A Syntax',
          criterionCode: 'Concise Compression',
          explanation:
            'Crisp nominalization ("Following upward titration...") saves words while elevating formal medical style.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Timeline Control Studio — Relapsed Graves’ Hyperthyroidism vs. Heart Failure Handover',
      instructions:
        'Complete the 5-minute triage, then draft a tight 180–200 body-word letter demonstrating flawless Past Simple / Present Perfect / Present Simple control with zero double conjunctions.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Relapsed Graves’ Hyperthyroidism — Endocrinology Referral',
          patientHeaderLine: 'Ms. Rabia Qureshi, DOB: 11/04/1991 (35 years)',
          recipientNameAndTitle: 'Dr. Eleanor Grant, Consultant Endocrinologist',
          recipientAddressLines: [
            'Department of Endocrinology',
            'Central University Hospital',
            '77 College Road',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write a referral letter to Dr. Eleanor Grant, Consultant Endocrinologist, requesting specialist management and definitive therapy discussion for Ms. Rabia Qureshi’s relapsed Graves’ hyperthyroidism.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'endocrinology',
            'graves',
            'hyperthyroidism',
            'relaps',
          ],
          caseNotes: [
            {
              id: 'o5-l7-m-n1',
              sectionHeading: 'Past Endocrine Timeline',
              rawNoteText:
                'Initially diagnosed with Graves’ disease in 2022; completed 18-month course of carbimazole ending March 2024 and remained euthyroid for two years.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['2022', 'carbimazole', 'march 2024', 'euthyroid'],
              triageRationale:
                'Synthesize the prior completed anti-thyroid course succinctly to confirm relapse status justifying definitive therapy.',
            },
            {
              id: 'o5-l7-m-n2',
              sectionHeading: 'Current Relapse Symptoms (Ongoing 6 Weeks)',
              rawNoteText:
                'Over the past 6 weeks has developed palpitations, heat intolerance, fine hand tremor, and 4 kg unintentional weight loss; mild bilateral lid lag without diplopia or visual loss.',
              expectedDecision: 'keep',
              clinicalKeywords: ['6 weeks', 'palpitations', 'tremor', '4 kg', 'lid lag'],
              triageRationale:
                'Confirms symptomatic thyrotoxic relapse and documents absence of sight-threatening orbitopathy.',
            },
            {
              id: 'o5-l7-m-n3',
              sectionHeading: 'Examination & Thyroid Labs',
              rawNoteText:
                'HR 112 bpm regular, BP 132/70 mmHg, smooth non-tender diffuse goitre; suppressed TSH < 0.01 mIU/L, elevated free T4 44 pmol/L, positive TSH-receptor antibodies; baseline FBC and LFTs normal.',
              expectedDecision: 'keep',
              clinicalKeywords: ['112 bpm', 'goitre', '0.01', '44 pmol/l', 'tsh-receptor'],
              triageRationale:
                'Biochemical confirmation of Graves’ relapse plus normal baseline FBC/LFTs before restarting thionamides.',
            },
            {
              id: 'o5-l7-m-n4',
              sectionHeading: 'Interim Treatment & Safety Counselling',
              rawNoteText:
                'Re-initiated carbimazole 20 mg once daily and propranolol 40 mg twice daily today; counselled on agranulocytosis warning signs (urgent FBC if sore throat or fever develops).',
              expectedDecision: 'keep',
              clinicalKeywords: ['carbimazole 20 mg', 'propranolol 40 mg', 'agranulocytosis'],
              triageRationale:
                'Endocrinology needs exact restarted dose and confirmation that mandatory agranulocytosis counselling occurred.',
            },
            {
              id: 'o5-l7-m-n5',
              sectionHeading: 'Reproductive & Smoking Context',
              rawNoteText:
                'Hopes to conceive within the next 18 months (currently uses barrier contraception; urine pregnancy test negative today); non-smoker; no drug allergies.',
              expectedDecision: 'keep',
              clinicalKeywords: ['conceive', 'pregnancy test negative', 'non-smoker'],
              triageRationale:
                'Pregnancy planning critically determines choice between radioiodine delay, thyroidectomy, and PTU switching.',
            },
            {
              id: 'o5-l7-m-n6',
              sectionHeading: 'Requested Specialist Action',
              rawNoteText:
                'Specialist titration of anti-thyroid therapy and counselling on definitive treatment options (thyroidectomy vs. radioiodine) given future pregnancy plans.',
              expectedDecision: 'keep',
              clinicalKeywords: ['definitive', 'thyroidectomy', 'radioiodine'],
              triageRationale:
                'Articulates exact specialist decision needed for relapsed Graves’ disease.',
            },
            {
              id: 'o5-l7-m-n7',
              sectionHeading: 'Unrelated Past History',
              rawNoteText:
                'Sprained left ankle playing netball in 2019; resolved with physiotherapy.',
              expectedDecision: 'omit',
              clinicalKeywords: ['netball', 'sprained left ankle'],
              triageRationale:
                'Remote sports sprain is irrelevant to endocrinology.',
            },
            {
              id: 'o5-l7-m-n8',
              sectionHeading: 'Occupation & Hobbies',
              rawNoteText:
                'Graphic designer; enjoys landscape photography and cycling.',
              expectedDecision: 'omit',
              clinicalKeywords: ['graphic designer', 'landscape photography'],
              triageRationale:
                'Lifestyle trivia does not change thyroid management.',
            },
            {
              id: 'o5-l7-m-n9',
              sectionHeading: 'Normal Routine Screening',
              rawNoteText:
                'Serum vitamin D and iron studies normal 9 months ago.',
              expectedDecision: 'omit',
              clinicalKeywords: ['vitamin d', '9 months ago'],
              triageRationale:
                'Old normal nutritional labs are low-value distractors.',
            },
            {
              id: 'o5-l7-m-n10',
              sectionHeading: 'Family Detail',
              rawNoteText:
                'Younger brother works abroad as a civil engineer.',
              expectedDecision: 'omit',
              clinicalKeywords: ['civil engineer'],
              triageRationale:
                'Unrelated sibling occupation must be omitted.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'TSH / FT4', expansion: 'thyroid-stimulating hormone / free thyroxine' },
            { shorthand: 'TRAb', expansion: 'TSH-receptor antibodies' },
            { shorthand: '6/52', expansion: '6 weeks' },
            { shorthand: 'OD / BD', expansion: 'once daily / twice daily' },
            { shorthand: 'FBC / LFTs', expansion: 'full blood count / liver function tests' },
            { shorthand: 'RAI', expansion: 'radioactive iodine (radioiodine) therapy' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '2022–Mar 2024', parameterLabel: 'Initial Graves’ Course', valueText: '18-month carbimazole course -> euthyroid for 2 years', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '9/12 ago', parameterLabel: 'Vitamin D / Iron Studies', valueText: 'Normal routine nutritional bloods', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Past 6/52', parameterLabel: 'Relapse Symptoms', valueText: 'Palpitations, heat intolerance, fine tremor, 4 kg wt loss', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today O/E', parameterLabel: 'Cardio & Thyroid Exam', valueText: 'HR 112 bpm; smooth diffuse goitre; mild bilat lid lag, nil visual loss', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today Lab', parameterLabel: 'TSH / Free T4 / TRAb', valueText: 'TSH < 0.01 mIU/L; Free T4 44 pmol/L; TRAb positive', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today Lab', parameterLabel: 'Baseline FBC / LFT / hCG', valueText: 'FBC & LFTs normal; urine pregnancy test negative', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today Rx', parameterLabel: 'Restarted Therapy', valueText: 'Carbimazole 20 mg OD + propranolol 40 mg BD; agranulocytosis warning given', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Reproductive Plan', parameterLabel: 'Pregnancy Timeline', valueText: 'Hopes to conceive within 18 months (impacts RAI vs surgery)', clinicalSignificance: 'critical_keep' },
          ],
          modelGradeALetter: `Dr. Eleanor Grant
Consultant Endocrinologist
Department of Endocrinology
Central University Hospital
77 College Road

26 May 2026

Dear Dr. Grant,

Re: Ms. Rabia Qureshi, DOB: 11/04/1991

I am writing to refer Ms. Rabia Qureshi for specialist endocrinology review and definitive management of relapsed Graves’ hyperthyroidism.

Ms. Qureshi was originally diagnosed with Graves’ disease in 2022, completed an 18-month course of carbimazole ending in March 2024, and remained euthyroid for two years. Over the past 6 weeks, however, she has experienced recurrent palpitations, heat intolerance, fine hand tremor, and 4 kg of unintentional weight loss.

On examination today, her heart rate was 112 bpm with a smooth diffuse goitre and mild bilateral lid lag without visual disturbance. Blood tests confirmed biochemical relapse with suppressed TSH (< 0.01 mIU/L), elevated free T4 (44 pmol/L), and positive TSH-receptor antibodies, alongside normal baseline full blood count and liver function.

Following a negative pregnancy test today, I restarted carbimazole 20 mg once daily and propranolol 40 mg twice daily, providing agranulocytosis safety advice regarding sore throat or fever. Notably, she is a non-smoker with no drug allergies who hopes to conceive within 18 months.

I would greatly appreciate your guidance on ongoing anti-thyroid titration and definitive therapy options, including thyroidectomy versus radioiodine, given her reproductive timeline.

Yours sincerely,

Dr. Zeeshan Malik
General Practitioner`,
          modelBodyWordCount: 184,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Chronic Heart Failure Fluid Overload — Community Matron Handover',
          patientHeaderLine: 'Mr. Ronald Dawson, DOB: 29/01/1950 (76 years)',
          recipientNameAndTitle: 'Ms. Patricia Byrne, Community Heart Failure Specialist Nurse',
          recipientAddressLines: [
            'Heart Failure Community Outreach Team',
            'Riverside Medical Centre',
            '31 Quay Street',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the case notes below, write a discharge handover letter to Ms. Patricia Byrne, Community Heart Failure Specialist Nurse, requesting early home visits, weight monitoring, and diuretic oversight for Mr. Ronald Dawson following readmission for heart failure fluid overload.',
          expectedPurposeVerbsAndKeywords: [
            'hand over',
            'discharge',
            'heart failure',
            'fluid overload',
            'home',
          ],
          caseNotes: [
            {
              id: 'o5-l7-n-n1',
              sectionHeading: 'Admission Course & Dry Weight',
              rawNoteText:
                'Admitted 5 days ago with worsening bilateral pitting ankle oedema, orthopnoea, and 5 kg fluid gain (3rd admission in 12 months on a 4-year background of HFrEF, LVEF 32%); responded to IV furosemide and achieved discharge dry weight of 78.4 kg.',
              expectedDecision: 'keep',
              clinicalKeywords: ['5 days', 'hfref', 'lvef 32%', '78.4 kg'],
              triageRationale:
                'Discharge dry weight is the anchor metric community heart failure nurses use to detect early decompensation.',
            },
            {
              id: 'o5-l7-n-n2',
              sectionHeading: 'Medication Changes at Discharge',
              rawNoteText:
                'Switched back to oral furosemide increased from 40 mg to 80 mg every morning; continued sacubitril/valsartan 49/51 mg twice daily, bisoprolol 5 mg once daily, and dapagliflozin 10 mg once daily; advised to avoid all NSAIDs.',
              expectedDecision: 'keep',
              clinicalKeywords: ['furosemide', '80 mg', 'sacubitril/valsartan', 'dapagliflozin'],
              triageRationale:
                'Documents doubled loop diuretic dose and full four-pillar guideline therapy.',
            },
            {
              id: 'o5-l7-n-n3',
              sectionHeading: 'Discharge Labs & Observations',
              rawNoteText:
                'Discharge creatinine 134 micromol/L (baseline 128), eGFR 45 mL/min, potassium 4.3 mmol/L; BP 114/68 mmHg, HR 66 bpm, lungs clear on auscultation.',
              expectedDecision: 'keep',
              clinicalKeywords: ['egfr 45', 'potassium 4.3', '114/68'],
              triageRationale:
                'Post-diuresis renal and electrolyte baseline guides safe 1-week U&E monitoring.',
            },
            {
              id: 'o5-l7-n-n4',
              sectionHeading: 'Adherence Barrier & Self-Monitoring',
              rawNoteText:
                'Admitted skipping afternoon diuretic doses previously when going out due to urinary urgency and had stopped daily weighing; provided new large-digit bathroom scales, 1.5 L daily fluid limit chart, and red-flag alert to call if weight rises > 2 kg in 3 days.',
              expectedDecision: 'keep',
              clinicalKeywords: ['1.5 L', '2 kg in 3 days', 'urinary urgency', 'scales'],
              triageRationale:
                'Pinpoints the behavioural trigger behind recurrent readmissions so the community nurse can coach him proactively.',
            },
            {
              id: 'o5-l7-n-n5',
              sectionHeading: 'Requested Community Nursing Actions',
              rawNoteText:
                'Home visit within 72 hours for oedema and chest check, reinforce morning-only diuretic adherence and daily weight log, and arrange repeat U&Es in 7 days.',
              expectedDecision: 'keep',
              clinicalKeywords: ['72 hours', '7 days', 'weight'],
              triageRationale:
                'Concrete post-discharge visit timing and lab follow-up prevent 30-day readmission.',
            },
            {
              id: 'o5-l7-n-n6',
              sectionHeading: 'Home Support & Allergies',
              rawNoteText:
                'Widower living alone; daughter visits three times weekly and attended discharge education; no known drug allergies.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['lives alone', 'daughter', 'allergies'],
              triageRationale:
                'Identifies solo living risk and supportive family contact.',
            },
            {
              id: 'o5-l7-n-n7',
              sectionHeading: 'Remote Surgery',
              rawNoteText:
                'Right shoulder rotator cuff tear repaired in 2009.',
              expectedDecision: 'omit',
              clinicalKeywords: ['rotator cuff'],
              triageRationale:
                'Unrelated 17-year-old shoulder surgery.',
            },
            {
              id: 'o5-l7-n-n8',
              sectionHeading: 'Social Interests',
              rawNoteText:
                'Retired railway signalman; collects vintage railway timetables.',
              expectedDecision: 'omit',
              clinicalKeywords: ['railway signalman', 'vintage railway'],
              triageRationale:
                'Non-clinical hobbies must be excluded.',
            },
            {
              id: 'o5-l7-n-n9',
              sectionHeading: 'Routine Ward Food',
              rawNoteText:
                'Disliked hospital mashed potatoes and requested toast each evening.',
              expectedDecision: 'omit',
              clinicalKeywords: ['mashed potatoes'],
              triageRationale:
                'Irrelevant catering preference.',
            },
            {
              id: 'o5-l7-n-n10',
              sectionHeading: 'Normal Past Screening',
              rawNoteText:
                'Abdominal aortic aneurysm ultrasound screening normal at age 65.',
              expectedDecision: 'omit',
              clinicalKeywords: ['aortic aneurysm'],
              triageRationale:
                'Normal screening from 11 years ago adds clutter.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'HFrEF', expansion: 'heart failure with reduced ejection fraction' },
            { shorthand: 'NYHA', expansion: 'New York Heart Association functional class' },
            { shorthand: 'NT-proBNP', expansion: 'N-terminal pro-B-type natriuretic peptide' },
            { shorthand: 'IV / PO', expansion: 'intravenous / oral' },
            { shorthand: 'U&Es', expansion: 'urea and electrolytes' },
            { shorthand: 'OD / BD', expansion: 'once daily / twice daily' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Admission', parameterLabel: 'Fluid Overload Weight', valueText: '86.4 kg (+4.2 kg above dry weight); bilateral pitting oedema to knees', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Admission', parameterLabel: 'NT-proBNP / SpO2', valueText: 'NT-proBNP 3,420 pg/mL; bibasal crackles; orthopnoea', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 1–3', parameterLabel: 'Diuresis Course', valueText: 'IV furosemide -> stepped down to PO furosemide 80 mg AM + 40 mg midday', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge', parameterLabel: 'Dry Weight Achieved', valueText: '82.1 kg (-4.3 kg); lungs clear; trace ankle oedema only', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge', parameterLabel: 'Renal & Potassium', valueText: 'eGFR 49 mL/min; K+ 4.5 mmol/L (recheck U&Es within 5–7 days)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge', parameterLabel: 'Self-Care Targets', valueText: '1.5 L/day fluid limit; daily morning weight diary (call if > 2 kg gain in 3 days)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Discharge', parameterLabel: 'Temp / Glucose', valueText: 'Temp 36.6°C; random glucose 5.7 mmol/L (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: '11y ago', parameterLabel: 'AAA Screen', valueText: 'Normal abdominal aortic screening (omit)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Ms. Patricia Byrne
Community Heart Failure Specialist Nurse
Heart Failure Community Outreach Team
Riverside Medical Centre
31 Quay Street

26 May 2026

Dear Ms. Byrne,

Re: Mr. Ronald Dawson, DOB: 29/01/1950

I am writing to hand over the community care of Mr. Ronald Dawson, who is being discharged home today following a 5-day admission for acute-on-chronic heart failure fluid overload.

Mr. Dawson has a four-year history of heart failure with reduced ejection fraction (LVEF 32%) and has required three admissions over the past 12 months. Following intravenous diuresis, his orthopnoea and ankle oedema resolved, achieving a stable discharge dry weight of 78.4 kg with clear lung fields and blood pressure 114/68 mmHg. Discharge labs showed eGFR 45 mL/min and potassium 4.3 mmol/L.

His oral furosemide was increased to 80 mg every morning alongside sacubitril/valsartan 49/51 mg twice daily, bisoprolol 5 mg once daily, and dapagliflozin 10 mg once daily, with no drug allergies. Prior readmissions stemmed from skipping diuretics due to urinary urgency and halting weight checks.

Mr. Dawson lives alone, although his daughter attended discharge coaching. We supplied large-digit scales, a 1.5 L fluid guide, and instructions to report gains exceeding 2 kg in 3 days.

Please visit within 72 hours to review fluid status, reinforce adherence, and arrange repeat renal bloods in 7 days.

Yours sincerely,

Nurse Kamran Jamil
Cardiology Ward Nurse`,
          modelBodyWordCount: 185,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Clinical Timeline Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l7-r1',
          question:
            'Which verb tense is required when linking an ongoing symptom to its duration ("six weeks") up to today?',
          options: [
            'Present Perfect ("has experienced palpitations for six weeks")',
            'Present Continuous ("is having palpitations since six weeks")',
            'Past Simple ("had palpitations since six weeks")',
            'Future Continuous',
          ],
          correctAnswer:
            'Present Perfect ("has experienced palpitations for six weeks")',
          errorGenomeId: 'eg_oet_08_tense_shift_timeline',
          explanation:
            'Present Perfect + "for [duration]" communicates clearly that the symptom started six weeks ago and remains active today.',
        },
        {
          id: 'o5-l7-r2',
          question:
            'Which sentence avoids a finished-past Present Perfect error?',
          options: [
            'Mr. Dawson was admitted five days ago with fluid overload.',
            'Mr. Dawson has been admitted yesterday with fluid overload.',
            'Mr. Dawson has been discharged last Monday.',
            'Mr. Dawson is admitted since five days ago.',
          ],
          correctAnswer:
            'Mr. Dawson was admitted five days ago with fluid overload.',
          errorGenomeId: 'eg_oet_08_tense_shift_timeline',
          explanation:
            'Finished past timestamps ("five days ago", "yesterday", "in 2022") strictly require Past Simple.',
        },
        {
          id: 'o5-l7-r3',
          question:
            'Which phrase is a clean clinical nominalization that compresses word count without losing accuracy?',
          options: [
            'Following intravenous diuresis, his ankle oedema resolved.',
            'After the doctors gave him water medicine through the vein, then his ankle swelling went down.',
            'Although he got diuresis, but his swelling went down.',
            'We discussed about his diuresis.',
          ],
          correctAnswer:
            'Following intravenous diuresis, his ankle oedema resolved.',
          errorGenomeId: 'eg_oet_08_tense_shift_timeline',
          explanation:
            'Nominalization ("Following intravenous diuresis") packs clinical precision into fewer words for the 180–200 word limit.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L8 — Pharmacology, SI Units, Lab Ranges & Safe Abbreviation Style
   * ======================================================================== */
  'o5-l8': {
    wardBriefing: {
      clinicalContextLabel: 'Patient-Safe Pharmacology, Dosages & SI Unit Orthography',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '36 min (5m Medication Safety Audit + 40m Letter Drafting)',
      targetCriteria: ['Language (0–7)', 'Patient-Safe Dosing Style', 'Zero Unsafe Abbreviations'],
      cPlusPlateauTrap:
        'Using Joint Commission Do-Not-Use abbreviations ("5.0 mg", ".5 mg", "10 u", "q.d.", "q.o.d.") or cramped number-units ("500mg", "20mL")—creating real-world tenfold medication risks and capping Language at 4/7.',
      gradeBPlusClinicalShift:
        'Write full unambiguous English dosing ("5 mg once daily", "0.5 mg", "18 units nightly"), always insert a clean space before SI units ("500 mg", "140/85 mmHg"), and spell "micrograms" and "units" in full.',
      briefingAudioScript:
        'Welcome to Lesson 8. Medication errors kill patients, so OET assessors scrutinize how you write doses, insulin units, and lab numbers. Never write a trailing zero like 5.0 mg, never drop a leading zero like .5 mg, never write the letter u for units, and always replace Latin abbreviations like q.d. with plain English once daily.',
      strategyMicroCheck: {
        question:
          'Which prescription transcription is 100% patient-safe for an OET clinical handover?',
        trapOption:
          'Insulin glargine 18 u q.d. at night plus warfarin 5.0 mg q.o.d. and digoxin .125mg.',
        shiftOption:
          'Insulin glargine 18 units nightly, warfarin 5 mg on alternate days, and digoxin 125 micrograms once daily.',
        explanation:
          'Eliminates every Joint Commission hazard: spells "units" and "micrograms" in full, removes trailing/naked decimals, and uses clear English frequencies.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l2',
          prerequisiteSkillLabel: 'Clean Formal Mechanics',
        },
      ],
      urduBriefingGloss:
        'دوائیوں کی خوراک لکھتے وقت خطرناک مخففات مثلاً 5.0 mg، .5 mg، 10 u یا q.d. ہرگز نہ لکھیں۔ ہمیشہ مکمل انگریزی میں units، micrograms، اور once daily لکھیں اور عدد و اکائی کے درمیان فاصلہ رکھیں۔',
    },
    pragmaticShift: {
      title: 'Shorthand Chart Abbreviations vs. Unambiguous Clinical Letter Orthography',
      clinicalRationale:
        'Raw case notes deliberately include chart shorthand ("b.d.", "q.d.", "u", "500mg") to test whether you expand them into safe, error-proof formal prose.',
      opdTrapSpecimen: {
        label: 'Hazardous Chart Shorthand Copied Verbatim (Language <= 4/7)',
        quote:
          'Hold warfarin 5.0 mg q.d. after clarithromycin 500mg caused INR 6.8; give vitamin K .5 mg and restart 12 u insulin.',
        whyItLosesMarks:
          'Contains five medication-safety errors: trailing zero (5.0 mg), unsafe Latin (q.d.), cramped SI (500mg), naked decimal (.5 mg), and "u" for units.',
      },
      patientCenteredModel: {
        label: 'Zero-Hazard Patient-Safe Pharmacology Style (Language 7/7)',
        quote:
          'Oral warfarin 5 mg once daily was withheld after clarithromycin 500 mg twice daily precipitated an INR of 6.8; oral vitamin K 1 mg was administered and basal insulin glargine was established at 12 units nightly.',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Every numeral, unit, and frequency is crystal clear, spaced cleanly, and immune to tenfold reading errors.',
      },
      urduContrastiveNote:
        'کیس نوٹس کے شارٹ ہینڈ کو جوں کا توں خط میں نقل نہ کریں؛ محفوظ طبی تحریر کے لیے مکمل الفاظ اور درست SI فاصلہ لازمی ہے۔',
      keyTakeawayRule:
        'Safe Dosing Rule: Leading zero (0.5 mg), NO trailing zero (5 mg), full "units"/"micrograms", full English frequency ("once daily"), space before SI units.',
      verificationCheck: {
        question:
          'Why is writing "10 u insulin" strictly flagged as unsafe in clinical correspondence?',
        options: [
          'The letter "u" can be misread as a zero ("100") or four ("104"), risking fatal hypoglycaemia',
          'Because "u" stands for micrograms',
          'Because insulin is measured in litres',
        ],
        correctAnswer:
          'The letter "u" can be misread as a zero ("100") or four ("104"), risking fatal hypoglycaemia',
        explanation:
          'Always spell "units" out in full in both handwritten and typed clinical letters.',
      },
    },
    triageSprint: {
      title: 'Patient-Safe Pharmacology Orthography Audit',
      instruction:
        'Flag whether each medication line passes safe clinical style or triggers EG-OET-09.',
      categories: ['Safe Clinical Orthography', 'Unsafe Abbreviation / SI Error (EG-OET-09)'],
      items: [
        {
          id: 'o5-l8-t1',
          clinicalSnippet:
            'Administered oral phytomenadione (vitamin K) 1 mg and suspended warfarin 4 mg once daily.',
          contextTag: 'Anticoagulation',
          correctCategory: 'Safe Clinical Orthography',
          criterionCode: 'Language 7/7',
          explanation:
            'No trailing zero, clean space before mg, full English frequency.',
        },
        {
          id: 'o5-l8-t2',
          clinicalSnippet:
            'Transitioned to insulin glargine 20.0 u q.d. plus aspart 6 u before meals.',
          contextTag: 'Insulin Error',
          correctCategory: 'Unsafe Abbreviation / SI Error (EG-OET-09)',
          criterionCode: 'EG-OET-09',
          explanation:
            'Three patient-safety hazards in one line: trailing zero (20.0), "u" for units, and Latin "q.d.".',
        },
        {
          id: 'o5-l8-t3',
          clinicalSnippet:
            'Switched antibiotic from clarithromycin 500 mg twice daily to doxycycline 100 mg once daily.',
          contextTag: 'Interaction Fix',
          correctCategory: 'Safe Clinical Orthography',
          criterionCode: 'Language 7/7',
          explanation:
            'Clean spacing, exact safe frequencies, zero hazardous symbols.',
        },
        {
          id: 'o5-l8-t4',
          clinicalSnippet:
            'Give .5 mg IV glucagon if capillary glucose drops below 3.5mmol/L.',
          contextTag: 'Naked Decimal & Cramped SI',
          correctCategory: 'Unsafe Abbreviation / SI Error (EG-OET-09)',
          criterionCode: 'EG-OET-09',
          explanation:
            'Requires leading zero ("0.5 mg") and space before unit ("3.5 mmol/L").',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Pharmacology & SI Precision Studio — Warfarin Supratherapeutic INR vs. Basal-Bolus Insulin',
      instructions:
        'Complete the 5-minute triage, then expand all chart shorthand into 100% patient-safe English dosing and SI units across 180–200 body words.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Warfarin Supratherapeutic INR & Antibiotic Interaction — Anticoagulation Clinic Referral',
          patientHeaderLine: 'Mr. Graham Fletcher, DOB: 09/12/1956 (69 years)',
          recipientNameAndTitle: 'Dr. Priya Nair, Consultant Haematologist (Anticoagulation Clinic)',
          recipientAddressLines: [
            'Haematology & Anticoagulation Service',
            'Royal Infirmary Hospital',
            '12 Cathedral Close',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the case notes below, write an urgent referral letter to Dr. Priya Nair at the Anticoagulation Clinic requesting INR re-stabilisation and consideration of switching Mr. Graham Fletcher from warfarin to a direct oral anticoagulant after a supratherapeutic INR caused by an antibiotic interaction.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'anticoagulation',
            'inr',
            'warfarin',
            'haematology',
          ],
          caseNotes: [
            {
              id: 'o5-l8-m-n1',
              sectionHeading: 'Critical Lab Finding Today',
              rawNoteText:
                'Routine INR today 6.8 (target range 2.0 to 3.0 for non-valvular atrial fibrillation); haemoglobin stable at 13.4 g/dL, platelets 240 x 10^9/L, eGFR 68 mL/min.',
              expectedDecision: 'keep',
              clinicalKeywords: ['inr', '6.8', '2.0 to 3.0', '13.4 g/dL', 'egfr 68'],
              triageRationale:
                'Exact INR, target range, normal Hb (excluding occult major bleed), and eGFR (DOAC eligibility) are essential.',
            },
            {
              id: 'o5-l8-m-n2',
              sectionHeading: 'Bleeding Screen',
              rawNoteText:
                'Spontaneous gum bleeding when brushing teeth and two mild forearm bruises over past 48 hours; strictly NO melaena, haematuria, epistaxis, or head injury; BP 134/78 mmHg, HR 72 bpm.',
              expectedDecision: 'keep',
              clinicalKeywords: ['gum bleeding', 'bruises', 'no melaena', '134/78'],
              triageRationale:
                'Confirms minor mucocutaneous bleeding only, explaining why outpatient vitamin K rather than ED PCC was safe.',
            },
            {
              id: 'o5-l8-m-n3',
              sectionHeading: 'Precipitating Drug Interaction',
              rawNoteText:
                'Completed 5 days of oral clarithromycin 500 mg twice daily prescribed by out-of-hours clinic for chest infection (known CYP3A4/warfarin potentiator; patient is penicillin allergic—urticaria).',
              expectedDecision: 'keep',
              clinicalKeywords: ['clarithromycin 500 mg', 'penicillin'],
              triageRationale:
                'Identifies reversible drug-drug interaction and documents penicillin allergy cleanly.',
            },
            {
              id: 'o5-l8-m-n4',
              sectionHeading: 'Immediate Management Today',
              rawNoteText:
                'Withheld regular warfarin 4 mg once daily; administered single oral dose of vitamin K (phytomenadione) 1 mg today; switched remaining chest infection therapy to doxycycline 100 mg once daily; advised urgent ED attendance if major bleeding occurs.',
              expectedDecision: 'keep',
              clinicalKeywords: ['withheld', 'warfarin 4 mg', 'vitamin k', '1 mg', 'doxycycline 100 mg'],
              triageRationale:
                'Documents exact reversal dose given and safe antibiotic switch.',
            },
            {
              id: 'o5-l8-m-n5',
              sectionHeading: 'Recurrent Labile INR History',
              rawNoteText:
                'Time in therapeutic range (TTR) dropped to 48% over past 6 months due to fluctuating diet and interacting prescriptions; patient interested in switching to a direct oral anticoagulant (e.g., apixaban).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['48%', 'direct oral anticoagulant', 'apixaban'],
              triageRationale:
                'Poor TTR (< 65%) with normal renal function and non-valvular AF supports formal DOAC transition.',
            },
            {
              id: 'o5-l8-m-n6',
              sectionHeading: 'Requested Anticoagulation Action',
              rawNoteText:
                'Repeat INR within 48 hours, safe re-anticoagulation plan, and formal assessment for transition from warfarin to apixaban.',
              expectedDecision: 'keep',
              clinicalKeywords: ['48 hours', 'transition', 'apixaban'],
              triageRationale:
                'Clear immediate and medium-term specialist goals.',
            },
            {
              id: 'o5-l8-m-n7',
              sectionHeading: 'Past Unrelated Surgery',
              rawNoteText:
                'Left varicose vein stripping in 2004.',
              expectedDecision: 'omit',
              clinicalKeywords: ['varicose vein'],
              triageRationale:
                'Unrelated 22-year-old surgery.',
            },
            {
              id: 'o5-l8-m-n8',
              sectionHeading: 'Social Trivia',
              rawNoteText:
                'Retired geography teacher; volunteers at local botanical garden on Thursdays.',
              expectedDecision: 'omit',
              clinicalKeywords: ['geography teacher', 'botanical garden'],
              triageRationale:
                'Irrelevant social detail.',
            },
            {
              id: 'o5-l8-m-n9',
              sectionHeading: 'Routine Screening',
              rawNoteText:
                'Normal hearing test last winter; wears right hearing aid.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hearing aid', 'hearing test'],
              triageRationale:
                'Does not affect anticoagulation management.',
            },
            {
              id: 'o5-l8-m-n10',
              sectionHeading: 'Other Unchanged Meds',
              rawNoteText:
                'Takes bisoprolol 5 mg once daily for rate control; no metallic heart valves.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['bisoprolol 5 mg', 'non-valvular'],
              triageRationale:
                'Confirming non-valvular AF verifies DOAC eligibility.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'INR', expansion: 'international normalised ratio' },
            { shorthand: 'AF', expansion: 'atrial fibrillation' },
            { shorthand: 'DOAC', expansion: 'direct oral anticoagulant' },
            { shorthand: 'BD / OD', expansion: 'twice daily / once daily' },
            { shorthand: 'CrCl / eGFR', expansion: 'creatinine clearance / estimated GFR' },
            { shorthand: 'CAP', expansion: 'community-acquired pneumonia' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '4/52 ago', parameterLabel: 'Baseline INR', valueText: '2.4 (therapeutic target 2.0–3.0 on warfarin 4 mg OD)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '5/7 ago', parameterLabel: 'Antibiotic Interaction', valueText: 'Clarithromycin 500 mg BD prescribed for chest infection (CYP inhibition)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:00', parameterLabel: 'INR (Supratherapeutic)', valueText: '6.8 (minor epistaxis + forearm bruising; nil GI/intracranial bleed)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:15', parameterLabel: 'Acute Reversal Action', valueText: 'Warfarin withheld; PO vitamin K 2 mg given; switched to doxycycline', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:30', parameterLabel: 'FBC / Renal Check', valueText: 'Hb 13.1 g/dL (stable); eGFR 72 mL/min (DOAC eligible)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Follow-Up', parameterLabel: 'Anticoagulation Plan', valueText: 'Repeat INR in 24h; consider switching non-valvular AF to DOAC (apixaban)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:30', parameterLabel: 'BP / Temp', valueText: 'BP 134/78 mmHg; Temp 36.8°C (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today 09:30', parameterLabel: 'Routine LFTs', valueText: 'ALT 24; Bilirubin 10 (normal)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. Priya Nair
Consultant Haematologist (Anticoagulation Clinic)
Haematology & Anticoagulation Service
Royal Infirmary Hospital
12 Cathedral Close

28 May 2026

Dear Dr. Nair,

Re: Mr. Graham Fletcher, DOB: 09/12/1956

I am writing to refer Mr. Graham Fletcher urgently to the Anticoagulation Clinic for INR re-stabilisation and consideration of transitioning from warfarin to a direct oral anticoagulant following a supratherapeutic INR of 6.8.

Mr. Fletcher takes warfarin 4 mg once daily alongside bisoprolol 5 mg once daily for non-valvular atrial fibrillation (target INR 2.0 to 3.0). Over the past five days, he received clarithromycin 500 mg twice daily for a chest infection because of a documented penicillin allergy. Today’s routine INR rose sharply to 6.8, accompanied by mild gum bleeding and two minor forearm bruises, with no melaena, haematuria, or head injury. Observations were stable (BP 134/78 mmHg), haemoglobin remained 13.4 g/dL, and renal function was preserved (eGFR 68 mL/min).

I withheld warfarin, administered a single oral dose of vitamin K 1 mg, switched his antibiotic to doxycycline 100 mg once daily, and provided emergency bleeding advice.

Given his poor six-month time in therapeutic range of 48% and clear patient preference, I would greatly appreciate a repeat INR check within 48 hours and formal assessment for switching safely to apixaban.

Yours sincerely,

Dr. Salman Haider
General Practitioner`,
          modelBodyWordCount: 180,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Post-Surgical Basal-Bolus Insulin Transition — Diabetes Specialist Nurse Handover',
          patientHeaderLine: 'Mrs. Kavita Sharma, DOB: 15/08/1969 (56 years)',
          recipientNameAndTitle: 'Ms. Joanne Mitchell, Diabetes Specialist Nurse',
          recipientAddressLines: [
            'Community Diabetes Support Unit',
            'Westminster Health Hub',
            '50 Park Lane',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the case notes below, write a discharge handover letter to Ms. Joanne Mitchell, Diabetes Specialist Nurse, handing over Mrs. Kavita Sharma’s newly initiated basal-bolus insulin regimen following abdominal surgery, using clear, patient-safe dosing orthography.',
          expectedPurposeVerbsAndKeywords: [
            'hand over',
            'discharge',
            'insulin',
            'basal-bolus',
            'diabetes',
          ],
          caseNotes: [
            {
              id: 'o5-l8-n-n1',
              sectionHeading: 'Surgical & Glycaemic Transition',
              rawNoteText:
                'Discharged 5 days post-laparoscopic cholecystectomy; required temporary inpatient intravenous insulin infusion for peri-operative hyperglycaemia (glucose peaking at 18.4 mmol/L) and has now transitioned smoothly to subcutaneous basal-bolus insulin.',
              expectedDecision: 'keep',
              clinicalKeywords: ['cholecystectomy', '18.4 mmol/L', 'basal-bolus'],
              triageRationale:
                'Explains why a newly started complex insulin regimen requires urgent community diabetes follow-up.',
            },
            {
              id: 'o5-l8-n-n2',
              sectionHeading: 'Exact Discharge Insulin Regimen',
              rawNoteText:
                'Subcutaneous insulin glargine 18 units once nightly at 22:00 plus subcutaneous insulin aspart 6 units three times daily immediately before main meals; continues oral metformin 1000 mg twice daily; no drug allergies.',
              expectedDecision: 'keep',
              clinicalKeywords: ['18 units', 'aspart 6 units', 'metformin 1000 mg'],
              triageRationale:
                'Spelling "units" in full with exact timing prevents dangerous tenfold dosing errors.',
            },
            {
              id: 'o5-l8-n-n3',
              sectionHeading: 'Pre-Discharge Glucose Readings & HbA1c',
              rawNoteText:
                'Past 48 hours capillary blood glucose ranged from 6.4 mmol/L fasting to 9.8 mmol/L post-prandial with zero hypoglycaemic episodes; admission HbA1c 82 mmol/mol (9.7%), eGFR 74 mL/min.',
              expectedDecision: 'keep',
              clinicalKeywords: ['6.4 mmol/L', '9.8 mmol/L', '82 mmol/mol'],
              triageRationale:
                'Demonstrates safe short-term stability while highlighting chronically poor pre-op control needing titration.',
            },
            {
              id: 'o5-l8-n-n4',
              sectionHeading: 'Injection Technique & Hypoglycaemia Training',
              rawNoteText:
                'Demonstrated independent pen-needle dialling, abdominal site rotation, and four-times-daily capillary glucose testing; issued glucose tablets, sharps bin, and written hypoglycaemia (< 4.0 mmol/L) and sick-day rules, though remains mildly anxious about adjusting mealtime doses at home.',
              expectedDecision: 'keep',
              clinicalKeywords: ['site rotation', '4.0 mmol/L', 'sick-day', 'anxious'],
              triageRationale:
                'Confirms baseline safe technique while flagging dose-confidence support needed.',
            },
            {
              id: 'o5-l8-n-n5',
              sectionHeading: 'Requested Diabetes Nurse Follow-Up',
              rawNoteText:
                'Telephone or clinic review within 48 hours to inspect capillary blood glucose diary, titrate glargine/aspart safely as surgical stress resolves, and advise on driving-authority notification.',
              expectedDecision: 'keep',
              clinicalKeywords: ['48 hours', 'diary', 'titrate', 'driving'],
              triageRationale:
                'As post-op stress resolves, insulin needs drop rapidly—48-hour review prevents severe hypoglycaemia.',
            },
            {
              id: 'o5-l8-n-n6',
              sectionHeading: 'Wound & Home Support',
              rawNoteText:
                'Laparoscopic port wounds clean and dry; lives with supportive husband who observed hypoglycaemia coaching.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['husband', 'wounds'],
              triageRationale:
                'Concise reassurance on surgical healing and family safety backup.',
            },
            {
              id: 'o5-l8-n-n7',
              sectionHeading: 'Past Unrelated History',
              rawNoteText:
                'Wisdom tooth extraction under local anaesthetic in 2010.',
              expectedDecision: 'omit',
              clinicalKeywords: ['wisdom tooth'],
              triageRationale:
                'Irrelevant remote dental procedure.',
            },
            {
              id: 'o5-l8-n-n8',
              sectionHeading: 'Personal Hobbies',
              rawNoteText:
                'Runs an online spice-blend blog and enjoys morning yoga.',
              expectedDecision: 'omit',
              clinicalKeywords: ['spice-blend blog', 'morning yoga'],
              triageRationale:
                'Non-clinical hobbies add clutter.',
            },
            {
              id: 'o5-l8-n-n9',
              sectionHeading: 'Ward Admin Note',
              rawNoteText:
                'Stayed on Surgical Ward 2C; discharged before lunch by duty house officer.',
              expectedDecision: 'omit',
              clinicalKeywords: ['ward 2c', 'before lunch'],
              triageRationale:
                'Internal hospital discharge logistics are irrelevant.',
            },
            {
              id: 'o5-l8-n-n10',
              sectionHeading: 'Routine Screening',
              rawNoteText:
                'Routine mammogram 14 months ago normal.',
              expectedDecision: 'omit',
              clinicalKeywords: ['mammogram'],
              triageRationale:
                'Unrelated past screening test.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'CBG', expansion: 'capillary blood glucose' },
            { shorthand: 'DSN', expansion: 'Diabetes Specialist Nurse' },
            { shorthand: 'SC / IV', expansion: 'subcutaneous / intravenous' },
            { shorthand: 'TDS / BD', expansion: 'three times daily / twice daily' },
            { shorthand: 'HbA1c', expansion: 'glycated haemoglobin' },
            { shorthand: 'NKDA', expansion: 'no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Pre-Op', parameterLabel: 'Baseline HbA1c / eGFR', valueText: 'HbA1c 82 mmol/mol; eGFR 74 mL/min', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 1 Post-Op', parameterLabel: 'Peak Peri-Op Glucose', valueText: '18.4 mmol/L -> temporary IV insulin infusion required', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 3', parameterLabel: 'Basal-Bolus Transition', valueText: 'SC insulin glargine 18 units at 22:00 + aspart 6 units TDS pre-meals + metformin 1000 mg BD', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 4 (48h)', parameterLabel: 'CBG Range', valueText: 'Fasting 6.8 mmol/L; post-meal 9.4 mmol/L; nil hypos', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'CBG Range (Past 48h)', valueText: '6.4 mmol/L fasting to 9.8 mmol/L post-prandial; laparoscopic wounds clean/dry', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 5 (D/C)', parameterLabel: 'Self-Management Skills', valueText: 'Independent pen dialling, site rotation, QDS testing; sharps bin + hypo (< 4.0) & sick-day rules given', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Follow-Up', parameterLabel: 'DSN 48h Review', valueText: 'Review CBG diary within 48h for titration & reinforce driving-authority rules', clinicalSignificance: 'critical_keep' },
            { timestampLabel: '14/12 ago', parameterLabel: 'Routine Mammogram', valueText: 'Normal screening mammogram (omit)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Ms. Joanne Mitchell
Diabetes Specialist Nurse
Community Diabetes Support Unit
Westminster Health Hub
50 Park Lane

28 May 2026

Dear Ms. Mitchell,

Re: Mrs. Kavita Sharma, DOB: 15/08/1969

I am writing to hand over the community diabetes care of Mrs. Kavita Sharma, who is being discharged today five days after an uncomplicated laparoscopic cholecystectomy on a newly initiated basal-bolus insulin regimen.

During admission, peri-operative hyperglycaemia peaked at 18.4 mmol/L (baseline HbA1c 82 mmol/mol; eGFR 74 mL/min), requiring a temporary intravenous insulin infusion. She transitioned smoothly onto subcutaneous insulin glargine 18 units nightly at 22:00 and insulin aspart 6 units three times daily before main meals, alongside oral metformin 1000 mg twice daily, with no known drug allergies.

Over the past 48 hours, capillary blood glucose ranged safely between 6.4 mmol/L fasting and 9.8 mmol/L post-prandially without hypoglycaemia, and her laparoscopic wounds remain clean and dry.

Mrs. Sharma independently demonstrated pen-needle dialling, abdominal site rotation, and four-times-daily testing, and received a sharps bin, glucose tablets, and written hypoglycaemia (< 4.0 mmol/L) and sick-day rules with her supportive husband present. However, she remains mildly anxious about home dose adjustments.

Please review her capillary blood glucose diary within 48 hours to titrate insulin safely as surgical stress resolves and reinforce driving-authority notification guidance.

Yours sincerely,

Nurse Nadia Iqbal
Surgical Ward Nurse`,
          modelBodyWordCount: 181,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Pharmacology Safety Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l8-r1',
          question:
            'Which dosage format is safe and avoids the Joint Commission trailing-zero hazard?',
          options: ['5 mg', '5.0 mg', '5.00mg', '.50 mg'],
          correctAnswer: '5 mg',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'Never place a trailing zero after a whole number dose ("5.0 mg" can be misread as "50 mg").',
        },
        {
          id: 'o5-l8-r2',
          question:
            'Which phrase safely replaces "insulin glargine 18 u q.d." in an OET letter?',
          options: [
            'insulin glargine 18 units once daily',
            'insulin glargine 18.0 u od',
            'insulin glargine 18U q.d.',
            'insulin glargine 18u daily',
          ],
          correctAnswer: 'insulin glargine 18 units once daily',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'Spell "units" in full and replace Latin "q.d." / "o.d." with plain English "once daily".',
        },
        {
          id: 'o5-l8-r3',
          question:
            'Why should a post-surgical basal-bolus insulin handover request review within 48 hours?',
          options: [
            'Insulin requirements often fall sharply as surgical stress resolves, creating hypoglycaemia risk',
            'Because insulin glargine expires after 48 hours',
            'Only to repeat a routine mammogram',
            'To replace metformin with clarithromycin',
          ],
          correctAnswer:
            'Insulin requirements often fall sharply as surgical stress resolves, creating hypoglycaemia risk',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'Early post-discharge titration prevents rebound hypoglycaemia once acute surgical stress subsides.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L9 — Multi-Visit Chronic Case Synthesis (Grouping by Problem)
   * ======================================================================== */
  'o5-l9': {
    wardBriefing: {
      clinicalContextLabel: 'Thematic Synthesis Across 5-Visit Multimorbid Outpatient Charts',
      examPaperLabel: 'OET Writing · Medicine & Nursing Dual Track (5m Read + 40m Write)',
      timeBudgetLabel: '40 min (5m Problem-Cluster Mapping + 40m Synthesis Letter)',
      targetCriteria: ['Organisation & Layout (0–7)', 'Thematic Grouping', 'Zero Diary Narration'],
      cPlusPlateauTrap:
        'Writing a 5-visit chronic chart as a literal date diary ("On 10 Jan... On 4 Feb... On 2 Mar... On 14 Apr... On 28 May...")—triggering the Band 1 Chronological Diary trap and capping Organisation at 4/7.',
      gradeBPlusClinicalShift:
        'Discard the calendar sequence and cluster the 5 visits by CLINICAL PROBLEM: Paragraph 1 Purpose -> Paragraph 2 Primary Deteriorating Problem & Trend -> Paragraph 3 Interacting Comorbidities / Treatments -> Paragraph 4 Social Support & Requested Specialist Plan.',
      briefingAudioScript:
        'Welcome to Lesson 9. Real OET exams love five-visit chronic case notes because weak writers fall straight into the chronological diary trap: On 10 January, on 4 February, on 2 March. Grade A clinicians synthesize all five visits into clean thematic paragraphs—grouping kidney trend together, medication changes together, and psychosocial support together.',
      strategyMicroCheck: {
        question:
          'Your case notes span 5 clinic visits showing eGFR falling from 54 -> 46 -> 39 -> 34 mL/min alongside two gout flares and uncontrolled BP. How should Paragraph 2 be organized?',
        trapOption:
          'Write five separate sentences opening with "On 12 Jan...", "On 18 Feb...", "On 10 Mar...", "On 15 Apr...", and "On 25 May...".',
        shiftOption:
          'Synthesize the entire 5-month trajectory into one crisp thematic paragraph: progressive eGFR decline from 54 to 34 mL/min with rising proteinuria, plus persistent hypertension and recurrent gout.',
        explanation:
          'Thematic synthesis reveals clinical trajectory immediately and saves 60+ words compared to diary narration.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u7',
          coreLessonId: 'u7-l4',
          prerequisiteSkillLabel: 'Thematic Synthesis',
        },
      ],
      urduBriefingGloss:
        'پانچ ملاقاتوں کے کیس نوٹس کو تاریخ وار (On 10 Jan، On 4 Feb...) مت لکھیں۔ تمام ملاقاتوں کا نچوڑ نکال کر مسائل کے لحاظ سے پیراگراف بنائیں: گردوں کا رجحان ایک جگہ، دوائیاں ایک جگہ، اور سماجی مدد ایک جگہ۔',
    },
    pragmaticShift: {
      title: '5-Date Chronological Diary vs. Problem-Clustered Clinical Synthesis',
      clinicalRationale:
        'Specialists cannot see whether eGFR is stable or plummeting when data points are scattered across five unrelated date paragraphs. Problem-based clustering surfaces patterns instantly.',
      opdTrapSpecimen: {
        label: 'Date-Led Diary Narration (Organisation <= 4/7)',
        quote:
          'On 12/01 his eGFR was 54. On 18/02 he had gout and took ibuprofen. On 10/03 his eGFR was 46. On 15/04 his BP was 164/96. On 25/05 his eGFR dropped to 34.',
        whyItLosesMarks:
          'Triggers the chronological diary trap, repeats dates mechanically, and fails to synthesize the NSAID-aggravated renal decline.',
      },
      patientCenteredModel: {
        label: 'Problem-Clustered Thematic Synthesis (Organisation 7/7)',
        quote:
          'Over the past five months, Mr. Malik’s renal function has declined steadily from an eGFR of 54 to 34 mL/min alongside worsening albuminuria (ACR 48 mg/mmol), aggravated by self-medicated ibuprofen during recurrent gout flares.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Synthesizes 5 clinic dates into a single crystal-clear clinical narrative linking cause, trajectory, and urgency.',
      },
      urduContrastiveNote:
        'مختلف تاریخوں کے ٹیسٹ رزلٹ الگ الگ جملوں میں بکھیرنے کے بجائے ایک ہی جملے میں رجحان (مثلاً 54 سے 34 تک مسلسل کمی) واضح کریں۔',
      keyTakeawayRule:
        'Never open 3+ sentences with visit dates. Group multi-visit charts by Clinical Problem, Trajectory, Medications, and Psychosocial/Care Needs.',
      verificationCheck: {
        question:
          'In a 5-visit post-chemotherapy Oncology Nurse summary covering neutropenia, oral mucositis, and caregiver burnout, which paragraph architecture earns Organisation 7/7?',
        options: [
          'Paragraph 1 Purpose -> Paragraph 2 Neutropenia & Infection Trajectory -> Paragraph 3 Oral Mucositis & Nutrition -> Paragraph 4 Carer Burnout & Respite Request',
          'Visit 1 paragraph -> Visit 2 paragraph -> Visit 3 paragraph -> Visit 4 paragraph -> Visit 5 paragraph',
          'A numbered bullet list copied verbatim from each clinic date',
        ],
        correctAnswer:
          'Paragraph 1 Purpose -> Paragraph 2 Neutropenia & Infection Trajectory -> Paragraph 3 Oral Mucositis & Nutrition -> Paragraph 4 Carer Burnout & Respite Request',
        explanation:
          'Problem-based paragraphs let the oncology multidisciplinary team address infection risk, nutrition, and carer strain systematically.',
      },
    },
    triageSprint: {
      title: 'Thematic Clustering vs. Diary Trap Sprint',
      instruction:
        'Route each 5-visit clinical cluster into the optimal thematic paragraph or omit.',
      categories: ['Primary Clinical Trajectory', 'Treatment / Comorbidity Cluster', 'Psychosocial / Omit'],
      items: [
        {
          id: 'o5-l9-t1',
          clinicalSnippet:
            'eGFR declined steadily over 5 months from 54 -> 46 -> 39 -> 34 mL/min (CKD stage 3b); urine ACR rose to 48 mg/mmol.',
          contextTag: 'Renal Trend',
          correctCategory: 'Primary Clinical Trajectory',
          criterionCode: 'Thematic Synthesis',
          explanation:
            'Synthesizes four dated lab readings into one crisp trajectory statement.',
        },
        {
          id: 'o5-l9-t2',
          clinicalSnippet:
            'Two podagra gout flares (uric acid 540 micromol/L) led to OTC ibuprofen use; switched to low-dose colchicine and commenced allopurinol 100 mg daily.',
          contextTag: 'Comorbidity Link',
          correctCategory: 'Treatment / Comorbidity Cluster',
          criterionCode: 'Causal Grouping',
          explanation:
            'Groups gout flares, nephrotoxic NSAID cessation, and urate-lowering therapy cleanly.',
        },
        {
          id: 'o5-l9-t3',
          clinicalSnippet:
            'Grade 2 painful oral mucositis reduced oral intake by 50% with 3.5 kg weight loss across cycles 3 and 4; benzydamine mouthwash and high-calorie supplements initiated.',
          contextTag: 'Oncology Nutrition',
          correctCategory: 'Treatment / Comorbidity Cluster',
          criterionCode: 'Problem Grouping',
          explanation:
            'Unites mucositis severity, weight loss, and supportive measures in one cohesive cluster.',
        },
        {
          id: 'o5-l9-t4',
          clinicalSnippet:
            'Patient’s daughter who lives 40 miles away recently bought a new hatchback car.',
          contextTag: 'Visit 3 Trivia',
          correctCategory: 'Psychosocial / Omit',
          criterionCode: 'EG-OET-02',
          explanation:
            'Irrelevant conversational remark recorded in visit notes—omit completely.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Multi-Visit Synthesis Studio — Multimorbid CKD 3b+Gout vs. Post-Chemo Oncology Summary',
      instructions:
        'Triage all 5 visits first, then synthesize the case into 4 thematic problem-based paragraphs (180–200 body words) WITHOUT chronological date-diary repetition.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: '5-Visit Multimorbid CKD Stage 3b, Gout & Hypertension — Nephrology Referral',
          patientHeaderLine: 'Mr. Rashid Malik, DOB: 04/09/1960 (65 years)',
          recipientNameAndTitle: 'Dr. Catherine Shaw, Consultant Nephrologist',
          recipientAddressLines: [
            'Renal Medicine Outpatient Department',
            'Northern Teaching Hospital',
            '90 Hospital Way',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'new_specialist_referral',
          writingTaskInstruction:
            'Using the 5-visit case notes below, write a thematically organized referral letter to Dr. Catherine Shaw, Consultant Nephrologist, requesting renal evaluation and management of Mr. Rashid Malik’s progressive CKD stage 3b complicated by gout and resistant hypertension.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'nephrology',
            'renal',
            'ckd',
            'stage 3b',
          ],
          caseNotes: [
            {
              id: 'o5-l9-m-n1',
              sectionHeading: 'Renal Function Trajectory (Visits 1–5)',
              rawNoteText:
                'Progressive decline over 5 months: eGFR fell from 54 mL/min (Jan) to 46 (Mar), 39 (Apr), and 34 mL/min today (CKD stage 3b); serum creatinine rose to 176 micromol/L; urine ACR elevated at 48 mg/mmol without haematuria.',
              expectedDecision: 'keep',
              clinicalKeywords: ['54', '34 mL/min', 'stage 3b', '48 mg/mmol'],
              triageRationale:
                'Rapid > 25% eGFR drop plus significant proteinuria meets urgent nephrology referral thresholds.',
            },
            {
              id: 'o5-l9-m-n2',
              sectionHeading: 'Gout & Nephrotoxic Trigger (Visits 2 & 4)',
              rawNoteText:
                'Two acute first-MTP gout flares over 4 months (serum urate 540 micromol/L); self-medicated repeatedly with OTC ibuprofen 400 mg until counselled to stop permanently; now started on low-dose renal-adjusted allopurinol 100 mg once daily.',
              expectedDecision: 'keep',
              clinicalKeywords: ['gout', '540', 'ibuprofen', 'allopurinol 100 mg'],
              triageRationale:
                'Explains reversible NSAID renal insult and documents safe low-dose urate-lowering start.',
            },
            {
              id: 'o5-l9-m-n3',
              sectionHeading: 'Resistant Hypertension & Potassium (Visits 1–5)',
              rawNoteText:
                'Blood pressure persistently elevated across visits (162/96 to 156/92 mmHg) despite amlodipine 10 mg daily and irbesartan 150 mg daily; potassium rose mildly to 5.2 mmol/L limiting further ACEi/ARB uptitration; indapamide 2.5 mg added last month with modest effect.',
              expectedDecision: 'keep',
              clinicalKeywords: ['156/92', 'amlodipine 10 mg', 'irbesartan 150 mg', 'potassium', '5.2 mmol/L'],
              triageRationale:
                'Uncontrolled BP accelerates CKD progression, while borderline hyperkalaemia complicates RAAS optimization.',
            },
            {
              id: 'o5-l9-m-n4',
              sectionHeading: 'Renal Ultrasound & Baseline Screen (Visit 4)',
              rawNoteText:
                'Renal tract ultrasound excluded obstruction (normal-sized kidneys with mild bilateral cortical thinning); HbA1c 44 mmol/mol (non-diabetic); Hb 12.1 g/dL; no drug allergies.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['ultrasound', 'obstruction', '12.1 g/dL'],
              triageRationale:
                'Rules out post-renal obstruction and diabetes while noting mild renal anaemia threshold.',
            },
            {
              id: 'o5-l9-m-n5',
              sectionHeading: 'Requested Nephrology Plan',
              rawNoteText:
                'Specialist assessment of rapid CKD progression, antihypertensive optimization (including SGLT2 inhibitor eligibility), and renal-safe gout/potassium management.',
              expectedDecision: 'keep',
              clinicalKeywords: ['sglt2', 'progression', 'antihypertensive'],
              triageRationale:
                'Defines clear specialist recommendations sought.',
            },
            {
              id: 'o5-l9-m-n6',
              sectionHeading: 'Lifestyle & Adherence',
              rawNoteText:
                'Ex-smoker (quit 12 years ago); reduced dietary salt and stopped alcohol completely after Visit 3.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['salt', 'alcohol'],
              triageRationale:
                'Confirms strong patient engagement with lifestyle modification.',
            },
            {
              id: 'o5-l9-m-n7',
              sectionHeading: 'Visit 1 Small Talk',
              rawNoteText:
                'Returned from two-week family holiday in Turkey in December.',
              expectedDecision: 'omit',
              clinicalKeywords: ['holiday in turkey'],
              triageRationale:
                'Irrelevant travel remark.',
            },
            {
              id: 'o5-l9-m-n8',
              sectionHeading: 'Visit 2 Unrelated Complaint',
              rawNoteText:
                'Mild wax build-up in left ear resolved with olive-oil drops.',
              expectedDecision: 'omit',
              clinicalKeywords: ['olive-oil drops', 'ear'],
              triageRationale:
                'Resolved ear wax has zero renal relevance.',
            },
            {
              id: 'o5-l9-m-n9',
              sectionHeading: 'Visit 3 Family Remark',
              rawNoteText:
                'Daughter living 40 miles away recently bought a new hatchback car.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hatchback car'],
              triageRationale:
                'Social distraction note.',
            },
            {
              id: 'o5-l9-m-n10',
              sectionHeading: 'Past Remote History',
              rawNoteText:
                'Cholecystectomy in 2003 with no ongoing issues.',
              expectedDecision: 'omit',
              clinicalKeywords: ['cholecystectomy'],
              triageRationale:
                'Resolved 23-year-old surgery does not affect CKD evaluation.',
            },
            {
              id: 'o5-l9-m-n11',
              sectionHeading: 'Visit 1 Telegraphic Entry (Jan)',
              rawNoteText: 'V1 (Jan): Routine HTN review; BP 162/96 mmHg on amlodipine 10 mg OD + irbesartan 150 mg OD; eGFR 54 mL/min, K+ 4.7.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['54', 'amlodipine 10 mg', 'irbesartan 150 mg'],
              triageRationale: 'Establishes baseline eGFR 54 and persistent uncontrolled hypertension.',
            },
            {
              id: 'o5-l9-m-n12',
              sectionHeading: 'Visit 2 Telegraphic Entry (Feb)',
              rawNoteText: 'V2 (Feb): Acute 1st MTP gout flare; serum urate 540 micromol/L; admitted taking OTC ibuprofen 400 mg TDS x10/7.',
              expectedDecision: 'keep',
              clinicalKeywords: ['gout', '540', 'ibuprofen'],
              triageRationale: 'Identifies first gout flare and nephrotoxic NSAID exposure.',
            },
            {
              id: 'o5-l9-m-n13',
              sectionHeading: 'Visit 3 Telegraphic Entry (Mar)',
              rawNoteText: 'V3 (Mar): eGFR fell to 46 mL/min; counselled strict NSAID stop + low salt + nil alcohol; indapamide 2.5 mg OD added for BP.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['indapamide 2.5 mg', 'nsaids', 'alcohol'],
              triageRationale: 'Documents progressive renal decline, lifestyle changes, and third antihypertensive.',
            },
            {
              id: 'o5-l9-m-n14',
              sectionHeading: 'Visit 4 Telegraphic Entry (Apr)',
              rawNoteText: 'V4 (Apr): 2nd gout flare -> started renal-adjusted allopurinol 100 mg OD; renal USS: nil obstruction, mild bilat cortical thinning.',
              expectedDecision: 'keep',
              clinicalKeywords: ['allopurinol 100 mg', 'ultrasound', 'cortical thinning'],
              triageRationale: 'Documents safe urate-lowering initiation and non-obstructive ultrasound.',
            },
            {
              id: 'o5-l9-m-n15',
              sectionHeading: 'Visit 5 Telegraphic Entry (Today)',
              rawNoteText: 'V5 (Today): eGFR 34 mL/min (Cr 176 micromol/L), uACR 48 mg/mmol (nil haematuria), K+ 5.2 mmol/L, BP 156/92 mmHg.',
              expectedDecision: 'keep',
              clinicalKeywords: ['34 mL/min', '176', '48 mg/mmol', '5.2 mmol/L', '156/92'],
              triageRationale: 'Current CKD 3b deterioration, proteinuria, hyperkalaemia limit, and resistant BP.',
            },
            {
              id: 'o5-l9-m-n16',
              sectionHeading: 'Telegraphic Baseline & Plan',
              rawNoteText: 'Ix: Non-diabetic (HbA1c 44), Hb 12.1 g/dL, NKDA. Plan: Nephrology OPD for rapid CKD progression, BP/K+ optimization, ?SGLT2i.',
              expectedDecision: 'keep',
              clinicalKeywords: ['non-diabetic', '12.1 g/dL', 'sglt2'],
              triageRationale: 'Confirms non-diabetic CKD profile and concrete specialist referral queries.',
            },
            {
              id: 'o5-l9-m-n17',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V1 routine: Updated winter shingles booster at practice nurse clinic.',
              expectedDecision: 'omit',
              clinicalKeywords: ['shingles booster'],
              triageRationale: 'Routine adult immunisation adds zero value to nephrology triage.',
            },
            {
              id: 'o5-l9-m-n18',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V2 routine: Mild dandruff on scalp treated with ketoconazole shampoo.',
              expectedDecision: 'omit',
              clinicalKeywords: ['dandruff', 'ketoconazole'],
              triageRationale: 'Minor unrelated dermatology detail must be omitted.',
            },
            {
              id: 'o5-l9-m-n19',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V4 routine: Normal fasting thyroid TSH 2.0 mIU/L and normal liver panel (ALT 21).',
              expectedDecision: 'omit',
              clinicalKeywords: ['tsh 2.0', 'alt 21'],
              triageRationale: 'Unremarkable routine endocrine/liver results bloat body word count.',
            },
            {
              id: 'o5-l9-m-n20',
              sectionHeading: 'Telegraphic Admin Note (Distractor)',
              rawNoteText: 'V5 admin: Requested morning hospital appointment to avoid city rush-hour traffic.',
              expectedDecision: 'omit',
              clinicalKeywords: ['rush-hour traffic'],
              triageRationale: 'Scheduling trivia does not belong in a 180-word clinical referral.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'V1–V5', expansion: 'Clinic Visits 1 through 5 (synthesize thematically, never date-by-date)' },
            { shorthand: 'uACR', expansion: 'urine albumin-to-creatinine ratio' },
            { shorthand: '1st MTP', expansion: 'first metatarsophalangeal joint (big toe)' },
            { shorthand: 'USS', expansion: 'ultrasound scan' },
            { shorthand: 'SGLT2i', expansion: 'sodium-glucose cotransporter-2 inhibitor' },
            { shorthand: 'OD / TDS', expansion: 'once daily / three times daily' },
            { shorthand: 'HTN', expansion: 'hypertension' },
            { shorthand: 'NKDA', expansion: 'no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Visit 1 (Jan)', parameterLabel: 'eGFR / Creatinine', valueText: 'eGFR 54 mL/min; Cr 118 micromol/L', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Visit 1 (Jan)', parameterLabel: 'Clinic BP', valueText: '162/96 mmHg (amlodipine 10 + irbesartan 150)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Visit 2 (Feb)', parameterLabel: 'Serum Urate', valueText: '540 micromol/L (acute 1st MTP gout + OTC ibuprofen)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 3 (Mar)', parameterLabel: 'eGFR / Creatinine', valueText: 'eGFR 46 mL/min; Cr 136 micromol/L', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Visit 3 (Mar)', parameterLabel: 'Clinic BP', valueText: '160/94 mmHg (indapamide 2.5 mg added)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Visit 4 (Apr)', parameterLabel: 'eGFR / Creatinine', valueText: 'eGFR 39 mL/min; Cr 158 micromol/L', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Visit 4 (Apr)', parameterLabel: 'Renal Tract USS', valueText: 'No obstruction; mild bilateral cortical thinning', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 4 (Apr)', parameterLabel: 'HbA1c / TSH / ALT', valueText: 'HbA1c 44 mmol/mol (non-diabetic); TSH 2.0; ALT 21', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Visit 5 (Today)', parameterLabel: 'eGFR / Creatinine', valueText: 'eGFR 34 mL/min (CKD 3b); Cr 176 micromol/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 5 (Today)', parameterLabel: 'Urine ACR & Dip', valueText: 'uACR 48 mg/mmol (proteinuria); nil haematuria', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 5 (Today)', parameterLabel: 'Serum Potassium (K+)', valueText: '5.2 mmol/L (limits ARB uptitration)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 5 (Today)', parameterLabel: 'Clinic BP', valueText: '156/92 mmHg (persistently elevated on 3 agents)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Visit 5 (Today)', parameterLabel: 'Haemoglobin (Hb)', valueText: '12.1 g/dL (mildly low-normal)', clinicalSignificance: 'trend_synthesize' },
          ],
          modelGradeALetter: `Dr. Catherine Shaw
Consultant Nephrologist
Renal Medicine Outpatient Department
Northern Teaching Hospital
90 Hospital Way

29 May 2026

Dear Dr. Shaw,

Re: Mr. Rashid Malik, DOB: 04/09/1960

I am writing to refer Mr. Rashid Malik for specialist nephrology assessment and management of progressive CKD stage 3b complicated by recurrent gout and persistent hypertension.

Over the past five months, his renal function has declined steadily from an eGFR of 54 to 34 mL/min (creatinine 176 micromol/L) with significant proteinuria (urine ACR 48 mg/mmol) and no haematuria. Renal ultrasound excluded urinary obstruction, showing mild bilateral cortical thinning; he is non-diabetic with haemoglobin 12.1 g/dL and no drug allergies.

Two recurrent gout flares (serum urate 540 micromol/L) prompted repeated over-the-counter ibuprofen use, which likely aggravated his renal decline. He has now permanently stopped NSAIDs, reduced dietary salt and alcohol, and commenced renal-adjusted allopurinol 100 mg once daily.

His blood pressure remains persistently elevated (currently 156/92 mmHg) despite amlodipine 10 mg daily, irbesartan 150 mg daily, and indapamide 2.5 mg daily, while borderline hyperkalaemia (potassium 5.2 mmol/L) has restricted further irbesartan uptitration.

I would greatly appreciate your specialist renal outpatient evaluation of his rapid renal progression, antihypertensive regimen optimization, potential SGLT2 inhibitor eligibility, and safe long-term gout and serum potassium management.

Yours sincerely,

Dr. Tariq Mehmood
General Practitioner`,
          modelBodyWordCount: 180,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: '5-Visit Post-Chemotherapy Neutropenia, Mucositis & Caregiver Burnout — Oncology Nurse Summary',
          patientHeaderLine: 'Mrs. Elaine Morris, DOB: 21/05/1963 (63 years)',
          recipientNameAndTitle: 'Ms. Rebecca Foster, Lead Oncology Clinical Nurse Specialist',
          recipientAddressLines: [
            'Regional Cancer Care Centre',
            'St. Margaret’s Hospital',
            '40 Linden Boulevard',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the 5-visit community nursing case notes below, write a thematically organized summary letter to Ms. Rebecca Foster, Lead Oncology Clinical Nurse Specialist, ahead of Mrs. Elaine Morris’s Cycle 5 review—synthesizing her neutropenia recovery, persistent oral mucositis, and escalating caregiver strain.',
          expectedPurposeVerbsAndKeywords: [
            'summary',
            'update',
            'oncology',
            'chemotherapy',
            'mucositis',
          ],
          caseNotes: [
            {
              id: 'o5-l9-n-n1',
              sectionHeading: 'Neutropenia & Infection Course (Visits 1–5)',
              rawNoteText:
                'Following Cycle 4 adjuvant breast chemotherapy, neutrophil count dipped to 0.7 x 10^9/L on Day 9 (afebrile, no sepsis admission); completed 5-day subcutaneous filgrastim (G-CSF) injections with neutrophil recovery to 2.1 x 10^9/L yesterday; PICC line exit site clean and flushed weekly.',
              expectedDecision: 'keep',
              clinicalKeywords: ['0.7', 'filgrastim', '2.1', 'picc'],
              triageRationale:
                'Synthesizes neutropenia nadir, G-CSF response, and PICC integrity ahead of Cycle 5 dosing decisions.',
            },
            {
              id: 'o5-l9-n-n2',
              sectionHeading: 'Oral Mucositis & Nutrition (Visits 2–5)',
              rawNoteText:
                'Developed Grade 2 painful buccal ulcers across Cycles 3 and 4 causing reduced solid food intake and 3.5 kg weight loss over 4 weeks; using benzydamine mouthwash and twice-daily high-calorie oral nutritional shakes with gradual pain ease.',
              expectedDecision: 'keep',
              clinicalKeywords: ['grade 2', 'mucositis', '3.5 kg', 'benzydamine', 'nutritional'],
              triageRationale:
                'Cumulative mucositis and weight loss may warrant Cycle 5 dose modification and dietitian input.',
            },
            {
              id: 'o5-l9-n-n3',
              sectionHeading: 'Fatigue & Peripheral Neuropathy (Visits 3–5)',
              rawNoteText:
                'Reports new mild tingling in fingertips (Grade 1 sensory neuropathy) affecting buttoning clothes; fatigue peaks on Days 3 to 6 post-infusion but walks short distances indoors independently.',
              expectedDecision: 'keep',
              clinicalKeywords: ['tingling', 'neuropathy', 'fatigue'],
              triageRationale:
                'Emerging taxane sensory neuropathy is a critical dose-limiting toxicity to flag before Cycle 5.',
            },
            {
              id: 'o5-l9-n-n4',
              sectionHeading: 'Caregiver Burnout & Psychosocial Strain (Visits 4–5)',
              rawNoteText:
                'Husband (aged 67) provides full-time care while managing his own back pain; tearful at Visit 5 admitting exhaustion and fear of missing overnight fever signs; both consented to oncology social work and respite support referral.',
              expectedDecision: 'keep',
              clinicalKeywords: ['husband', 'exhaustion', 'respite', 'social work'],
              triageRationale:
                'Holistic oncology nursing prioritizes caregiver burnout before safe home chemotherapy support breaks down.',
            },
            {
              id: 'o5-l9-n-n5',
              sectionHeading: 'Requested Oncology CNS Actions',
              rawNoteText:
                'Pre-Cycle 5 review of prophylactic G-CSF continuation, neuropathy assessment, oncology dietitian review, and urgent carer respite/social work linkage.',
              expectedDecision: 'keep',
              clinicalKeywords: ['cycle 5', 'dietitian', 'respite'],
              triageRationale:
                'Clear, actionable multidisciplinary next steps.',
            },
            {
              id: 'o5-l9-n-n6',
              sectionHeading: 'Allergies & Safety Status',
              rawNoteText:
                'Allergic to metoclopramide (dystonia); uses ondansetron 8 mg effectively with well-controlled nausea; thermometer and 24-hour oncology hotline card kept beside bed.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['metoclopramide', 'ondansetron'],
              triageRationale:
                'Antiemetic allergy and confirmed neutropenic sepsis safety preparedness.',
            },
            {
              id: 'o5-l9-n-n7',
              sectionHeading: 'Visit 1 Weather Remark',
              rawNoteText:
                'Heavy rain delayed nurse arrival by 15 minutes at Visit 1.',
              expectedDecision: 'omit',
              clinicalKeywords: ['heavy rain', '15 minutes'],
              triageRationale:
                'Logistical trivia irrelevant to clinical oncology care.',
            },
            {
              id: 'o5-l9-n-n8',
              sectionHeading: 'Social Hobbies',
              rawNoteText:
                'Former florist who enjoys watercolour painting and audiobook mysteries.',
              expectedDecision: 'omit',
              clinicalKeywords: ['watercolour painting', 'audiobook'],
              triageRationale:
                'Omit personal hobbies in a concise clinical summary.',
            },
            {
              id: 'o5-l9-n-n9',
              sectionHeading: 'Past Remote Surgery',
              rawNoteText:
                'Appendicectomy aged 16.',
              expectedDecision: 'omit',
              clinicalKeywords: ['appendicectomy'],
              triageRationale:
                'Remote benign childhood surgery.',
            },
            {
              id: 'o5-l9-n-n10',
              sectionHeading: 'Household Pet',
              rawNoteText:
                'Owns a golden retriever walked daily by a neighbour.',
              expectedDecision: 'omit',
              clinicalKeywords: ['golden retriever'],
              triageRationale:
                'Distractor social detail.',
            },
            {
              id: 'o5-l9-n-n11',
              sectionHeading: 'Visit 1 Telegraphic Entry (Day 4)',
              rawNoteText: 'V1 (C4 D4): Peak post-chemo fatigue (D3–D6); nausea well controlled on PO ondansetron 8 mg; ALLERGY: metoclopramide (dystonia).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['fatigue', 'ondansetron 8 mg', 'metoclopramide'],
              triageRationale: 'Establishes fatigue timing, effective antiemetic, and dystonia allergy.',
            },
            {
              id: 'o5-l9-n-n12',
              sectionHeading: 'Visit 2 Telegraphic Entry (Day 9)',
              rawNoteText: 'V2 (C4 D9): ANC nadir 0.7 x 10^9/L, afebrile (T 36.7°C), nil sepsis -> started SC filgrastim x5/7; PICC site clean/patent.',
              expectedDecision: 'keep',
              clinicalKeywords: ['0.7', 'filgrastim', 'picc'],
              triageRationale: 'Documents neutropenic nadir without sepsis and G-CSF rescue.',
            },
            {
              id: 'o5-l9-n-n13',
              sectionHeading: 'Visit 3 Telegraphic Entry (Day 14)',
              rawNoteText: 'V3 (C4 D14): Grade 2 oral mucositis (C3–C4) -> reduced solids, wt -3.5 kg over 4/52; using benzydamine rinse + high-cal shakes.',
              expectedDecision: 'keep',
              clinicalKeywords: ['grade 2', '3.5 kg', 'benzydamine'],
              triageRationale: 'Cumulative oral toxicity and significant nutritional deficit before Cycle 5.',
            },
            {
              id: 'o5-l9-n-n14',
              sectionHeading: 'Visit 4 Telegraphic Entry (Day 18)',
              rawNoteText: 'V4 (C4 D18): New Grade 1 sensory neuropathy (fingertip tingling); ANC recovered to 2.1 x 10^9/L yesterday.',
              expectedDecision: 'keep',
              clinicalKeywords: ['tingling', 'neuropathy', '2.1'],
              triageRationale: 'Flags dose-limiting sensory neuropathy alongside confirmed neutrophil recovery.',
            },
            {
              id: 'o5-l9-n-n15',
              sectionHeading: 'Visit 5 Telegraphic Entry (Today)',
              rawNoteText: 'V5 (Today): 67yo husband tearful — severe exhaustion + fear of missing overnight fevers; consented to respite + onc social work.',
              expectedDecision: 'keep',
              clinicalKeywords: ['67-year-old husband', 'exhaustion', 'respite', 'social work'],
              triageRationale: 'Urgent psychosocial/carer safety intervention required before Cycle 5.',
            },
            {
              id: 'o5-l9-n-n16',
              sectionHeading: 'Telegraphic Pre-Cycle 5 Plan',
              rawNoteText: 'Plan pre-C5: Review prophylactic filgrastim, sensory neuropathy dosing, onc dietitian referral, urgent carer respite.',
              expectedDecision: 'keep',
              clinicalKeywords: ['cycle 5', 'dietitian', 'filgrastim'],
              triageRationale: 'Actionable MDT priorities for Oncology CNS.',
            },
            {
              id: 'o5-l9-n-n17',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V2 routine: BP 122/74 mmHg, HR 76 reg, SpO2 98% RA, chest clear.',
              expectedDecision: 'omit',
              clinicalKeywords: ['122/74', '98% ra'],
              triageRationale: 'Normal routine cardiorespiratory observations add clutter.',
            },
            {
              id: 'o5-l9-n-n18',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V3 routine: Wearing silk head-scarf gifted by church choir friend.',
              expectedDecision: 'omit',
              clinicalKeywords: ['silk head-scarf', 'church choir'],
              triageRationale: 'Warm social detail without clinical actionability.',
            },
            {
              id: 'o5-l9-n-n19',
              sectionHeading: 'Telegraphic Routine Note (Distractor)',
              rawNoteText: 'V4 routine: Serum magnesium 0.85, calcium 2.34, LFTs completely normal.',
              expectedDecision: 'omit',
              clinicalKeywords: ['magnesium 0.85', 'calcium 2.34'],
              triageRationale: 'Normal routine biochemistry panels should be omitted.',
            },
            {
              id: 'o5-l9-n-n20',
              sectionHeading: 'Telegraphic Admin Note (Distractor)',
              rawNoteText: 'V5 admin: Parking permit renewed for hospital multi-storey car park.',
              expectedDecision: 'omit',
              clinicalKeywords: ['multi-storey car park'],
              triageRationale: 'Hospital parking trivia must be excluded.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'C3 / C4 / C5', expansion: 'Chemotherapy Cycles 3, 4, and 5' },
            { shorthand: 'ANC', expansion: 'absolute neutrophil count' },
            { shorthand: 'G-CSF', expansion: 'granulocyte colony-stimulating factor (filgrastim)' },
            { shorthand: 'PICC', expansion: 'peripherally inserted central catheter' },
            { shorthand: '4/52 / 5/7', expansion: '4 weeks / 5 days' },
            { shorthand: 'SC / PO', expansion: 'subcutaneous / oral' },
            { shorthand: 'CNS', expansion: 'Clinical Nurse Specialist' },
            { shorthand: 'MDT', expansion: 'multidisciplinary team' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'C4 Day 1', parameterLabel: 'Pre-Cycle Weight', valueText: '64.5 kg (baseline prior to mucositis)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'C4 Day 4', parameterLabel: 'Fatigue & Nausea', valueText: 'Marked D3–D6 fatigue; nausea controlled on ondansetron 8 mg', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'C4 Day 9', parameterLabel: 'Neutrophils (ANC)', valueText: '0.7 x 10^9/L (afebrile 36.7°C; SC filgrastim x5/7 started)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 9', parameterLabel: 'PICC Exit Site', valueText: 'Clean, dry, nil erythema; flushed weekly cleanly', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'C4 Day 12', parameterLabel: 'Oral Mucosa Grade', valueText: 'Grade 2 painful buccal ulcers; solid intake halved', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 14', parameterLabel: 'Body Weight', valueText: '61.0 kg (-3.5 kg over 4/52); shakes + benzydamine started', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 14', parameterLabel: 'Routine BP / SpO2', valueText: 'BP 122/74 mmHg; HR 76; SpO2 98% RA', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'C4 Day 16', parameterLabel: 'Sensory Neuropathy', valueText: 'New Grade 1 fingertip tingling affecting buttons', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 18', parameterLabel: 'Neutrophils (ANC)', valueText: '2.1 x 10^9/L (recovered cleanly post G-CSF)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 18', parameterLabel: 'Routine Mg / Ca / LFT', valueText: 'Mg 0.85; Ca 2.34; LFTs normal', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'C4 Day 19', parameterLabel: 'Allergy Alert', valueText: 'Metoclopramide -> acute dystonia (avoid)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 20', parameterLabel: 'Carer Strain Screen', valueText: '67yo husband exhausted, tearful; consented to respite & social work', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'C4 Day 20', parameterLabel: 'Temp / Sepsis Card', valueText: 'Temp 36.6°C; 24h oncology hotline + thermometer beside bed', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Ms. Rebecca Foster
Lead Oncology Clinical Nurse Specialist
Regional Cancer Care Centre
St. Margaret’s Hospital
40 Linden Boulevard

29 May 2026

Dear Ms. Foster,

Re: Mrs. Elaine Morris, DOB: 21/05/1963

I am writing to provide an oncology nursing summary for Mrs. Elaine Morris ahead of her Cycle 5 chemotherapy review, highlighting her haematological recovery, cumulative oral mucositis, emerging neuropathy, and increasing caregiver strain.

Following Cycle 4, her neutrophil count fell to 0.7 x 10^9/L on Day 9 without fever or sepsis. After five days of subcutaneous filgrastim, neutrophils recovered safely to 2.1 x 10^9/L yesterday, and her PICC line exit site remains clean and patent.

Across Cycles 3 and 4, Grade 2 painful oral mucositis reduced solid intake and contributed to 3.5 kg weight loss over four weeks, though benzydamine mouthwash and high-calorie nutritional shakes are gradually helping. She has also developed mild fingertip tingling (Grade 1 sensory neuropathy) and marked Days 3 to 6 fatigue. Nausea remains well controlled with ondansetron 8 mg, noting an allergy to metoclopramide.

Importantly, her 67-year-old husband expressed severe exhaustion and anxiety about missing overnight fevers; both consented to carer respite and oncology social work referral.

Ahead of Cycle 5, please review prophylactic filgrastim, sensory neuropathy dosing, dietitian input, and urgent carer respite support.

Yours sincerely,

Nurse Maryam Tariq
Community Oncology Nurse`,
          modelBodyWordCount: 180,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Multi-Visit Synthesis Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l9-r1',
          question:
            'Opening three or more body sentences with raw clinic dates ("On 12 Jan...", "On 18 Feb...", "On 10 Mar...") triggers which OET penalty?',
          options: [
            'Organisation & Layout capped at 4/7 due to chronological diary copying',
            'Automatic Grade A for thoroughness',
            'Only a minor spelling warning',
            'None—OET prefers chronological diaries over thematic grouping',
          ],
          correctAnswer:
            'Organisation & Layout capped at 4/7 due to chronological diary copying',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Official OET Organisation descriptors explicitly reward thematic grouping by clinical problem rather than date-by-date copying.',
        },
        {
          id: 'o5-l9-r2',
          question:
            'Why is grouping 4 dated eGFR measurements into "declined steadily from 54 to 34 mL/min over five months" superior to listing each visit separately?',
          options: [
            'It communicates the clinical velocity immediately and frees word budget for comorbidities and medications',
            'It hides abnormal numbers from the nephrologist',
            'Because dates are banned completely from OET letters',
            'Only to increase word count',
          ],
          correctAnswer:
            'It communicates the clinical velocity immediately and frees word budget for comorbidities and medications',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Synthesizing longitudinal trends is the essence of high-scoring Conciseness & Clarity.',
        },
        {
          id: 'o5-l9-r3',
          question:
            'Why should caregiver exhaustion be kept in a Community Oncology Nurse summary when hobbies and rain delays are omitted?',
          options: [
            'Caregiver breakdown directly threatens safe home chemotherapy monitoring and justifies respite/social work intervention',
            'Because all social notes must be kept equally',
            'To fill space in Paragraph 4',
            'Because oncology nurses do not report clinical toxicities',
          ],
          correctAnswer:
            'Caregiver breakdown directly threatens safe home chemotherapy monitoring and justifies respite/social work intervention',
          errorGenomeId: 'eg_oet_02_chronological_case_dump',
          explanation:
            'Psychosocial facts that directly trigger clinical or support services are high-priority Keep items.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O5-L10 — Full 45-Minute Timed Case-Note Exam (5m Read + 40m Write)
   * ======================================================================== */
  'o5-l10': {
    wardBriefing: {
      clinicalContextLabel: 'Full 45-Minute OET Writing Capstone Exam Simulation',
      examPaperLabel: 'OET Writing · Full 6-Criterion Exam Simulation (5m Read + 40m Write)',
      timeBudgetLabel: '45 min (Strict 5m Triage + 40m Timed Exam Draft)',
      targetCriteria: ['All 6 OET Writing Criteria (/38)', '350+ GMC/AHPRA Readiness', '45-Min Endurance'],
      cPlusPlateauTrap:
        'Rushing into drafting during Minute 1, overshooting 245 words with unedited distractors, and running out of time for a final 5-minute Purpose, Tense, and SI-Unit audit.',
      gradeBPlusClinicalShift:
        'Execute the complete Grade A Exam Protocol: 5m Task-First Subtraction Triage -> 30m 4-Paragraph Thematic Drafting (180–200 body words) -> 5m Purpose, Distractor, Tense & Pharmacology Safety Audit.',
      briefingAudioScript:
        'Welcome to your Module O5 Capstone Exam Simulation. Today you have the full forty-five minute OET Writing architecture: five minutes of reading and subtraction triage followed by forty minutes of drafting. Protect your final five minutes to verify Paragraph One purpose, count your body words, and audit every dosage and verb tense.',
      strategyMicroCheck: {
        question:
          'You have 5 minutes remaining in the 40-minute Writing exam and your body stands at 218 words. What is your highest-leverage final check?',
        trapOption:
          'Add one extra paragraph detailing the patient’s occupation and childhood surgeries to sound thorough.',
        shiftOption:
          'Verify Sentence 1 front-loads Purpose clearly, trim 20 words of non-actionable padding to hit ~195 body words, and audit every drug dose, SI space, and verb tense.',
        explanation:
          'Protecting the final 5 minutes for Purpose, word-budget trimming, and language safety routinely lifts borderline 330 drafts to 380+ Grade B.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l5',
          prerequisiteSkillLabel: 'Polished Formal Final Drafting',
        },
      ],
      urduBriefingGloss:
        'مکمل 45 منٹ کے کیپ اسٹون امتحان میں پہلے 5 منٹ ٹرائی ایج، 30 منٹ تحریر (180 تا 200 الفاظ)، اور آخری 5 منٹ مقصد، الفاظ کی تعداد، دوائیوں کی خوراک اور زمانوں کی جانچ کے لیے محفوظ رکھیں۔',
    },
    pragmaticShift: {
      title: 'Unedited First Draft vs. 5-Minute Clinical Safety Proofread',
      clinicalRationale:
        'Even strong clinicians slip once or twice under a 40-minute clock. A systematic 5-minute 4-point final audit catches buried purposes, stray distractors, and unsafe dosing before submission.',
      opdTrapSpecimen: {
        label: 'Unproofread 260-Word Draft (Multiple Small Caps -> 330 C+)',
        quote:
          'Writing straight until the final bell at 262 words with one leftover distractor, a trailing zero "40.0 mg", and "is having ascites since three weeks" left uncorrected.',
        whyItLosesMarks:
          'Three tiny avoidable errors simultaneously drag down Conciseness (<= 4) and Language (<= 4), triggering OET’s multi-criterion < 5 non-compensatory ceiling.',
      },
      patientCenteredModel: {
        label: '4-Point Exam Proofread Protocol (420–470 Grade B/A)',
        quote:
          'Minute 35 check: 1) Paragraph 1 purpose crystal clear; 2) Body word count 180–200 with zero distractors; 3) Past Simple vs. Present Perfect accurate; 4) Every dose and SI unit safe.',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Eliminates preventable ceiling triggers across all six OET Writing criteria simultaneously.',
      },
      urduContrastiveNote:
        'آخری پانچ منٹ میں چار نکات ضرور چیک کریں: پہلا پیراگراف، کل الفاظ (180–200)، زمانوں کی درستگی، اور دوائیوں کی محفوظ اکائیاں۔',
      keyTakeawayRule:
        '5m Triage + 30m Thematic Writing + 5m 4-Point Safety Audit = Reliable 360+ Grade B/A Performance.',
      verificationCheck: {
        question:
          'Under OET’s non-compensatory Writing rules, what happens if TWO of the five 0–7 criteria drop below 5 (e.g., Conciseness 4 and Language 4) even with Purpose 3/3?',
        options: [
          'The scaled score caps at 340 (Grade C+), missing GMC and AHPRA Grade B',
          'Purpose 3/3 overrides both 4s and guarantees 400',
          'Only one criterion counts toward the final score',
        ],
        correctAnswer:
          'The scaled score caps at 340 (Grade C+), missing GMC and AHPRA Grade B',
        explanation:
          'OET requires both Purpose >= 2 AND strong balance across all five 0–7 criteria (at most one < 5) to clear 350 Grade B.',
      },
    },
    triageSprint: {
      title: 'Capstone 6-Criterion Final Audit Sprint',
      instruction:
        'Match each exam-day flaw found during the final 5-minute proofread to the OET criterion it protects.',
      categories: ['Purpose & Organisation', 'Content & Conciseness', 'Genre & Language Safety'],
      items: [
        {
          id: 'o5-l10-t1',
          clinicalSnippet:
            'Moving the urgent hepatology transfer request from Paragraph 4 up into Sentence 1 of Paragraph 1.',
          contextTag: 'Audit Check 1',
          correctCategory: 'Purpose & Organisation',
          criterionCode: 'Purpose 3/3',
          explanation:
            'Removes the 340 C+ buried-purpose cap instantly.',
        },
        {
          id: 'o5-l10-t2',
          clinicalSnippet:
            'Cutting a 28-word sentence about the patient’s 1997 appendicectomy and former occupation to bring body length from 226 to 198 words.',
          contextTag: 'Audit Check 2',
          correctCategory: 'Content & Conciseness',
          criterionCode: 'Conciseness 7/7',
          explanation:
            'Eliminates distractor dumping and lands inside the 180–200 optimal window.',
        },
        {
          id: 'o5-l10-t3',
          clinicalSnippet:
            'Fixing "spironolactone 100.0 mg q.d." to "spironolactone 100 mg once daily" and "is having confusion since 2 days" to "has had confusion for two days".',
          contextTag: 'Audit Check 3',
          correctCategory: 'Genre & Language Safety',
          criterionCode: 'Language 7/7',
          explanation:
            'Clears both EG-OET-09 pharmacology hazards and EG-OET-08 aspect errors.',
        },
        {
          id: 'o5-l10-t4',
          clinicalSnippet:
            'Grouping a multi-trauma patient’s 14-day ICU/ward stay into Mobility, Wound/Skin, Analgesia, and Mood paragraphs instead of Day 1..Day 14 notes.',
          contextTag: 'Audit Check 4',
          correctCategory: 'Purpose & Organisation',
          criterionCode: 'Organisation 7/7',
          explanation:
            'Thematic problem grouping delivers seamless rehabilitation handover clarity.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'writing_case_notes',
      title: 'Full 45-Minute Capstone Exam — Acute-on-Chronic Liver Decompensation vs. Multi-Trauma Rehab',
      instructions:
        'Execute the full OET Writing exam protocol: 5-minute Keep/Synthesize/Omit triage followed by a 40-minute 180–200 body-word clinical letter graded across all 6 official OET criteria.',
      readingTimeSeconds: 300,
      writingTimeSeconds: 2400,
      recommendedMinBodyWords: 180,
      recommendedMaxBodyWords: 200,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          caseTitle: 'Acute-on-Chronic Liver Decompensation — Urgent Hepatology Transfer/Referral',
          patientHeaderLine: 'Mr. Sohail Akhtar, DOB: 18/03/1971 (55 years)',
          recipientNameAndTitle: 'Dr. Richard Sterling, Consultant Hepatologist',
          recipientAddressLines: [
            'Regional Liver & Hepatology Unit',
            'King’s Metropolitan Hospital',
            '100 Regent Street',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'urgent_acute_transfer',
          writingTaskInstruction:
            'Using the case notes below, write an urgent referral and transfer letter to Dr. Richard Sterling, Consultant Hepatologist, requesting urgent inpatient hepatology admission and management for Mr. Sohail Akhtar’s acute-on-chronic decompensated cirrhosis.',
          expectedPurposeVerbsAndKeywords: [
            'refer',
            'transfer',
            'urgent',
            'hepatology',
            'decompensat',
            'cirrhosis',
          ],
          caseNotes: [
            {
              id: 'o5-l10-m-n1',
              sectionHeading: 'Acute Decompensation Features',
              rawNoteText:
                'Known compensated hepatitis C-related cirrhosis (sustained viral response 2021) now presenting with 2 weeks of tense abdominal ascites, scleral jaundice, and 48 hours of sleep-wake reversal with mild asterixis (Grade 2 hepatic encephalopathy).',
              expectedDecision: 'keep',
              clinicalKeywords: ['cirrhosis', 'tense', 'ascites', 'jaundice', 'asterixis', 'encephalopathy'],
              triageRationale:
                'New ascites, jaundice, and overt hepatic encephalopathy define acute-on-chronic liver decompensation.',
            },
            {
              id: 'o5-l10-m-n2',
              sectionHeading: 'Critical Labs & Ascitic Fluid',
              rawNoteText:
                'Bilirubin 94 micromol/L, INR 1.9, albumin 25 g/L, sodium 129 mmol/L, creatinine 148 micromol/L (baseline 84 — acute kidney injury), platelets 78 x 10^9/L; diagnostic paracentesis today showed 320 neutrophils/mm^3 confirming spontaneous bacterial peritonitis (SBP).',
              expectedDecision: 'keep',
              clinicalKeywords: ['bilirubin 94', 'inr 1.9', 'creatinine 148', '320', 'peritonitis'],
              triageRationale:
                'SBP (> 250 neutrophils), rising AKI, and coagulopathy drive urgent tertiary liver care.',
            },
            {
              id: 'o5-l10-m-n3',
              sectionHeading: 'Immediate Stabilization Started',
              rawNoteText:
                'Withheld home spironolactone 100 mg and furosemide 40 mg due to AKI/hyponatraemia; commenced IV cefotaxime 2 g three times daily, IV 20% human albumin solution (1.5 g/kg Day 1), and oral lactulose 30 mL three times daily (targeting 2 to 3 soft stools daily).',
              expectedDecision: 'keep',
              clinicalKeywords: ['cefotaxime 2 g', 'albumin', 'lactulose 30 mL', 'spironolactone'],
              triageRationale:
                'Crucial SBP antibiotic + albumin protocol and nephrotoxic diuretic hold already initiated.',
            },
            {
              id: 'o5-l10-m-n4',
              sectionHeading: 'Observations & Bleeding Screen',
              rawNoteText:
                'BP 104/62 mmHg, HR 96 bpm, temp 37.9°C, SpO2 97% on room air; no haematemesis or melaena; last surveillance endoscopy 14 months ago showed small Grade 1 oesophageal varices; strictly alcohol abstinent for 5 years; no drug allergies.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['104/62', 'varices', 'abstinent', 'allergies'],
              triageRationale:
                'Baseline vitals, variceal status, and sustained abstinence inform transplant/escalation eligibility.',
            },
            {
              id: 'o5-l10-m-n5',
              sectionHeading: 'Requested Hepatology Action',
              rawNoteText:
                'Urgent tertiary liver unit transfer for SBP/AKI management, encephalopathy monitoring, therapeutic paracentesis review, and long-term transplant assessment.',
              expectedDecision: 'keep',
              clinicalKeywords: ['transfer', 'paracentesis', 'transplant'],
              triageRationale:
                'Explicitly specifies tertiary hepatology capabilities needed.',
            },
            {
              id: 'o5-l10-m-n6',
              sectionHeading: 'Family Communication',
              rawNoteText:
                'Wife and adult son at bedside, fully updated regarding transfer urgency.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['wife'],
              triageRationale:
                'Brief reassurance that family is informed and engaged.',
            },
            {
              id: 'o5-l10-m-n7',
              sectionHeading: 'Past Unrelated Surgery',
              rawNoteText:
                'Left clavicle fracture from bicycle accident in 1999.',
              expectedDecision: 'omit',
              clinicalKeywords: ['clavicle fracture', 'bicycle accident'],
              triageRationale:
                'Remote healed clavicle fracture has zero liver relevance.',
            },
            {
              id: 'o5-l10-m-n8',
              sectionHeading: 'Occupation & Social Trivia',
              rawNoteText:
                'Owns a small fabric wholesale shop; enjoys watching snooker tournaments.',
              expectedDecision: 'omit',
              clinicalKeywords: ['fabric wholesale', 'snooker'],
              triageRationale:
                'Omit hobbies and unrelated shop details.',
            },
            {
              id: 'o5-l10-m-n9',
              sectionHeading: 'Normal Routine Screening',
              rawNoteText:
                'Normal chest X-ray and fasting glucose 5.1 mmol/L today.',
              expectedDecision: 'omit',
              clinicalKeywords: ['chest x-ray', '5.1 mmol/L'],
              triageRationale:
                'Routine normal results add unnecessary word count.',
            },
            {
              id: 'o5-l10-m-n10',
              sectionHeading: 'Ward Admin Note',
              rawNoteText:
                'Initially triaged in Acute Medical Unit Bay 6 at 09:30.',
              expectedDecision: 'omit',
              clinicalKeywords: ['bay 6', '09:30'],
              triageRationale:
                'Internal hospital bay numbers are irrelevant.',
            },
            {
              id: 'o5-l10-m-n11',
              sectionHeading: 'Telegraphic Acute Chart — PMHx',
              rawNoteText: 'PMHx: HCV-related cirrhosis (SVR 2021), EtOH abstinent x5y; prior OGD 14/12 ago = Grade 1 oesophageal varices; NKDA.',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['hepatitis c', 'abstinent', 'varices'],
              triageRationale: 'Establishes aetiology, verified abstinence, and prior variceal grade.',
            },
            {
              id: 'o5-l10-m-n12',
              sectionHeading: 'Telegraphic Acute Chart — Decompensation Hx',
              rawNoteText: 'c/o tense ascites + scleral jaundice x2/52; 48h sleep-wake reversal + mild asterixis (Grade 2 HE); nil GI bleed.',
              expectedDecision: 'keep',
              clinicalKeywords: ['tense ascites', 'jaundice', 'asterixis', 'encephalopathy'],
              triageRationale: 'Defines acute-on-chronic decompensation syndrome and excludes overt GI bleed.',
            },
            {
              id: 'o5-l10-m-n13',
              sectionHeading: 'Telegraphic Acute Chart — Critical Labs',
              rawNoteText: 'Ix bloods: Bili 94, INR 1.9, Alb 25, Na 129, Plt 78, Cr 148 (baseline 84 -> AKI).',
              expectedDecision: 'keep',
              clinicalKeywords: ['bilirubin 94', 'inr 1.9', 'albumin 25', '129', '148'],
              triageRationale: 'Multi-organ synthetic failure, hyponatraemia, and AKI drive tertiary transfer.',
            },
            {
              id: 'o5-l10-m-n14',
              sectionHeading: 'Telegraphic Acute Chart — Ascitic Tap',
              rawNoteText: 'Diagnostic ascitic tap today: PMN 320/mm^3 -> confirmed SBP (> 250 threshold); C&S pending.',
              expectedDecision: 'keep',
              clinicalKeywords: ['320', 'paracentesis', 'peritonitis'],
              triageRationale: 'Objective diagnostic confirmation of spontaneous bacterial peritonitis.',
            },
            {
              id: 'o5-l10-m-n15',
              sectionHeading: 'Telegraphic Acute Chart — Acute Rx Started',
              rawNoteText: 'Rx: HELD spironolactone + furosemide; STARTED IV cefotaxime 2 g TDS + IV 20% albumin 1.5 g/kg + PO lactulose 30 mL TDS.',
              expectedDecision: 'keep',
              clinicalKeywords: ['spironolactone', 'cefotaxime 2 g', 'albumin', 'lactulose 30 mL'],
              triageRationale: 'Confirms guideline SBP antimicrobial, albumin, diuretic hold, and HE therapy.',
            },
            {
              id: 'o5-l10-m-n16',
              sectionHeading: 'Telegraphic Acute Chart — Obs & Transfer Goal',
              rawNoteText: 'Obs: BP 104/62, HR 96, T 37.9°C; wife updated. Plan: urgent liver transfer (SBP/AKI/HE, paracentesis, transplant Ax).',
              expectedDecision: 'keep',
              clinicalKeywords: ['104/62', '37.9°C', 'transplant'],
              triageRationale: 'Current haemodynamics, family alignment, and explicit tertiary transfer goals.',
            },
            {
              id: 'o5-l10-m-n17',
              sectionHeading: 'Telegraphic Acute Chart — Routine (Distractor)',
              rawNoteText: 'Ix routine: Normal amylase 42 U/L and normal serum lipase; thyroid TSH 1.8.',
              expectedDecision: 'omit',
              clinicalKeywords: ['amylase 42', 'lipase'],
              triageRationale: 'Normal routine pancreatic/thyroid checks add unnecessary length.',
            },
            {
              id: 'o5-l10-m-n18',
              sectionHeading: 'Telegraphic Acute Chart — Childhood (Distractor)',
              rawNoteText: 'PMHx remote: Childhood tonsillectomy aged 8; uncomplicated appendicectomy aged 19.',
              expectedDecision: 'omit',
              clinicalKeywords: ['tonsillectomy', 'appendicectomy'],
              triageRationale: 'Remote benign childhood surgeries have zero acute hepatology relevance.',
            },
            {
              id: 'o5-l10-m-n19',
              sectionHeading: 'Telegraphic Acute Chart — Transport Log (Distractor)',
              rawNoteText: 'Porter booked for inter-hospital ambulance trolley transfer via West Entrance.',
              expectedDecision: 'omit',
              clinicalKeywords: ['west entrance', 'porter'],
              triageRationale: 'Hospital logistics trivia must be excluded.',
            },
            {
              id: 'o5-l10-m-n20',
              sectionHeading: 'Telegraphic Acute Chart — Diet Note (Distractor)',
              rawNoteText: 'Declined lunchtime lentil soup due to mild nausea; sipped apple juice.',
              expectedDecision: 'omit',
              clinicalKeywords: ['lentil soup', 'apple juice'],
              triageRationale: 'Minor meal trivia adds clutter to an urgent tertiary transfer.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'SVR', expansion: 'sustained viral response (hepatitis C cure)' },
            { shorthand: 'SBP', expansion: 'spontaneous bacterial peritonitis' },
            { shorthand: 'HE', expansion: 'hepatic encephalopathy' },
            { shorthand: 'PMN', expansion: 'polymorphonuclear neutrophils (ascitic cell count)' },
            { shorthand: 'AKI', expansion: 'acute kidney injury' },
            { shorthand: 'EtOH', expansion: 'alcohol' },
            { shorthand: 'IV / TDS', expansion: 'intravenous / three times daily' },
            { shorthand: 'NKDA', expansion: 'no known drug allergies' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: '3/12 ago', parameterLabel: 'Baseline Creatinine', valueText: '84 micromol/L (baseline renal function)', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: '14/12 ago', parameterLabel: 'Surveillance OGD', valueText: 'Small Grade 1 oesophageal varices; nil bleeding', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Today 09:30', parameterLabel: 'Vitals (AMU)', valueText: 'BP 104/62 mmHg; HR 96 bpm; Temp 37.9°C; SpO2 97% RA', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 09:45', parameterLabel: 'Neuro / HE Grade', valueText: 'Sleep-wake reversal + mild asterixis (Grade 2 HE)', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Bilirubin / Albumin', valueText: 'Bilirubin 94 micromol/L; Albumin 25 g/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'INR / Platelets', valueText: 'INR 1.9; Platelets 78 x 10^9/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Creatinine / Sodium', valueText: 'Cr 148 micromol/L (AKI); Na+ 129 mmol/L', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:30', parameterLabel: 'Ascitic Fluid PMN', valueText: '320 neutrophils/mm^3 -> SBP confirmed', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:45', parameterLabel: 'Antibiotic & Albumin', valueText: 'IV cefotaxime 2 g TDS + IV 20% albumin 1.5 g/kg started', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:45', parameterLabel: 'Diuretics & Lactulose', valueText: 'Spironolactone/furosemide HELD; PO lactulose 30 mL TDS', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Chest X-Ray', valueText: 'Clear lung fields; nil consolidation', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Fasting Glucose', valueText: '5.1 mmol/L (normal)', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Today 10:10', parameterLabel: 'Amylase / TSH', valueText: 'Amylase 42 U/L; TSH 1.8 mIU/L (normal)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `Dr. Richard Sterling
Consultant Hepatologist
Regional Liver & Hepatology Unit
King’s Metropolitan Hospital
100 Regent Street

30 May 2026

Dear Dr. Sterling,

Re: Mr. Sohail Akhtar, DOB: 18/03/1971

I am writing to arrange the urgent transfer of Mr. Sohail Akhtar for specialist inpatient hepatology management of acute-on-chronic decompensated cirrhosis complicated by spontaneous bacterial peritonitis and acute kidney injury.

Mr. Akhtar has a background of hepatitis C-related cirrhosis (sustained viral response in 2021; five years alcohol abstinent) with Grade 1 oesophageal varices on prior endoscopy. Over the past two weeks, he developed tense ascites and scleral jaundice, progressing over 48 hours to sleep-wake reversal and mild asterixis (Grade 2 hepatic encephalopathy).

Investigations revealed bilirubin 94 micromol/L, INR 1.9, albumin 25 g/L, sodium 129 mmol/L, platelets 78 x 10^9/L, and creatinine 148 micromol/L (baseline 84). Diagnostic paracentesis confirmed spontaneous bacterial peritonitis with 320 neutrophils/mm^3. Observations show BP 104/62 mmHg, HR 96 bpm, and temperature 37.9°C, with no gastrointestinal bleeding and no drug allergies.

We withheld spironolactone and furosemide and initiated intravenous cefotaxime 2 g three times daily, intravenous 20% human albumin (1.5 g/kg), and oral lactulose 30 mL three times daily. His wife has been updated.

Please accept urgent tertiary transfer for ongoing SBP, AKI, and encephalopathy care, therapeutic paracentesis review, and long-term transplant evaluation.

Yours sincerely,

Dr. Omar Farooq
Internal Medicine Registrar`,
          modelBodyWordCount: 185,
        },
        nursing: {
          profession: 'nursing',
          caseTitle: 'Multi-Trauma Step-Down Rehabilitation — Nursing Care Handover',
          patientHeaderLine: 'Mr. Daniel Osei, DOB: 14/11/1987 (38 years)',
          recipientNameAndTitle: 'The Charge Nurse, Inpatient Neuro-Orthopaedic Rehabilitation Unit',
          recipientAddressLines: [
            'St. Andrew’s Rehabilitation Hospital',
            '25 Recovery Drive',
          ],
          recipientAudience: 'peer_clinician',
          letterGenre: 'discharge_continuity_handover',
          writingTaskInstruction:
            'Using the case notes below, write a structured step-down nursing handover letter to the Charge Nurse at the Inpatient Rehabilitation Unit detailing Mr. Daniel Osei’s multi-trauma recovery, orthopaedic weight-bearing limits, wound/skin care, pain/DVT regimen, and psychological support needs.',
          expectedPurposeVerbsAndKeywords: [
            'hand over',
            'transfer',
            'rehabilitation',
            'multi-trauma',
            'nursing',
          ],
          caseNotes: [
            {
              id: 'o5-l10-n-n1',
              sectionHeading: 'Injury & Acute Course Summary',
              rawNoteText:
                '14 days post-motorcycle collision causing right tibial shaft open fracture (intramedullary nail fixation), two undisplaced left rib fractures, and mild concussion (normal repeat CT brain; now GCS 15/15 and medically stable).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['motorcycle', 'tibial', 'rib fractures', 'gcs 15'],
              triageRationale:
                'Synthesize the multi-system trauma course succinctly so rehab nurses grasp the full injury scope.',
            },
            {
              id: 'o5-l10-n-n2',
              sectionHeading: 'Mobility & Weight-Bearing Precautions',
              rawNoteText:
                'Strict non-weight-bearing on right leg for further 4 weeks; currently transfers bed-to-chair with two-assist and sliding board; requires daily physiotherapy/occupational therapy progression toward elbow crutches.',
              expectedDecision: 'keep',
              clinicalKeywords: ['non-weight-bearing', '4 weeks', 'sliding board', 'crutches'],
              triageRationale:
                'Prevents hardware failure and defines exact safe manual-handling requirements.',
            },
            {
              id: 'o5-l10-n-n3',
              sectionHeading: 'Wound & Skin Integrity',
              rawNoteText:
                'Right anterior tibial surgical wound healing cleanly with dissolving sutures (light dry dressing changed every 3 days); sacral skin intact (Waterlow score 15 — pressure-relieving mattress and 4-hourly turns required).',
              expectedDecision: 'keep',
              clinicalKeywords: ['tibial', 'dissolving sutures', 'waterlow 15', 'pressure-relieving'],
              triageRationale:
                'Prevents pressure injury and specifies exact dressing frequency.',
            },
            {
              id: 'o5-l10-n-n4',
              sectionHeading: 'Medications, Analgesia & DVT Prophylaxis',
              rawNoteText:
                'Regular paracetamol 1 g four times daily, ibuprofen 400 mg three times daily with omeprazole 20 mg once daily, and oral oxycodone 5 mg every 4 to 6 hours as required prior to physiotherapy (weaning cleanly); subcutaneous enoxaparin 40 mg once daily until full mobility; allergic to codeine (severe vomiting).',
              expectedDecision: 'keep',
              clinicalKeywords: ['paracetamol 1 g', 'oxycodone 5 mg', 'enoxaparin 40 mg', 'codeine'],
              triageRationale:
                'Safe analgesia timing around physiotherapy, ongoing VTE prophylaxis, and allergy alert.',
            },
            {
              id: 'o5-l10-n-n5',
              sectionHeading: 'Psychosocial & Sleep Needs',
              rawNoteText:
                'Experiencing occasional accident flashbacks and low mood regarding temporary inability to work as a self-employed electrician; consented to inpatient rehabilitation psychology support; sister visits evenings and coordinates home equipment.',
              expectedDecision: 'keep',
              clinicalKeywords: ['flashbacks', 'low mood', 'psychology', 'sister'],
              triageRationale:
                'Post-trauma psychological distress directly impacts rehabilitation engagement.',
            },
            {
              id: 'o5-l10-n-n6',
              sectionHeading: 'Requested Rehab Nursing Priorities',
              rawNoteText:
                'Maintain non-weight-bearing transfers, pressure-area protection, pre-physio analgesia weaning, wound monitoring, and early psychology review.',
              expectedDecision: 'keep',
              clinicalKeywords: ['pressure', 'weaning', 'psychology'],
              triageRationale:
                'Summarizes holistic nursing goals cleanly.',
            },
            {
              id: 'o5-l10-n-n7',
              sectionHeading: 'ICU Early Logistics',
              rawNoteText:
                'Spent initial 48 hours in Major Trauma HDU Bed 2 before moving to Orthopaedic Ward 5A.',
              expectedDecision: 'omit',
              clinicalKeywords: ['hdu bed 2', 'ward 5a'],
              triageRationale:
                'Internal bed history adds clutter without changing rehabilitation care.',
            },
            {
              id: 'o5-l10-n-n8',
              sectionHeading: 'Past Childhood History',
              rawNoteText:
                'Mild childhood eczema resolved by age 10; childhood mumps.',
              expectedDecision: 'omit',
              clinicalKeywords: ['childhood eczema', 'mumps'],
              triageRationale:
                'Resolved childhood conditions are irrelevant.',
            },
            {
              id: 'o5-l10-n-n9',
              sectionHeading: 'Personal Hobbies',
              rawNoteText:
                'Supports local rugby team and plays acoustic guitar.',
              expectedDecision: 'omit',
              clinicalKeywords: ['rugby team', 'acoustic guitar'],
              triageRationale:
                'Non-clinical hobbies should be omitted.',
            },
            {
              id: 'o5-l10-n-n10',
              sectionHeading: 'Normal Routine Labs',
              rawNoteText:
                'Pre-transfer renal function, liver panel, and electrolytes all within normal limits.',
              expectedDecision: 'omit',
              clinicalKeywords: ['liver panel', 'electrolytes'],
              triageRationale:
                'Unremarkable routine metabolic labs do not guide step-down nursing.',
            },
            {
              id: 'o5-l10-n-n11',
              sectionHeading: 'Telegraphic Trauma Chart — Injuries (D14)',
              rawNoteText: 'D14 post RTC (motorcycle): R open tibial shaft # (IM nail), 2x undisplaced L rib #, mild concussion (repeat CTB normal, GCS 15/15).',
              expectedDecision: 'synthesize',
              clinicalKeywords: ['motorcycle', 'tibial', 'rib fractures', 'gcs 15'],
              triageRationale: 'Synthesizes full acute multi-trauma profile and confirmed neurological stability.',
            },
            {
              id: 'o5-l10-n-n12',
              sectionHeading: 'Telegraphic Trauma Chart — Ortho & Mobility',
              rawNoteText: 'Ortho: Strict NWB R leg x4/52; currently 2x assist + sliding board bed-to-chair -> PT progression to elbow crutches.',
              expectedDecision: 'keep',
              clinicalKeywords: ['non-weight-bearing', 'sliding board', 'elbow crutches'],
              triageRationale: 'Core orthopaedic hardware-protection and manual-handling orders.',
            },
            {
              id: 'o5-l10-n-n13',
              sectionHeading: 'Telegraphic Trauma Chart — Wound & Skin',
              rawNoteText: 'R ant tibial wound clean (dissolving sutures; dry dressing q3/7); sacrum intact, Waterlow 15 -> pressure mattress + 4-hrly turns.',
              expectedDecision: 'keep',
              clinicalKeywords: ['dissolving sutures', 'waterlow 15', 'pressure-relieving'],
              triageRationale: 'Specific dressing interval and pressure-ulcer prevention plan.',
            },
            {
              id: 'o5-l10-n-n14',
              sectionHeading: 'Telegraphic Trauma Chart — Analgesia & VTE',
              rawNoteText: 'Rx: Paracetamol 1 g QDS, ibuprofen 400 mg TDS + omeprazole 20 mg OD, weaning PRN oxycodone 5 mg pre-PT; SC enoxaparin 40 mg OD.',
              expectedDecision: 'keep',
              clinicalKeywords: ['paracetamol 1 g', 'ibuprofen 400 mg', 'oxycodone 5 mg', 'enoxaparin 40 mg'],
              triageRationale: 'Multimodal pre-physio analgesia weaning and VTE prophylaxis continuity.',
            },
            {
              id: 'o5-l10-n-n15',
              sectionHeading: 'Telegraphic Trauma Chart — Allergy Alert',
              rawNoteText: 'ALLERGY ALERT: Codeine -> severe vomiting (must avoid all codeine-containing analgesics).',
              expectedDecision: 'keep',
              clinicalKeywords: ['codeine', 'vomiting'],
              triageRationale: 'High-safety medication allergy directly relevant to step-down pain control.',
            },
            {
              id: 'o5-l10-n-n16',
              sectionHeading: 'Telegraphic Trauma Chart — Psychosocial',
              rawNoteText: 'Psych: Accident flashbacks + low mood; consented to inpatient rehab psychology; sister visits evenings for support.',
              expectedDecision: 'keep',
              clinicalKeywords: ['flashbacks', 'low mood', 'psychology', 'sister'],
              triageRationale: 'Essential trauma-informed psychological support and family involvement.',
            },
            {
              id: 'o5-l10-n-n17',
              sectionHeading: 'Telegraphic Trauma Chart — Routine Obs (Distractor)',
              rawNoteText: 'Pre-transfer NEWS2 0: BP 124/74, HR 70, RR 15, SpO2 98% RA, Temp 36.6°C.',
              expectedDecision: 'omit',
              clinicalKeywords: ['124/74', 'news2 0'],
              triageRationale: 'Routine normal pre-transfer observations add unnecessary word count.',
            },
            {
              id: 'o5-l10-n-n18',
              sectionHeading: 'Telegraphic Trauma Chart — Catering (Distractor)',
              rawNoteText: 'Ward diet: Good appetite; prefers grilled chicken wraps and decaf coffee.',
              expectedDecision: 'omit',
              clinicalKeywords: ['chicken wraps', 'decaf coffee'],
              triageRationale: 'Dietary menu preferences are non-clinical trivia.',
            },
            {
              id: 'o5-l10-n-n19',
              sectionHeading: 'Telegraphic Trauma Chart — Routine FBC (Distractor)',
              rawNoteText: 'Pre-transfer Hb 12.8 g/dL, WCC 6.9, platelets 265 (all stable WNL).',
              expectedDecision: 'omit',
              clinicalKeywords: ['wcc 6.9', 'platelets 265'],
              triageRationale: 'Normal routine haematology labs do not alter rehab nursing care.',
            },
            {
              id: 'o5-l10-n-n20',
              sectionHeading: 'Telegraphic Trauma Chart — Transport (Distractor)',
              rawNoteText: 'Non-emergency ambulance booked for 13:30 transfer from Ward 5A discharge lounge.',
              expectedDecision: 'omit',
              clinicalKeywords: ['13:30', 'discharge lounge'],
              triageRationale: 'Transport scheduling logistics must be omitted.',
            },
          ],
          shorthandGlossary: [
            { shorthand: 'RTC / D14', expansion: 'road traffic collision / Day 14 post-injury' },
            { shorthand: 'IM nail', expansion: 'intramedullary nail fixation' },
            { shorthand: 'CTB / GCS', expansion: 'CT brain scan / Glasgow Coma Scale' },
            { shorthand: 'NWB / 4/52', expansion: 'non-weight-bearing / 4 weeks' },
            { shorthand: 'q3/7', expansion: 'every 3 days' },
            { shorthand: 'QDS / TDS / OD', expansion: 'four / three / once daily (write in full in letters)' },
            { shorthand: 'VTE / SC', expansion: 'venous thromboembolism / subcutaneous' },
            { shorthand: 'NEWS2 / WNL', expansion: 'National Early Warning Score 2 / within normal limits' },
          ],
          serialLabOrVitalRows: [
            { timestampLabel: 'Day 0', parameterLabel: 'Injury & Fixation', valueText: 'Open R tibial shaft # (IM nail), 2x L rib #, mild concussion', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 2', parameterLabel: 'Repeat CT Brain / GCS', valueText: 'Normal CT brain; GCS 15/15', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 7', parameterLabel: 'Oxycodone Requirement', valueText: 'Oxycodone 10 mg q4h -> now weaning cleanly to 5 mg PRN pre-PT', clinicalSignificance: 'trend_synthesize' },
            { timestampLabel: 'Day 12', parameterLabel: 'R Tibial Wound Check', valueText: 'Clean, dry, dissolving sutures; change dry dressing q3/7', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 13', parameterLabel: 'Waterlow Pressure Score', valueText: 'Waterlow 15 (high risk) — pressure-relieving mattress + 4-hrly turns', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 13', parameterLabel: 'PT Transfer Status', valueText: 'Strict NWB R leg x4/52; 2x assist + sliding board -> elbow crutches', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 14', parameterLabel: 'Analgesia Regimen', valueText: 'Paracetamol 1 g QDS + ibuprofen 400 mg TDS + omeprazole 20 mg OD + PRN oxycodone 5 mg', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 14', parameterLabel: 'VTE Prophylaxis', valueText: 'SC enoxaparin 40 mg OD until full mobility', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 14', parameterLabel: 'Allergy Alert', valueText: 'Codeine -> severe vomiting', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 14', parameterLabel: 'Psychological Screen', valueText: 'Accident flashbacks + low mood; consented to psychology review', clinicalSignificance: 'critical_keep' },
            { timestampLabel: 'Day 14', parameterLabel: 'Pre-Transfer NEWS2', valueText: 'NEWS2 0 — BP 124/74; HR 70; SpO2 98% RA; T 36.6°C', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 14', parameterLabel: 'Routine U&Es / LFT', valueText: 'Normal renal, liver, and electrolyte panels', clinicalSignificance: 'normal_omit' },
            { timestampLabel: 'Day 14', parameterLabel: 'Routine FBC', valueText: 'Hb 12.8 g/dL; WCC 6.9; Plt 265 (normal)', clinicalSignificance: 'normal_omit' },
          ],
          modelGradeALetter: `The Charge Nurse
Inpatient Neuro-Orthopaedic Rehabilitation Unit
St. Andrew’s Rehabilitation Hospital
25 Recovery Drive

30 May 2026

Dear Charge Nurse,

Re: Mr. Daniel Osei, DOB: 14/11/1987

I am writing to hand over the step-down nursing care of Mr. Daniel Osei, who is transferring today for intensive inpatient rehabilitation 14 days after a multi-trauma motorcycle collision.

Mr. Osei sustained an open right tibial shaft fracture treated with intramedullary nailing, two undisplaced left rib fractures, and a mild concussion. He is now medically stable with normal repeat brain CT and GCS 15/15. He remains strictly non-weight-bearing on his right leg for four more weeks, currently transferring bed-to-chair with two-person assistance and a sliding board while progressing toward elbow crutches.

His right tibial wound is healing cleanly with dissolving sutures under a dry dressing changed every three days. Sacral skin remains intact, although a Waterlow 15 score requires a pressure-relieving mattress and four-hourly repositioning.

Current medications comprise paracetamol 1 g four times daily, ibuprofen 400 mg three times daily with omeprazole 20 mg once daily, weaning pre-physiotherapy oxycodone 5 mg as required, and subcutaneous enoxaparin 40 mg once daily. Please note a severe vomiting allergy to codeine.

He has experienced accident flashbacks and low mood and consented to psychology review, supported by his sister. Please continue non-weight-bearing transfers, pressure protection, analgesia weaning, and psychology linkage.

Yours faithfully,

Nurse Bilal Ahmed
Major Trauma Ward Nurse`,
          modelBodyWordCount: 196,
        },
      },
    },
    genomeRecall: {
      title: '90-Second Capstone 6-Criterion Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o5-l10-r1',
          question:
            'Which two OET Writing criteria totals equal the maximum raw score of 38?',
          options: [
            'Purpose (0–3) plus five 0–7 criteria (Content, Conciseness & Clarity, Genre & Style, Organisation & Layout, Language)',
            'Four 0–9 criteria like IELTS Writing',
            'Six 0–6 criteria totaling 36',
            'Two 0–10 criteria plus grammar',
          ],
          correctAnswer:
            'Purpose (0–3) plus five 0–7 criteria (Content, Conciseness & Clarity, Genre & Style, Organisation & Layout, Language)',
          errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          explanation:
            'Official OET Writing is scored on 6 criteria: Purpose (0–3) + 5 criteria (0–7 each) = 38 raw points mapped to 0–500.',
        },
        {
          id: 'o5-l10-r2',
          question:
            'Which regulator requires 350 (Grade B) in Writing versus 300 (Grade C+) in Writing?',
          options: [
            'UK GMC and Australia AHPRA require 350 (B); UK NMC and US ECFMG accept 300 (C+) in Writing',
            'All regulators accept 250 in Writing',
            'UK NMC requires 450 in Writing',
            'Australia AHPRA accepts 300 in Writing',
          ],
          correctAnswer:
            'UK GMC and Australia AHPRA require 350 (B); UK NMC and US ECFMG accept 300 (C+) in Writing',
          errorGenomeId: 'eg_oet_03_buried_letter_purpose',
          explanation:
            'Clearing 350 (Grade B) unlocks both UK GMC / AHPRA and gives a comfortable safety cushion for NMC / ECFMG.',
        },
        {
          id: 'o5-l10-r3',
          question:
            'During the final 5 minutes of the 45-minute OET Writing exam, what is the smartest order of self-audit?',
          options: [
            'Verify Paragraph-1 purpose -> check 180–200 body word count & zero distractors -> verify tenses & patient-safe SI/dosage style',
            'Erase the whole letter and start over',
            'Add recipient address words to the body word count',
            'Insert Latin abbreviations to save words',
          ],
          correctAnswer:
            'Verify Paragraph-1 purpose -> check 180–200 body word count & zero distractors -> verify tenses & patient-safe SI/dosage style',
          errorGenomeId: 'eg_oet_09_drug_dosage_si_orthography',
          explanation:
            'A structured 4-point final audit eliminates every major ceiling trigger across all six criteria.',
        },
      ],
    },
  },
};

export function buildWritingAuthoredLessons(
  slots: readonly OetLessonCatalogItem[]
): Record<string, OetAuthoredLessonEntry> {
  const entries: Record<string, OetAuthoredLessonEntry> = {};
  for (const slot of slots) {
    const content = O5_CONTENT_BY_ID[slot.id];
    if (!content) continue;
    entries[slot.id] = { slot, content };
  }
  return entries;
}

