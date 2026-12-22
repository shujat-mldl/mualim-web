import type {
  OetAuthoredLessonContent,
  OetAuthoredLessonEntry,
  OetLessonCatalogItem,
} from '../../types/oet.ts';

/**
 * Wave OET-4 Authored Clinical Speaking Corpus:
 * Complete 5-Stage Clinical Apprenticeship content for all 10 profession-switched
 * Speaking OSCE lessons (o6-l1..o6-l10) across BOTH Medicine and Nursing tracks
 * (20 complete OSCE role-play cards with hidden Interlocutor Briefs for 2-Up Co-Op).
 */

const O6_CONTENT_BY_ID: Record<string, OetAuthoredLessonContent> = {
  /* ==========================================================================
   * O6-L1 — 3-Minute Role-Play Card Annotation & Warm Agenda Setting (A1/C1)
   * ======================================================================== */
  'o6-l1': {
    wardBriefing: {
      clinicalContextLabel: '3-Minute Card Annotation & Warm Consultation Opening (A1 / C1)',
      examPaperLabel: 'OET Speaking · 3m Prep + 5m Role-Play Consultation (Medicine & Nursing)',
      timeBudgetLabel: '36 min (3m Card Prep + 5m Multi-Turn OSCE)',
      targetCriteria: ['A1 Initiating Warmly', 'C1 Agenda & Sequencing', 'Fluency (0–6)'],
      cPlusPlateauTrap:
        'Jumping straight into clinical interrogation ("Tell me your symptoms quickly") without introducing your role, confirming who the patient is, or setting a calm shared agenda—losing A1 and C1 marks in the first 15 seconds.',
      gradeBPlusClinicalShift:
        'Use the 3-minute prep to circle Setting, Relationship (new vs. known), and Emotional Cue; open with warm greeting + name + role + collaborative agenda check ("First we can hear what has been troubling you, and then plan next steps together—how does that sound?").',
      briefingAudioScript:
        'Welcome to Module O6, Lesson 1. Your first twenty seconds set the tone for the entire five-minute OET Speaking role-play. During your three-minute prep, never try to memorize a speech. Circle the setting, check whether this is a new or known patient, and plan a warm opening that invites the patient into a shared agenda.',
      strategyMicroCheck: {
        question:
          'You are meeting a newly referred 34-year-old woman in an Outpatient Neurology Clinic for worsening migraines. Which opening earns A1 & C1 3/3?',
        trapOption:
          'Sit down please. Do you have aura, nausea, or vomiting, and have you taken triptans?',
        shiftOption:
          'Hello Ms. Brooks, I’m Dr. Ali from the neurology clinic. Thank you for coming in today—first I’d love to hear how these headaches have been affecting you, and then we can look at a management plan together. How does that sound?',
        explanation:
          'Combines warm name-and-role introduction (A1), collaborative signposted agenda (C1), and permission check before questioning.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u6',
          coreLessonId: 'u6-l1',
          prerequisiteSkillLabel: 'Confident Opening & Signposting',
        },
      ],
      urduBriefingGloss:
        'او ای ٹی اسپیکنگ کے ابتدائی 3 منٹ میں مکمل تقریر رٹنے کے بجائے سیٹنگ، مریض سے تعلق، اور جذباتی اشارہ نشان زد کریں۔ پہلے 20 سیکنڈ میں اپنا تعارف کرائیں اور مریض کے ساتھ مشاورت کا ایجنڈا طے کریں۔',
    },
    pragmaticShift: {
      title: 'Abrupt OPD Interrogation vs. Warm Collaborative Agenda Setting',
      clinicalRationale:
        'Busy hospital clinics train clinicians to jump straight to closed checklists. OET assessors explicitly score A1 (initiating warmly) and C1 (negotiating an agreed structure) from Turn 1.',
      opdTrapSpecimen: {
        label: 'Abrupt Checklist Opening (Relationship A = 1/3)',
        quote:
          'Next patient please. You are here for gallbladder surgery tomorrow. Have you fasted and signed the consent form?',
        whyItLosesMarks:
          'Skips introduction, ignores patient anxiety before surgery, and fires a closed administrative demand.',
      },
      patientCenteredModel: {
        label: 'Warm Calgary-Cambridge Opening (A1 & C1 = 3/3)',
        quote:
          'Good morning Mr. Patel, I’m Nurse Hina, looking after you on the surgical ward today. First let’s walk through a few pre-operation checks together and leave plenty of time for any questions on your mind—how does that sound?',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Establishes role warmly, signposts the visit clearly, and puts the patient at ease immediately.',
      },
      urduContrastiveNote:
        'فوری سوالات شروع کرنے سے پہلے سلام، اپنا نام و عہدہ، اور بات چیت کا واضح خاکہ بیان کر کے مریض کا اعتماد حاصل کریں۔',
      keyTakeawayRule:
        '3-Min Prep Anchor: Setting + New/Known Relationship + Warm Name/Role + Shared Agenda Check.',
      verificationCheck: {
        question:
          'Which detail is MOST useful to jot on your 3-minute Role-Play Card scratchpad?',
        options: [
          'A 200-word memorized essay to read off the card',
          'Warm opening phrase, 1 plain-English explanation analogy, and 1 chunk-and-check question',
          'Complex Latin pathology terms to impress the assessor',
        ],
        correctAnswer:
          'Warm opening phrase, 1 plain-English explanation analogy, and 1 chunk-and-check question',
        explanation:
          'Concise cue notes keep your consultation natural, conversational, and responsive to the patient’s actual feelings.',
      },
    },
    triageSprint: {
      title: 'Opening & Agenda Calibration Sprint',
      instruction:
        'Classify each clinician opening line as Strong A1/C1 Opening or Abrupt C+ Trap.',
      categories: ['Strong A1/C1 Opening', 'Abrupt / Checklist Trap'],
      items: [
        {
          id: 'o6-l1-t1',
          clinicalSnippet:
            'Good afternoon Ms. Brooks, I’m Dr. Tariq. First I’d like to hear your experience with these headaches so we can plan relief that fits your routine—is that okay?',
          contextTag: 'Medicine Opening',
          correctCategory: 'Strong A1/C1 Opening',
          criterionCode: 'A1 / C1',
          explanation:
            'Warm greeting, clear role, transparent agenda, and respectful check-in.',
        },
        {
          id: 'o6-l1-t2',
          clinicalSnippet:
            'Your GP referred you for migraines. How many per week, what side, and do lights hurt?',
          contextTag: 'Interrogation Start',
          correctCategory: 'Abrupt / Checklist Trap',
          criterionCode: 'EG-OET-05',
          explanation:
            'No introduction, no agenda, and an immediate 3-part stacked checklist.',
        },
        {
          id: 'o6-l1-t3',
          clinicalSnippet:
            'Hello Mr. Patel, I’m Nurse Sana on the surgical admissions unit. I can see you look a little tense—before we go through your checklists, what’s on your mind about tomorrow’s procedure?',
          contextTag: 'Nursing Pre-Op',
          correctCategory: 'Strong A1/C1 Opening',
          criterionCode: 'A1 / A2 / B1',
          explanation:
            'Spots non-verbal tension immediately and invites patient concerns before paperwork.',
        },
        {
          id: 'o6-l1-t4',
          clinicalSnippet:
            'Don’t worry at all, gallbladder surgery is super routine and nothing can go wrong.',
          contextTag: 'Dismissive Start',
          correctCategory: 'Abrupt / Checklist Trap',
          criterionCode: 'EG-OET-06',
          explanation:
            'Premature false reassurance shuts down genuine patient concerns.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Role-Play Card Studio — Migraine Clinic Opening vs. Pre-Op Surgical Admission',
      instructions:
        'Use the 3-minute annotator to plan your opening and key lay explanations, then complete all 3 cue-responsive consultation turns (Solo AI Patient or 2-Up Colleague OSCE Co-Op).',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Newly Referred Adult Migraine Clinic — Warm Agenda & Trigger Exploration',
          clinicalSetting: 'Outpatient Neurology Clinic',
          patientPersonaName: 'Ms. Claire Brooks, 34',
          patientGender: 'female',
          relationshipType: 'new_patient',
          candidateBackgroundText:
            'You are a doctor in an outpatient neurology clinic meeting Ms. Claire Brooks, a 34-year-old primary school teacher referred by her GP for worsening throbbing headaches (now 8 to 10 days per month). She takes over-the-counter ibuprofen almost daily and looks anxious that she might have a brain tumour.',
          candidateTaskBullets: [
            'Greet Ms. Brooks warmly, introduce your role, and agree a clear consultation agenda (A1 / C1).',
            'Explore her main headache pattern and uncover her underlying worry about a brain tumour using open, single-focus questions (B1 / D1).',
            'Explain clearly why daily painkillers can trigger rebound headaches and outline a gentle preventive option without unexplained jargon (E2 / E3).',
            'Agree a realistic headache diary and follow-up plan collaboratively (A4 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Claire Brooks, 34. You feel embarrassed wasting a specialist’s time, yet secretly you are terrified because your aunt had a brain tumour years ago. You take ibuprofen nearly every morning just to survive teaching noisy classes. If the doctor rushes or asks three questions at once, stay guarded; if they validate your fear warmly, share your aunt’s story and ask whether you need a brain scan.',
          forbiddenUnexplainedJargon: [
            'medication-overuse cephalalgia',
            'photophobia',
            'prophylaxis',
            'intracranial lesion',
            'triptan vasoconstriction',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l1-m-ice-1',
              cueLabel: 'Adherence Secret: Taking ibuprofen nearly every morning to survive noisy classes',
              trustThreshold: 0.55,
              topicProbeKeywords: ['painkiller', 'ibuprofen', 'tablets', 'morning', 'teaching', 'triggers'],
              guardedHesitationReply:
                'I take normal shop painkillers when the headache starts up, Doctor — nothing prescription, just enough to get through lessons.',
              unlockedDisclosureText:
                'Honestly, Doctor, I have been swallowing ibuprofen almost every single morning before school just to survive teaching noisy classes without cancelling lessons.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l1-m-ice-2',
              cueLabel: 'Hidden Fear: Aunt died of a brain tumour — secretly wants a brain scan',
              trustThreshold: 0.68,
              topicProbeKeywords: ['tumour', 'tumor', 'cancer', 'scan', 'aunt', 'scared', 'worried'],
              guardedHesitationReply:
                'I feel a bit silly wasting a specialist’s time on headaches, Doctor... it is probably just stress, right?',
              unlockedDisclosureText:
                'What I have been too scared to say out loud is that my aunt had a brain tumour years ago, and every time my vision blurs I panic that something sinister is growing inside my head and wonder if I need a scan.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l1-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Greeting, Role & Shared Agenda (A1 / C1 / D1)',
              targetIndicatorCodes: ['A1', 'C1', 'D1'],
              patientCueText:
                'Hello Doctor. Sorry, I’m a bit nervous coming to a hospital neurology clinic—my GP sent me because these headaches have really taken over my weeks lately.',
              patientHiddenContextForCoop:
                'Sound tense and apologetic; wait for the doctor to reassure you and invite your story before mentioning your aunt.',
              expectedTaskGoal:
                'Introduce yourself warmly, validate her nervousness, agree a clear agenda, and ask one open question inviting her headache story.',
              requiredTaskKeywords: ['neurology', 'headaches', 'agenda', 'plan'],
              gradeBPlusClinicianModel:
                'Hello Ms. Brooks, I’m Dr. Ali from the neurology clinic, and please don’t apologize at all—it’s completely natural to feel nervous at a hospital appointment. First I’d love to hear how these headaches have been affecting you, and then we can build a clear plan together. How does that sound, and could you tell me how they’ve been impacting your days?',
            },
            {
              id: 'o6-l1-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · ICE Exploration & Rebound Headache Explanation (A2 / B2 / E2)',
              targetIndicatorCodes: ['A2', 'B2', 'E2'],
              patientCueText:
                'Honestly, I’m taking ibuprofen almost every morning just to get through teaching, and my biggest secret worry is that because they’re getting more frequent, could this be a brain tumour like my aunt had?',
              patientHiddenContextForCoop:
                'Reveal your aunt’s brain tumour fear and daily ibuprofen habit; listen closely to see if the doctor dismisses you or validates your fear first.',
              expectedTaskGoal:
                'Validate her fear of a brain tumour empathetically, address why her pattern fits classic migraine plus medication-overuse rebound headaches in plain English, and check understanding.',
              requiredTaskKeywords: ['understandable', 'rebound', 'ibuprofen', 'scan'],
              gradeBPlusClinicianModel:
                'Thank you for being so honest about that—given what your aunt went through, it’s completely understandable to feel anxious about a brain tumour. First, your examination shows reassuring signs that point strongly toward migraine rather than a tumour, and taking ibuprofen almost daily can actually trigger rebound headaches that keep the pain cycle going. Does that make sense so far, and would it help if we check whether a scan is needed?',
            },
            {
              id: 'o6-l1-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Collaborative Preventive Plan & Follow-Up Closure (A4 / C3 / E3)',
              targetIndicatorCodes: ['A4', 'C3', 'E3'],
              patientCueText:
                'That actually makes a lot of sense—I had no idea daily ibuprofen could make headaches worse. What can I safely do instead so I don’t miss school?',
              patientHiddenContextForCoop:
                'Sound relieved and receptive; agree to a gradual cut-down and preventive plan if proposed collaboratively.',
              expectedTaskGoal:
                'Propose a collaborative step-down from daily ibuprofen, introduce a daily preventive option and simple headache diary using graded modals, and summarise follow-up.',
              requiredTaskKeywords: ['preventive', 'diary', 'together', 'follow'],
              gradeBPlusClinicianModel:
                'I’m glad that brings some clarity. Together we can gradually ease off the daily ibuprofen while starting a gentle daily preventive medicine to calm those sensitive nerve pathways, alongside a targeted rescue tablet for tougher days. One helpful option might be keeping a quick headache diary so we can review your progress together in four weeks. How would you feel about starting with that plan?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Pre-Operative Cholecystectomy Admission — Warm Agenda & Fasting Clarity',
          clinicalSetting: 'Surgical Admissions Ward',
          patientPersonaName: 'Mr. Deepak Patel, 52',
          patientGender: 'male',
          relationshipType: 'new_patient',
          candidateBackgroundText:
            'You are a surgical ward nurse admitting Mr. Deepak Patel, aged 52, for elective keyhole gallbladder removal (laparoscopic cholecystectomy) tomorrow morning. He has never had general anaesthesia before, looks visibly restless, and is unsure whether to take his morning blood pressure tablet while fasting.',
          candidateTaskBullets: [
            'Greet Mr. Patel warmly, introduce your nursing role, and outline the admission agenda clearly (A1 / C1).',
            'Explore his specific worries about general anaesthesia and surgery using supportive open listening (A2 / B1 / B2).',
            'Explain fasting rules and morning blood pressure tablet guidance in clear plain English without jargon (E2 / E3).',
            'Reassure him about post-operative pain control and check his understanding before closing (C3 / E4).',
          ],
          interlocutorSecretBrief:
            'You are Deepak Patel, 52. This is your first-ever operation and you are quietly scared about not waking up from general anaesthesia. You also skipped your morning blood pressure tablet today because a neighbour told you not to swallow anything before surgery. Open up once the nurse acknowledges your restlessness warmly.',
          forbiddenUnexplainedJargon: [
            'nil by mouth',
            'aspiration pneumonitis',
            'laparoscopic cholecystectomy',
            'analgesia',
            'general endotracheal anaesthesia',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l1-n-ice-1',
              cueLabel: 'Medication Secret: Skipped morning blood-pressure tablet on neighbour’s advice',
              trustThreshold: 0.55,
              topicProbeKeywords: ['blood pressure', 'tablet', 'morning', 'fasting', 'water', 'medication'],
              guardedHesitationReply:
                'I followed the fasting sheet strictly from midnight, Nurse — nothing to eat or drink at all.',
              unlockedDisclosureText:
                'Actually, Nurse, I skipped my morning blood-pressure tablet today because my neighbour warned me not to swallow even a tiny sip of water before an operation.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l1-n-ice-2',
              cueLabel: 'Hidden Fear: First-ever operation — terrified of not waking up from anaesthesia',
              trustThreshold: 0.68,
              topicProbeKeywords: ['anaesthesia', 'sleep', 'wake up', 'scared', 'nervous', 'operation'],
              guardedHesitationReply:
                'It is my first time on a surgical ward, Nurse, so I am just a little jittery sitting in this gown.',
              unlockedDisclosureText:
                'To be completely honest, this is my first-ever operation and I barely slept last night because I am quietly terrified of going under general anaesthesia and not waking up.',
              targetIndicatorCode: 'A2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l1-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Ward Welcome & Shared Agenda (A1 / C1 / D1)',
              targetIndicatorCodes: ['A1', 'C1', 'D1'],
              patientCueText:
                'Hello Nurse. Sorry I keep pacing—I’ve never been admitted to hospital for an operation before and everything feels quite overwhelming.',
              patientHiddenContextForCoop:
                'Appear uneasy in the ward bay; look for warmth and a clear roadmap of what will happen next.',
              expectedTaskGoal:
                'Introduce yourself warmly, validate his pre-op nerves, signpost the admission steps, and invite his biggest question first.',
              requiredTaskKeywords: ['welcome', 'natural', 'step by step', 'mind'],
              gradeBPlusClinicianModel:
                'Welcome to the ward Mr. Patel—I’m Nurse Sana, and I’ll be looking after you today. It’s completely natural to feel overwhelmed before your very first operation. First, let’s go step by step through your routine admission checks and leave plenty of time for your questions—how does that sound, and what has been on your mind most about tomorrow?',
            },
            {
              id: 'o6-l1-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Anaesthetic Reassurance & Fasting Clarity (A2 / B2 / E2)',
              targetIndicatorCodes: ['A2', 'B2', 'E2'],
              patientCueText:
                'To be honest, I’m nervous about being put to sleep and waking up in pain—and I’m confused because my neighbour said not to take even my blood pressure tablet with water.',
              patientHiddenContextForCoop:
                'Share both fears: going under anaesthetic/pain, and confusion about your morning blood pressure pill.',
              expectedTaskGoal:
                'Validate his anxiety about sleep/pain, explain clearly why the stomach stays empty before keyhole surgery and confirm taking his blood pressure pill with a small sip of plain water, then check understanding.',
              requiredTaskKeywords: ['understandable', 'anaesthetist', 'water', 'pain'],
              gradeBPlusClinicianModel:
                'I can hear how worrying that feels, and it’s completely understandable to be nervous about going to sleep for the first time. Your anaesthetist will meet you beforehand and stay right beside you throughout, and we’ll keep your pain well controlled from the moment you wake. Next, regarding fasting, keeping your stomach empty protects your lungs, so stop solid food six hours before surgery, though it would be safest to take your morning blood pressure tablet with one small sip of plain water. Does that make sense so far?',
            },
            {
              id: 'o6-l1-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Confirming Next Steps & Teach-Back Closure (C3 / E3 / E5)',
              targetIndicatorCodes: ['C3', 'E3', 'E5'],
              patientCueText:
                'Oh, thank goodness—I’m really relieved I can take my blood pressure tablet with a sip of water and speak to the anaesthetist first.',
              patientHiddenContextForCoop:
                'Sound visibly calmer and ready to summarize your overnight fasting plan.',
              expectedTaskGoal:
                'Reinforce his calm summary via brief teach-back, outline tonight’s comfort plan, and invite any final questions.',
              requiredTaskKeywords: ['walk me through', 'call bell', 'questions', 'plan'],
              gradeBPlusClinicianModel:
                'I’m so glad that puts your mind at ease. Just to check I’ve explained clearly, could you walk me through what time you’ll stop eating and how you’ll take your morning blood pressure tablet? We’ll write that plan on your bedside card, and your call bell is right beside you if any questions come to mind tonight.',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second Opening & Agenda Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l1-r1',
          question:
            'Which Calgary-Cambridge indicator evaluates greeting the patient warmly and confirming their comfort and role?',
          options: [
            'A1 — Initiating the interaction appropriately',
            'E5 — Safety netting',
            'D4 — Summarizing history',
            'B3 — Picking up non-verbal cues only at the end',
          ],
          correctAnswer: 'A1 — Initiating the interaction appropriately',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'A1 measures warm, professional initiation calibrated to whether the patient is new or known.',
        },
        {
          id: 'o6-l1-r2',
          question:
            'What is the official preparation time before each 5-minute OET Speaking role-play?',
          options: ['3 minutes', '1 minute', '5 minutes', '10 minutes'],
          correctAnswer: '3 minutes',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'OET gives strictly 3 minutes to read and annotate each Role-Play Card before the 5-minute consultation starts.',
        },
        {
          id: 'o6-l1-r3',
          question:
            'What minimum Speaking score does Australia AHPRA require from April 2026 onward?',
          options: [
            '360 (Grade B+)',
            '300 (Grade C+)',
            '320 (Grade C+)',
            '450 (Grade A)',
          ],
          correctAnswer: '360 (Grade B+)',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Post-April 2026 AHPRA requires 360 in Reading and Speaking (350 in Listening and Writing).',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L2 — Open-to-Closed Question Cone & D3 Compound Question Repair
   * ======================================================================== */
  'o6-l2': {
    wardBriefing: {
      clinicalContextLabel: 'Open-to-Closed Question Cone & D3 Single-Focus Inquiry',
      examPaperLabel: 'OET Speaking · Information Gathering Mastery (D1–D5)',
      timeBudgetLabel: '38 min (3m Prep + 5m History-Gathering OSCE)',
      targetCriteria: ['D1 Active Listening', 'D3 Avoiding Compound/Leading Qs', 'D5 Summarizing'],
      cPlusPlateauTrap:
        'Firing rapid-fire multi-symptom barrages ("Do you have fever, cough, or shortness of breath, and you didn’t smoke, right?")—directly violating Indicator D3 and capping Information Gathering at 1/3.',
      gradeBPlusClinicalShift:
        'Follow the Open-to-Closed Cone: open with one broad neutral stem ("Could you walk me through what the pain feels like?"), pause to listen attentively, then ask single-focus neutral follow-ups and summarize back (D5).',
      briefingAudioScript:
        'Welcome to Lesson 2. Indicator D3 specifically tests whether you avoid compound and leading questions. In busy outpatient wards, clinicians routinely stack three questions into one breath. In OET Speaking, ask one clean neutral question, let the patient answer, and build naturally from what they tell you.',
      strategyMicroCheck: {
        question:
          'You are taking a chest-pain history from a 41-year-old man. Which follow-up question satisfies Indicator D3 cleanly?',
        trapOption:
          'Does the pain radiate to your arm, jaw, or back, and you don’t smoke or have asthma, do you?',
        shiftOption:
          'Could you show me where the pain sits and tell me what makes it sharper or easier?',
        explanation:
          'Single-focus, open, and neutral—zero stacked "or... or..." checklist or negative leading tag ("you don’t..., do you?").',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u11',
          coreLessonId: 'u11-l5',
          prerequisiteSkillLabel: 'Single-Focus Polite Questioning',
        },
      ],
      urduBriefingGloss:
        'ایک ہی سانس میں تین چار سوالات جوڑ کر پوچھنا (مثلاً بخار، کھانسی یا سانس پھولتا ہے اور آپ سگریٹ نہیں پیتے نا؟) D3 معیار کی خلاف ورزی ہے۔ ایک وقت میں صرف ایک سادہ اور غیر جانبدار سوال پوچھیں۔',
    },
    pragmaticShift: {
      title: 'Stacked Leading Interrogation vs. Single-Focus Open-to-Closed Cone',
      clinicalRationale:
        'Patients pressured by leading questions ("You’ve been giving oral rehydration fluids, haven’t you?") feel judged and hide honest home difficulties.',
      opdTrapSpecimen: {
        label: 'D3 Compound & Leading Violation (Information Gathering = 1/3)',
        quote:
          'Has she had diarrhoea, vomiting, or blood in stools, and you have been giving her plenty of water, haven’t you?',
        whyItLosesMarks:
          'Combines a 3-item stacked list with a guilt-inducing leading tag ("haven’t you?").',
      },
      patientCenteredModel: {
        label: 'Neutral Single-Stem Cone (D1–D5 = 3/3)',
        quote:
          'Could you tell me how she has been managing with fluids since you went home yesterday?',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Invites an honest, shame-free answer and lets the clinician clarify wet nappies or vomiting one focused step at a time.',
      },
      urduContrastiveNote:
        'مریض یا والدین سے ایسے سوال نہ پوچھیں جن میں پہلے سے جواب تھوپا گیا ہو؛ غیر جانبدار انداز اختیار کریں تاکہ وہ اصل صورتِ حال بلا جھجھک بتا سکیں۔',
      keyTakeawayRule:
        'One neutral question per turn -> Listen -> Clarify one focused red flag -> Summarize back (D5).',
      verificationCheck: {
        question:
          'Why is "You haven’t missed any blood-thinning tablets, right?" penalized under Indicator D3?',
        options: [
          'It is a leading negative tag question that pressures the patient to say no even if they missed doses',
          'Because asking about medications is banned in OET',
          'Because it is too polite',
        ],
        correctAnswer:
          'It is a leading negative tag question that pressures the patient to say no even if they missed doses',
        explanation:
          'Use neutral normalizing phrasing instead: "How have you been getting on with taking your tablets each day?"',
      },
    },
    triageSprint: {
      title: 'D3 Compound & Leading Question Repair Sprint',
      instruction:
        'Sort each clinician inquiry into Neutral Single-Focus (D3 Pass) vs. Compound / Leading Trap (EG-OET-05).',
      categories: ['Neutral Single-Focus (D3 Pass)', 'Compound / Leading Trap (EG-OET-05)'],
      items: [
        {
          id: 'o6-l2-t1',
          clinicalSnippet:
            'Could you describe how the chest pain started and what it feels like when you breathe in?',
          contextTag: 'Open History',
          correctCategory: 'Neutral Single-Focus (D3 Pass)',
          criterionCode: 'D1 / D3',
          explanation:
            'Invites a natural narrative without cramming unrelated checklist symptoms.',
        },
        {
          id: 'o6-l2-t2',
          clinicalSnippet:
            'You don’t have leg swelling, long flights, or coughing up blood, do you?',
          contextTag: 'Stacked Leading Tag',
          correctCategory: 'Compound / Leading Trap (EG-OET-05)',
          criterionCode: 'EG-OET-05',
          explanation:
            'Stacks three pulmonary-embolism red flags inside a negative leading tag question.',
        },
        {
          id: 'o6-l2-t3',
          clinicalSnippet:
            'How many wet nappies has Maya had since this morning?',
          contextTag: 'Focused Hydration Check',
          correctCategory: 'Neutral Single-Focus (D3 Pass)',
          criterionCode: 'D2 / D3',
          explanation:
            'Crisp, single-focus, non-judgemental closed follow-up inside the cone.',
        },
        {
          id: 'o6-l2-t4',
          clinicalSnippet:
            'Surely you aren’t giving her fizzy juice instead of rehydration solution?',
          contextTag: 'Judgemental Lead',
          correctCategory: 'Compound / Leading Trap (EG-OET-05)',
          criterionCode: 'EG-OET-05',
          explanation:
            'Presupposes blame ("Surely you aren’t...") and discourages honest disclosure.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Information Gathering Studio — Pleuritic Chest Pain vs. Paediatric Re-Attendance Triage',
      instructions:
        'Ask clean, single-focus neutral questions (zero stacked "or...or..." lists or leading tags), summarize back accurately (D5), and check understanding.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Atypical Pleuritic Chest Pain — Open-to-Closed Risk History',
          clinicalSetting: 'Urgent Primary Care Clinic',
          patientPersonaName: 'Mr. Liam Gallagher, 41',
          patientGender: 'male',
          relationshipType: 'new_patient',
          candidateBackgroundText:
            'You are a doctor seeing Mr. Liam Gallagher, a 41-year-old software engineer presenting with two days of sharp right-sided chest pain worse on deep inspiration. He returned from a 10-hour long-haul flight five days ago and thinks he simply pulled a muscle lifting his suitcase.',
          candidateTaskBullets: [
            'Open warmly and invite Mr. Gallagher’s story with a neutral open question (A1 / D1).',
            'Gather red-flag pulmonary embolism risk factors (breathlessness, recent flight, calf tenderness) using single-focus non-leading questions (D2 / D3).',
            'Summarize his history clearly back to him before explaining why same-day hospital assessment is safest (D5 / C2).',
            'Explain suspected lung-clot rule-out in plain English without unexplained jargon and check his thoughts (E2 / E3).',
          ],
          interlocutorSecretBrief:
            'You are Liam Gallagher, 41. You assume this sharp right chest pain is a pulled muscle from carrying luggage after a 10-hour flight from Singapore five days ago. Your right calf also felt mildly tight yesterday, which you only mention if asked calmly without rushing. You feel shocked if told to go to hospital unless the doctor explains calmly why ruling out a blood clot matters.',
          forbiddenUnexplainedJargon: [
            'pulmonary embolism',
            'pleuritic',
            'dyspnoea',
            'deep vein thrombosis',
            'd-dimer assay',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l2-m-ice-1',
              cueLabel: 'Hidden Risk Cue: 10-hour flight from Singapore 5 days ago',
              trustThreshold: 0.55,
              topicProbeKeywords: ['flight', 'travel', 'journey', 'luggage', 'muscle', 'started'],
              guardedHesitationReply:
                'I reckon I just pulled a rib muscle hauling a heavy suitcase a few days back, Doctor — nothing dramatic.',
              unlockedDisclosureText:
                'Now that you ask calmly, it started a couple of days after I got back from a ten-hour flight from Singapore five days ago — I assumed I strained my side lifting luggage.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l2-m-ice-2',
              cueLabel: 'Critical DVT Cue: Mild right calf tightness since yesterday',
              trustThreshold: 0.68,
              topicProbeKeywords: ['calf', 'leg', 'swelling', 'clot', 'ache', 'breath'],
              guardedHesitationReply:
                'Nothing else really stands out, Doctor, just this sharp catch in my right ribs when I breathe deep.',
              unlockedDisclosureText:
                'Actually, since you gave me a moment to think, my right calf did feel oddly tight and slightly tender yesterday afternoon, though I brushed it off as jet lag.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l2-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Open Pain Exploration Without Stacking (A1 / D1 / D3)',
              targetIndicatorCodes: ['A1', 'D1', 'D3'],
              patientCueText:
                'Hi Doctor. I’ve had this sharp stab on the right side of my chest for two days—I’m pretty sure I just strained a rib lifting my suitcase.',
              patientHiddenContextForCoop:
                'Mention the suitcase casually; wait to see if the doctor asks a single focused follow-up.',
              expectedTaskGoal:
                'Greet warmly, acknowledge his muscle-strain idea, and ask one open single-focus question about how the pain behaves or started.',
              requiredTaskKeywords: ['pain', 'breathe', 'started', 'tell me'],
              gradeBPlusClinicianModel:
                'Hello Mr. Gallagher, I’m Dr. Usman. Thank you for coming in to get this checked—it’s very reasonable to wonder about a muscle strain after lifting luggage. First, let’s understand the pain carefully so we don’t miss anything important. Could you tell me what the pain feels like when you take a deep breath?',
            },
            {
              id: 'o6-l2-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Focused Non-Leading Risk Follow-Up (D2 / D3 / B1)',
              targetIndicatorCodes: ['D2', 'D3', 'B1'],
              patientCueText:
                'It stabs much sharper when I breathe in deeply, and I noticed I got a bit puffed walking up the clinic stairs today. Actually, I just got back from a ten-hour flight from Singapore five days ago.',
              patientHiddenContextForCoop:
                'Reveal the 10-hour flight and stair breathlessness; watch for single-stem non-leading questioning about your legs.',
              expectedTaskGoal:
                'Acknowledge the long flight and breathlessness calmly and ask one neutral single-focus question checking for calf swelling or tenderness.',
              requiredTaskKeywords: ['flight', 'calf', 'leg', 'swelling'],
              gradeBPlusClinicianModel:
                'Thank you for mentioning both the long flight and getting short of breath on the stairs—that is really helpful clinical detail. Because long flights can sometimes slow blood flow in the legs, have you noticed any ache, warmth, or swelling in either calf over the past few days?',
            },
            {
              id: 'o6-l2-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · D5 Summary & Plain-English Same-Day Hospital Plan (D5 / E2 / E3)',
              targetIndicatorCodes: ['D5', 'E2', 'E3'],
              patientCueText:
                'Now that you mention it, my right calf did feel tight and slightly swollen yesterday. Wait—do you think this is more serious than a pulled muscle?',
              patientHiddenContextForCoop:
                'Sound surprised and slightly alarmed; respond calmly once the doctor summarizes cleanly and explains ruling out a blood clot.',
              expectedTaskGoal:
                'Summarize his three key cues (D5), explain clearly why same-day hospital tests to rule out a lung blood clot are safest without jargon, and check his reaction.',
              requiredTaskKeywords: ['blood clot', 'hospital', 'safest', 'sound'],
              gradeBPlusClinicianModel:
                'I can hear how unexpected that feels, so let me summarise what you’ve told me. Having sharp breathing pain, mild shortness of breath, and right calf tightness right after a ten-hour flight means it would be safest to send you for same-day hospital tests to rule out a blood clot travelling from the leg to the lung. It may still turn out to be a simple strain, yet checking promptly keeps you safe. How does that sound to you, and what questions come to mind?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Paediatric Gastroenteritis Re-Attendance — Shame-Free Triage Inquiry',
          clinicalSetting: 'Paediatric Urgent Assessment Unit',
          patientPersonaName: 'Mrs. Nadia Kareem (Mother of 18-month-old Maya)',
          patientGender: 'female',
          relationshipType: 'anxious_carer_or_relative',
          candidateBackgroundText:
            'You are a paediatric triage nurse seeing Mrs. Nadia Kareem, who has returned with her 18-month-old daughter Maya 24 hours after ED discharge for viral tummy bug. Maya has had four loose stools and refused large drinks today; Nadia feels guilty and worried she did something wrong at home.',
          candidateTaskBullets: [
            'Welcome Nadia warmly, reassure her she did the right thing returning, and set a calm agenda (A1 / A2 / C1).',
            'Explore Maya’s fluid intake, wet nappies, and alertness using single-focus non-judgemental questions (D2 / D3).',
            'Summarize Maya’s hydration picture clearly back to Nadia (D5).',
            'Explain small-frequent-sip oral rehydration coaching and red-flag signs cleanly, checking understanding (E2 / E3 / E5).',
          ],
          interlocutorSecretBrief:
            'You are Nadia Kareem. You feel exhausted and guilty because Maya pushed away the full cup of oral rehydration salts you offered, so you gave her a bit of diluted apple juice instead. Maya has only had two damp nappies since morning and seems sleepier than usual. If the nurse asks accusingly, feel defensive; if they ask neutrally and kindly, tell the whole truth.',
          forbiddenUnexplainedJargon: [
            'gastroenteritis',
            'hypernatraemic dehydration',
            'capillary refill time',
            'hypovolaemia',
            'oral rehydration therapy',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l2-n-ice-1',
              cueLabel: 'Hydration Red Flag: Only 2 damp nappies since morning and unusually sleepy',
              trustThreshold: 0.55,
              topicProbeKeywords: ['nappy', 'nappies', 'wet', 'sleepy', 'drowsy', 'alert'],
              guardedHesitationReply:
                'She is just worn out from being sick all night, Nurse — I have been trying to keep her resting.',
              unlockedDisclosureText:
                'Honestly, Nurse, she has only had two barely damp nappies since early morning and she seems much sleepier than her usual self.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l2-n-ice-2',
              cueLabel: 'Guilt Secret: Gave diluted apple juice because Maya rejected full cup of salts',
              trustThreshold: 0.67,
              topicProbeKeywords: ['salts', 'rehydration', 'juice', 'drinking', 'cup', 'guilty'],
              guardedHesitationReply:
                'I really tried offering fluids every hour, Nurse, she just kept pushing the cup away.',
              unlockedDisclosureText:
                'Please do not be cross with me — Maya spat out the full cup of oral rehydration salts, so out of sheer exhaustion I gave her diluted apple juice instead because I just wanted something in her tummy.',
              targetIndicatorCode: 'A2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l2-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Non-Judgemental Re-Attendance Welcome (A1 / A2 / D1)',
              targetIndicatorCodes: ['A1', 'A2', 'D1'],
              patientCueText:
                'Hi Nurse, I feel awful coming back so soon—Maya still has runny nappies and just pushes her cup away whenever I try to make her drink.',
              patientHiddenContextForCoop:
                'Sound guilty and tired; wait for kindness and a single open question about Maya’s fluids.',
              expectedTaskGoal:
                'Validate her decision to return immediately, reassure her kindly, and ask one neutral open question about how Maya has been managing drinks today.',
              requiredTaskKeywords: ['right thing', 'drinks', 'managing', 'step by step'],
              gradeBPlusClinicianModel:
                'Welcome back Mrs. Kareem, I’m Nurse Amina, and please don’t feel awful—bringing Maya back whenever you’re worried is always the right thing to do. First, let’s check step by step how Maya is coping with fluids so we can support her safely. Could you tell me how she has been managing with drinks since you got home yesterday?',
            },
            {
              id: 'o6-l2-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Single-Focus Hydration Check Without Blame (D2 / D3 / A3)',
              targetIndicatorCodes: ['D2', 'D3', 'A3'],
              patientCueText:
                'She refused the full salty cup, so I gave her a few sips of diluted apple juice just to get something in, and she’s seemed much sleepier this afternoon.',
              patientHiddenContextForCoop:
                'Admit the diluted juice hesitantly; mention Maya seems sleepier and wait for one clean question on wet nappies.',
              expectedTaskGoal:
                'Respond non-judgementally to the juice disclosure, note the sleepiness attentively, and ask one single-focus question about wet nappies.',
              requiredTaskKeywords: ['thank you', 'wet nappies', 'sleepy', 'fluids'],
              gradeBPlusClinicianModel:
                'Thank you for sharing that so openly—many parents find toddlers refuse full cups when their tummies feel upset, so you haven’t done anything wrong. Noticing she seems sleepier is really important. To help us check her fluid levels accurately, roughly how many wet nappies has Maya had since this morning?',
            },
            {
              id: 'o6-l2-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · D5 Summary & Small-Sip Rehydration Plan (D5 / E2 / E3)',
              targetIndicatorCodes: ['D5', 'E2', 'E3'],
              patientCueText:
                'Only two lightly damp nappies since eight o’clock, and her lips look quite dry. Will she need a drip?',
              patientHiddenContextForCoop:
                'Sound worried about an IV drip; feel reassured when the nurse summarizes clearly and explains supervised small-syringe sips first.',
              expectedTaskGoal:
                'Summarize Maya’s reduced wet nappies and sleepiness (D5), explain supervised tiny syringe/spoon sips of salt-and-sugar fluid before considering a drip, and check Nadia’s understanding.',
              requiredTaskKeywords: ['summary', 'small', 'sips', 'make sense'],
              gradeBPlusClinicianModel:
                'I can hear how worrying that is, so just to summarise: with only two damp nappies, dry lips, and extra sleepiness, Maya is mildly low on fluids. First, we’ll ask our doctor to examine her and try giving tiny 5 mL syringe sips of salt-and-sugar fluid every few minutes here, which often avoids needing a drip altogether. Does that make sense so far, and how do you feel about trying those small sips together?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second D3 Question Cone Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l2-r1',
          question:
            'Which question violates Calgary-Cambridge Indicator D3 (avoiding compound and leading questions)?',
          options: [
            'You haven’t had calf pain, fever, or coughing up blood, have you?',
            'Have you noticed any warmth or swelling in either calf?',
            'Could you describe what the pain feels like when you breathe in?',
            'How many wet nappies has Maya had since this morning?',
          ],
          correctAnswer:
            'You haven’t had calf pain, fever, or coughing up blood, have you?',
          errorGenomeId: 'eg_oet_05_compound_leading_questions',
          explanation:
            'It stacks three clinical symptoms inside a negative leading tag ("have you?").',
        },
        {
          id: 'o6-l2-r2',
          question:
            'What is Indicator D5 in the Calgary-Cambridge Information Gathering sequence?',
          options: [
            'Summarizing the patient’s gathered history clearly to verify accuracy before moving to explanation',
            'Delivering a 90-second lecture without pausing',
            'Listing five closed questions at once',
            'Skipping the patient’s social concerns',
          ],
          correctAnswer:
            'Summarizing the patient’s gathered history clearly to verify accuracy before moving to explanation',
          errorGenomeId: 'eg_oet_05_compound_leading_questions',
          explanation:
            'A crisp D5 summary shows active listening and transitions smoothly into C2/E2 explanation.',
        },
        {
          id: 'o6-l2-r3',
          question:
            'How can you ask about medication adherence without triggering guilt or defensive answers?',
          options: [
            'Use a neutral normalizing question ("How have you been getting on with your daily tablets?")',
            'Ask "You haven’t been skipping your tablets again, have you?"',
            'Say "You must never miss a dose"',
            'Avoid asking about medications completely',
          ],
          correctAnswer:
            'Use a neutral normalizing question ("How have you been getting on with your daily tablets?")',
          errorGenomeId: 'eg_oet_05_compound_leading_questions',
          explanation:
            'Neutral open phrasing invites honest reporting of real-world adherence barriers.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L3 — Cue-Triggered ICE Exploration & Non-Robotic Empathy (A2/B1–B3)
   * ======================================================================== */
  'o6-l3': {
    wardBriefing: {
      clinicalContextLabel: 'Cue-Triggered ICE Exploration & Authentic Empathy (A2 / B1–B3)',
      examPaperLabel: 'OET Speaking · Patient Perspective & Relationship Mastery',
      timeBudgetLabel: '38 min (3m Prep + 5m ICE Empathy OSCE)',
      targetCriteria: ['A2 Authentic Empathy', 'B1–B2 Exploring ICE Cues', 'B3 Picking Up Emotion'],
      cPlusPlateauTrap:
        'Dropping canned memorized empathy lines ("I completely understand exactly how you feel, don’t worry everything will be 100% fine!") without naming the patient’s exact fear or asking what they are imagining.',
      gradeBPlusClinicalShift:
        'Use the NURSE Mirror move: catch the patient’s exact emotional word ("terrified", "ashamed"), validate why anyone in their shoes would feel that way, and explore Ideas, Concerns, and Expectations (ICE) before reassuring.',
      briefingAudioScript:
        'Welcome to Lesson 3. OET Speaking assessors instantly spot memorized empathy templates. Telling a frightened patient "Don’t worry, everything will be fine" actually lowers Relationship Building and Patient Perspective to 1 out of 3. Instead, mirror the exact feeling they voiced and explore their Ideas, Concerns, and Expectations gently.',
      strategyMicroCheck: {
        question:
          'A 46-year-old woman bursts into tears after you mention referring her breast lump for a triple-assessment clinic. What is the Grade A immediate response?',
        trapOption:
          'Don’t worry at all, everything will be 100% fine—most lumps are harmless so please calm down.',
        shiftOption:
          'I can see how frightening hearing the word clinic feels—thank you for letting me know. When you think about this lump, what is worrying you most right now?',
        explanation:
          'Mirrors the emotional cue authentically (A2/B3) and opens space for her specific fear (B1/B2) instead of shutting her down.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u1',
          coreLessonId: 'u1-l5',
          prerequisiteSkillLabel: 'Empathetic Reflective Listening',
        },
      ],
      urduBriefingGloss:
        'مریض کے خوف یا پریشانی پر رٹے رٹائے جملے ("Don’t worry, everything will be fine") نہ بولیں۔ مریض کے اصل جذباتی لفظ کو دوہرا کر ہمدردی ظاہر کریں اور اس کے خدشات (ICE) دریافت کریں۔',
    },
    pragmaticShift: {
      title: 'Robotic Reassurance Templates vs. Cue-Specific ICE Validation',
      clinicalRationale:
        'False reassurance invalidates genuine emotional cues and stops patients from sharing barriers like family cancer trauma or workplace stigma around diabetes checks.',
      opdTrapSpecimen: {
        label: 'Robotic Dismissive Empathy (A & B = 1/3)',
        quote:
          'I completely understand exactly how you feel, so calm down now and stop worrying about finger-prick checks.',
        whyItLosesMarks:
          'Sounds scripted and patronizing; completely ignores WHY the patient feels ashamed checking blood sugar at work.',
      },
      patientCenteredModel: {
        label: 'Cue-Mirrored NURSE Empathy (A2 & B2 = 3/3)',
        quote:
          'I can hear how exhausting and uncomfortable it feels trying to check your sugar privately at work—thank you for telling me honestly. What part of the routine feels hardest right now?',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Names the exact workplace embarrassment cue without judgement and invites practical problem-solving.',
      },
      urduContrastiveNote:
        'تسلی دینے میں جلدی نہ کریں؛ پہلے مریض کی گھبراہٹ یا جھجھک کو سمجھیں اور پوچھیں کہ سب سے زیادہ کس بات کا اندیشہ ہے۔',
      keyTakeawayRule:
        'Never say "Don’t worry, everything will be 100% fine." Mirror their exact cue + Validate + Ask one open ICE question.',
      verificationCheck: {
        question:
          'What does ICE stand for in Calgary-Cambridge Patient Perspective (B1–B3)?',
        options: [
          'Ideas (what they think it is), Concerns (what they fear most), Expectations (what they hoped for today)',
          'Inspection, Compression, Elevation',
          'Immediate Clinical Examination',
        ],
        correctAnswer:
          'Ideas (what they think it is), Concerns (what they fear most), Expectations (what they hoped for today)',
        explanation:
          'Addressing the patient’s specific Ideas, Concerns, and Expectations is the fastest bridge from 330 C+ to 380+ Grade B.',
      },
    },
    triageSprint: {
      title: 'Authentic Empathy vs. Robotic Template Detector',
      instruction:
        'Sort each clinician response into Authentic Cue Empathy (A2/B2) or Robotic / Dismissive Trap (EG-OET-06).',
      categories: ['Authentic Cue Empathy (A2/B2)', 'Robotic / Dismissive Trap (EG-OET-06)'],
      items: [
        {
          id: 'o6-l3-t1',
          clinicalSnippet:
            'It’s completely understandable to feel terrified waiting for a breast clinic check, especially after losing your sister. Would you like to share what’s weighing on you most?',
          contextTag: 'Breast Lump Cue',
          correctCategory: 'Authentic Cue Empathy (A2/B2)',
          criterionCode: 'A2 / B2',
          explanation:
            'Directly reflects her family bereavement cue and honors her emotional reality.',
        },
        {
          id: 'o6-l3-t2',
          clinicalSnippet:
            'I completely understand exactly how you feel, there is nothing to worry about so calm down.',
          contextTag: 'Stock Cliché',
          correctCategory: 'Robotic / Dismissive Trap (EG-OET-06)',
          criterionCode: 'EG-OET-06',
          explanation:
            'Stacks three robotic/dismissive phrases that ignore the individual patient.',
        },
        {
          id: 'o6-l3-t3',
          clinicalSnippet:
            'Thank you for being honest about feeling embarrassed checking your finger-pricks in front of colleagues—that sounds really draining.',
          contextTag: 'Diabetes Stigma',
          correctCategory: 'Authentic Cue Empathy (A2/B2)',
          criterionCode: 'A2 / A3',
          explanation:
            'Validates workplace stigma warmly without judgement.',
        },
        {
          id: 'o6-l3-t4',
          clinicalSnippet:
            'You shouldn’t feel ashamed about diabetes; just stop worrying and test four times a day.',
          contextTag: 'Invalidating Order',
          correctCategory: 'Robotic / Dismissive Trap (EG-OET-06)',
          criterionCode: 'EG-OET-06 / EG-OET-04',
          explanation:
            'Telling a patient how they "shouldn’t feel" closes down trust immediately.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'ICE & Empathy Studio — Breast Lump Biopsy Fear vs. Newly Diagnosed Diabetes Shame',
      instructions:
        'Respond to every emotional cue with genuine reflection before giving clinical facts—avoid robotic clichés and explain all steps in plain English.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Breast Lump Assessment — Cue-Triggered Cancer Fear & Honest Clarity',
          clinicalSetting: 'General Practice Clinic',
          patientPersonaName: 'Mrs. Sarah Jenkins, 46',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a GP who has just examined a smooth, mobile 2 cm lump in the upper outer quadrant of Mrs. Sarah Jenkins’s right breast. Because she is 46, guidelines require a two-week-wait specialist breast clinic referral (imaging and possible needle sample) to be 100% certain. Sarah looks pale and terrified.',
          candidateTaskBullets: [
            'Acknowledge Sarah’s visible distress warmly and explore her specific Ideas and Concerns before explaining the referral (A2 / B1 / B2).',
            'Respond honestly without false guarantees—explaining that most referrals turn out benign while urgent checking ensures safety (A3 / E2).',
            'Explain what happens at the specialist breast clinic (ultrasound/mammogram and possible quick needle check) in plain language and check understanding (E2 / E3).',
            'Offer practical emotional support (bringing a partner/friend) and a clear interim safety plan (A4 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Sarah Jenkins, 46. Your older sister was diagnosed with breast cancer five years ago, so hearing "two-week specialist clinic" makes you assume you definitely have cancer. If the doctor says "Don’t worry, it’s definitely benign," push back skeptically; if they acknowledge your terror honestly and explain the clinic calmly, ask if your husband can come with you.',
          forbiddenUnexplainedJargon: [
            'malignancy',
            'fibroadenoma',
            'histopathology',
            'fine-needle aspiration cytology',
            'carcinoma',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l3-m-ice-1',
              cueLabel: 'Hidden Meaning: Assumes "two-week urgent clinic" guarantees cancer',
              trustThreshold: 0.55,
              topicProbeKeywords: ['two-week', 'clinic', 'urgent', 'referral', 'scan', 'mean'],
              guardedHesitationReply:
                'I heard you say urgent clinic, Doctor... I am just trying to hold it together right now.',
              unlockedDisclosureText:
                'As soon as you said two-week specialist clinic, my heart sank — does being sent urgently mean you already know this lump is cancer?',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l3-m-ice-2',
              cueLabel: 'Deep Emotional Cue: Older sister had breast cancer 5 years ago — wants husband there',
              trustThreshold: 0.68,
              topicProbeKeywords: ['sister', 'family', 'cancer', 'husband', 'support', 'terrified'],
              guardedHesitationReply:
                'I have not even told my family I found the lump yet, Doctor — I just wanted to get it checked quietly first.',
              unlockedDisclosureText:
                'My older sister went through breast cancer treatment five years ago and watching her terrified me. Would it be alright if my husband comes with me to the specialist appointment?',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l3-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Catching Emotional Cue & Exploring ICE (A2 / B1 / B3)',
              targetIndicatorCodes: ['A2', 'B1', 'B3'],
              patientCueText:
                'Doctor, you’ve gone quiet since examining the lump… please tell me honestly, does this mean I have breast cancer?',
              patientHiddenContextForCoop:
                'Sound shaken and tearful; wait for compassionate honesty and an invitation to share your fear.',
              expectedTaskGoal:
                'Acknowledge her fear warmly without false guarantees, explain honestly that examination alone cannot confirm what a lump is, and explore her specific worries.',
              requiredTaskKeywords: ['frightening', 'honest', 'worries', 'specialist'],
              gradeBPlusClinicianModel:
                'I can see how frightening this moment feels, Mrs. Jenkins, and I want to be completely honest with you. Feeling a lump on examination alone cannot tell us what it is—many lumps turn out to be harmless cysts or benign tissue, yet referring you to our specialist breast clinic within two weeks is the safest way to be certain. What is worrying you most right now as you hear that?',
            },
            {
              id: 'o6-l3-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Validating Family Trauma & Explaining Clinic Steps (A2 / B2 / E2 / E3)',
              targetIndicatorCodes: ['A2', 'B2', 'E2', 'E3'],
              patientCueText:
                'My older sister had breast cancer five years ago, so the moment I heard "two-week clinic" my heart sank—I don’t even know what tests they’ll put me through.',
              patientHiddenContextForCoop:
                'Share your sister’s history and fear of unknown painful hospital tests.',
              expectedTaskGoal:
                'Validate how heavily her sister’s experience weighs on her, outline the one-stop clinic (exam, gentle scan, and possible tiny needle sample) in plain English, and check understanding.',
              requiredTaskKeywords: ['sister', 'scan', 'needle', 'make sense'],
              gradeBPlusClinicianModel:
                'Thank you for sharing about your sister—after watching someone you love go through that, it makes complete sense that hearing "two-week clinic" made your heart sink. First, let me walk you through what actually happens there: a breast specialist checks the lump, performs a gentle scan, and if needed takes a tiny needle sample under numbing medicine so you get clear answers quickly. Does that make sense so far, and what questions come to mind?',
            },
            {
              id: 'o6-l3-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Practical Support & Safety-Net Closure (A4 / C3 / E4)',
              targetIndicatorCodes: ['A4', 'C3', 'E4'],
              patientCueText:
                'Knowing what to expect helps a bit. Would it be alright if my husband comes with me, and what if I feel overwhelmed waiting for the letter?',
              patientHiddenContextForCoop:
                'Sound steadier; appreciate practical emotional backing and clear interim contact.',
              expectedTaskGoal:
                'Warmly encourage bringing her husband, provide clear timing for the appointment letter, and offer an interim GP check-in if anxiety peaks.',
              requiredTaskKeywords: ['husband', 'welcome', 'contact', 'support'],
              gradeBPlusClinicianModel:
                'Absolutely—your husband is very welcome to come alongside you for support and to help remember details. Just to recap our plan: I’ll send the urgent referral today so you should hear within a few days, and if waiting feels overwhelming or you notice skin redness or new discomfort, please contact our clinic straight away. How are you feeling about heading home today?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Newly Diagnosed Type 2 Diabetes — Shame, Stigma & Realistic Coping',
          clinicalSetting: 'Primary Care Diabetes Nursing Clinic',
          patientPersonaName: 'Mr. Tariq Mehmood, 49',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a practice diabetes nurse reviewing Mr. Tariq Mehmood, a 49-year-old office manager diagnosed with type 2 diabetes one month ago. He has barely used his home blood-sugar meter and looks embarrassed, admitting he feels ashamed when coworkers ask why he is pricking his finger.',
          candidateTaskBullets: [
            'Welcome Tariq warmly and explore how his first month living with diabetes has felt without judgement (A1 / A3 / B1).',
            'Validate his feelings of embarrassment and workplace stigma authentically without robotic clichés (A2 / B2).',
            'Collaboratively agree a simpler, private testing routine and clarify when checks genuinely help (A4 / E2 / E3).',
            'Check his comfort with the agreed step and arrange supportive follow-up (C3 / E4).',
          ],
          interlocutorSecretBrief:
            'You are Tariq Mehmood, 49. You feel blamed by family for "eating too many sweets" and deeply embarrassed taking out your glucometer at your open-plan office desk. You skipped checks for two weeks and fear the nurse will scold you. Open up and engage warmly if the nurse removes shame and suggests practical private timings.',
          forbiddenUnexplainedJargon: [
            'hyperglycaemia',
            'post-prandial glycaemic excursion',
            'peripheral neuropathy',
            'microvascular nephropathy',
            'hba1c',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l3-n-ice-1',
              cueLabel: 'Adherence Secret: Stopped finger-prick checks completely for 2 weeks',
              trustThreshold: 0.54,
              topicProbeKeywords: ['meter', 'glucometer', 'checking', 'sugar', 'readings', 'diary'],
              guardedHesitationReply:
                'I forgot to bring my little booklet today, Nurse — work has been hectic this fortnight.',
              unlockedDisclosureText:
                'Truthfully, Nurse, I have not checked my finger-prick blood sugars once in the past two weeks, and I was dreading coming in today because I thought you would scold me.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l3-n-ice-2',
              cueLabel: 'Stigma Cue: Blamed by family for sweets & embarrassed testing at open-plan office desk',
              trustThreshold: 0.68,
              topicProbeKeywords: ['work', 'office', 'family', 'embarrassed', 'blamed', 'sweets'],
              guardedHesitationReply:
                'It is just awkward trying to fit testing into a busy office day, Nurse.',
              unlockedDisclosureText:
                'My relatives keep blaming me for eating too many sweets, and I feel deeply embarrassed pulling out a pricker at my open-plan office desk where everyone stares.',
              targetIndicatorCode: 'A2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l3-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Shame-Free Check-In & ICE Invitation (A1 / A3 / B1)',
              targetIndicatorCodes: ['A1', 'A3', 'B1'],
              patientCueText:
                'Hello Nurse. Honestly, I almost cancelled today—my blood-sugar diary is basically blank and I feel like I’ve failed already.',
              patientHiddenContextForCoop:
                'Look down and sound self-critical; test whether the nurse scolds or shows warmth.',
              expectedTaskGoal:
                'Reassure him warmly with zero judgement, thank him for coming in, and ask one open question about what made the first month hardest.',
              requiredTaskKeywords: ['glad', 'hardest', 'failed', 'together'],
              gradeBPlusClinicianModel:
                'Hello Mr. Mehmood, I’m Nurse Farah, and I’m really glad you came today—you haven’t failed at all. Adjusting to a new diagnosis in the first month is genuinely tough, and we’re here to work together at your pace. Could you tell me what part of the routine has felt hardest for you?',
            },
            {
              id: 'o6-l3-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Validating Workplace Stigma & Removing Guilt (A2 / B2 / A4)',
              targetIndicatorCodes: ['A2', 'B2', 'A4'],
              patientCueText:
                'At work we have an open-plan office and people stare whenever I take out the finger-prick machine, and at home relatives keep blaming me for eating sweets. I just feel ashamed.',
              patientHiddenContextForCoop:
                'Share both workplace staring and family blame; feel relieved if validated warmly.',
              expectedTaskGoal:
                'Validate how exhausting stigma and blame feel, clarify gently that type 2 diabetes involves genetics as well as lifestyle, and explore a private home-only checking option.',
              requiredTaskKeywords: ['understandable', 'privacy', 'home', 'feel'],
              gradeBPlusClinicianModel:
                'Thank you for being so honest—anyone in your position would feel drained dealing with workplace stares and family blame. First, please remember type 2 diabetes runs strongly in families and isn’t your fault. Next, many patients find checking only in the privacy of home—say once before breakfast a few mornings a week—gives us useful trends without ever taking the meter to the office. How would you feel about trying that simpler routine?',
            },
            {
              id: 'o6-l3-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Confirming Realistic Plan & Follow-Up Support (C3 / E3 / E4)',
              targetIndicatorCodes: ['C3', 'E3', 'E4'],
              patientCueText:
                'Testing privately at home three mornings a week feels ten times more doable than carrying it to work! Can we also talk next time about easy lunches?',
              patientHiddenContextForCoop:
                'Sound genuinely relieved and motivated; embrace the shared follow-up goal.',
              expectedTaskGoal:
                'Affirm his realistic choice, confirm the 3-morning private check plan via quick recap, and book a supportive 2-week follow-up focused on simple lunches.',
              requiredTaskKeywords: ['realistic', 'three mornings', 'lunches', 'two weeks'],
              gradeBPlusClinicianModel:
                'That sounds like a really realistic step you can feel good about. Just to summarise our plan: you’ll check quietly at home three mornings a week before breakfast, keep taking your regular morning tablet, and bring your readings back in two weeks so we can plan simple office lunches together. Does that feel manageable for you, and are there any other questions today?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second ICE & Empathy Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l3-r1',
          question:
            'Why does saying "Don’t worry at all, everything will be 100% fine" hurt OET Speaking scores?',
          options: [
            'It gives dishonest false reassurance and dismisses the patient’s emotional cue (EG-OET-06)',
            'It uses too much biomedical jargon',
            'It asks too many compound questions',
            'It violates SI dosage spacing',
          ],
          correctAnswer:
            'It gives dishonest false reassurance and dismisses the patient’s emotional cue (EG-OET-06)',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Authentic OET empathy mirrors the patient’s real concern honestly before sharing reassuring facts.',
        },
        {
          id: 'o6-l3-r2',
          question:
            'In Calgary-Cambridge Speaking, if a candidate has 6/6 grammar and fluency but averages < 1.8 across the 5 clinical criteria (A–E), what happens?',
          options: [
            'The overall Speaking score caps at 340 (Grade C+), failing both GMC 350 and AHPRA 360',
            'High grammar automatically pulls Speaking to 400 Grade B',
            'Only Intelligibility is affected',
            'Nothing—clinical criteria are optional bonus points',
          ],
          correctAnswer:
            'The overall Speaking score caps at 340 (Grade C+), failing both GMC 350 and AHPRA 360',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'OET Speaking enforces a non-compensatory Clinical Communication floor: robotic high-grammar turns still cap at 340.',
        },
        {
          id: 'o6-l3-r3',
          question:
            'Which opening move best explores a patient’s Ideas and Concerns (B1/B2)?',
          options: [
            'Mirror their emotional cue and ask "What is worrying you most right now?"',
            'Tell them "You shouldn’t feel anxious"',
            'Immediately list five statistics without pausing',
            'Change the subject to administrative paperwork',
          ],
          correctAnswer:
            'Mirror their emotional cue and ask "What is worrying you most right now?"',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Cue-specific validation paired with an open concern question earns top marks on A2, B1, and B2.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L4 — Lay Register Translation & 20-Second Chunk-and-Check (E1–E5)
   * ======================================================================== */
  'o6-l4': {
    wardBriefing: {
      clinicalContextLabel: 'Plain-English Lay Translation & 20-Second Chunk-and-Check (E1–E5)',
      examPaperLabel: 'OET Speaking · Information Giving Mastery',
      timeBudgetLabel: '38 min (3m Prep + 5m Explanation OSCE)',
      targetCriteria: ['E1 Prior Knowledge First', 'E2 Plain Lay Language', 'E3 Chunk & Check'],
      cPlusPlateauTrap:
        'Delivering a 90-second textbook monologue packed with unexplained terms ("atrial fibrillation", "thromboembolism", "erythema", "cellulitis") without checking what the patient already knows or pausing for understanding—capping Appropriateness <= 3 and locking score at 340 (C+).',
      gradeBPlusClinicalShift:
        'Run the E1–E3 Loop: check what they already know first (E1) -> explain ONE plain-English chunk in ~20 seconds (if naming a medical term, add "which means...") -> pause with a warm check ("How does that sound so far?") before Chunk 2.',
      briefingAudioScript:
        'Welcome to Lesson 4. Doctors and nurses know medicine inside out, which creates the single biggest OET Speaking trap: the unchunked jargon monologue. Always check what the patient already knows first, explain one bite-sized idea in plain everyday words, and pause every twenty seconds to check understanding.',
      strategyMicroCheck: {
        question:
          'You need to explain Atrial Fibrillation and why apixaban prevents stroke to a 68-year-old retired carpenter. Which explanation earns E2 & Appropriateness 6/6?',
        trapOption:
          'Your ECG shows atrial fibrillation causing atrial stasis and thromboembolism, so you must take direct oral anticoagulant prophylaxis b.d.',
        shiftOption:
          'Before I explain, what have you already heard about your irregular heartbeat? Your heart’s upper chambers are fluttering out of rhythm—called atrial fibrillation, which means blood can pool slightly and form tiny clots, so a gentle blood-thinning tablet protects your brain from stroke. How does that sound so far?',
        explanation:
          'Hits E1 (prior knowledge), E2 (lay translation with "which means..."), and E3 (chunk-and-check pause) in under 55 crisp words.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u14',
          coreLessonId: 'u14-l1',
          prerequisiteSkillLabel: 'Clear Step-by-Step Explanations',
        },
      ],
      urduBriefingGloss:
        'مریض کو بیماری سمجھانے سے پہلے پوچھیں کہ وہ پہلے سے کیا جانتا ہے (E1)۔ ہر 20 سیکنڈ بعد رک کر سادہ الفاظ میں سمجھ آنے کی تصدیق کریں (Chunk-and-Check) اور ہر طبی لفظ کا آسان مطلب ضرور بتائیں۔',
    },
    pragmaticShift: {
      title: '90-Second Jargon Lecture vs. 20-Second Plain-English Chunk-and-Check',
      clinicalRationale:
        'Patients retain less than 20% of an unchunked medical monologue. Checking prior knowledge and pausing between short chunks turns information giving into genuine dialogue.',
      opdTrapSpecimen: {
        label: 'Unchunked Jargon Monologue (Appropriateness <= 3 -> 340 Cap)',
        quote:
          'Your cellulitis erythema and pyrexia improved on IV benzylpenicillin so we are transitioning to oral flucloxacillin q.d.s. and limb elevation to prevent recurrent lymphoedema.',
        whyItLosesMarks:
          'Dumps five unexplained medical/Latin terms in one dense block with zero comprehension check.',
      },
      patientCenteredModel: {
        label: 'Chunked Plain-English Model (E1–E3 = 3/3)',
        quote:
          'First, how are you feeling about how your leg looks today? Because the skin infection and redness have calmed right down, we can switch from the drip to antibiotic tablets at home. Does that make sense so far?',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Invites patient perspective first, translates IV-to-oral step-down effortlessly, and pauses to check comprehension.',
      },
      urduContrastiveNote:
        'طویل تقریر کرنے کے بجائے معلومات کو دو تین چھوٹے حصوں میں تقسیم کریں اور ہر حصے کے بعد پوچھیں: "کیا یہاں تک بات واضح ہے؟"',
      keyTakeawayRule:
        'E1 Ask what they know -> E2 Explain 1 plain-English chunk (<= 55 words) -> E3 Check understanding before Chunk 2.',
      verificationCheck: {
        question:
          'If you name a clinical diagnosis like "atrial fibrillation" during OET Speaking, how do you prevent an EG-OET-01 jargon penalty?',
        options: [
          'Immediately translate it in the same turn ("atrial fibrillation, which means an irregular fluttering heartbeat")',
          'Say it louder and faster',
          'Follow it with three more Latin terms',
        ],
        correctAnswer:
          'Immediately translate it in the same turn ("atrial fibrillation, which means an irregular fluttering heartbeat")',
        explanation:
          'Pairing the clinical name with an instant plain-English gloss ("which means...") empowers patients without confusing them.',
      },
    },
    triageSprint: {
      title: 'Lay Translation & Chunk-and-Check Audit',
      instruction:
        'Classify each explanation move as Plain Chunk-and-Check (E1–E3) or Jargon / Info-Dump Trap.',
      categories: ['Plain Chunk-and-Check (E1–E3)', 'Jargon / Info-Dump Trap'],
      items: [
        {
          id: 'o6-l4-t1',
          clinicalSnippet:
            'Before I walk through the tablets, what have you already been told about your irregular heartbeat?',
          contextTag: 'E1 Prior Check',
          correctCategory: 'Plain Chunk-and-Check (E1–E3)',
          criterionCode: 'E1',
          explanation:
            'Classic E1 anchor—avoids repeating what they know or pitching over their head.',
        },
        {
          id: 'o6-l4-t2',
          clinicalSnippet:
            'Because of thromboembolism risk from atrial fibrillation, start oral anticoagulation prophylaxis b.d. and watch for melaena or haematuria.',
          contextTag: 'Unexplained Jargon',
          correctCategory: 'Jargon / Info-Dump Trap',
          criterionCode: 'EG-OET-01',
          explanation:
            'Five unexplained medical/Latin terms with zero plain-English gloss.',
        },
        {
          id: 'o6-l4-t3',
          clinicalSnippet:
            'Resting your leg propped up on a cushion helps extra fluid drain back smoothly so the redness heals faster. How does that sound so far?',
          contextTag: 'Cellulitis Nursing',
          correctCategory: 'Plain Chunk-and-Check (E1–E3)',
          criterionCode: 'E2 / E3',
          explanation:
            'Plain cause-and-effect explanation finished with a warm check-in.',
        },
        {
          id: 'o6-l4-t4',
          clinicalSnippet:
            'Speaking 110 words straight covering diagnosis, mechanism, dosing, side effects, alcohol, and follow-up without a single pause or question.',
          contextTag: 'Monologue Dump',
          correctCategory: 'Jargon / Info-Dump Trap',
          criterionCode: 'EG-OET-07',
          explanation:
            'Unchunked monologue overloads working memory and caps E and C at 1/3.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Lay Explanation Studio — Atrial Fibrillation Anticoagulation vs. Cellulitis Oral Switch',
      instructions:
        'Check prior knowledge first (E1), translate every clinical concept into warm everyday English (E2), and pause with a chunk-and-check question in every explanation turn (E3).',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Atrial Fibrillation & Blood Thinners — Plain-English Chunk-and-Check',
          clinicalSetting: 'Outpatient Cardiology Follow-Up Clinic',
          patientPersonaName: 'Mr. Arthur Henderson, 68',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a doctor seeing Mr. Arthur Henderson, a 68-year-old retired carpenter whose heart tracing confirmed atrial fibrillation. He feels fairly well apart from occasional fluttering and wonders why he needs a daily blood-thinning tablet (apixaban) if his heart feels fine most days.',
          candidateTaskBullets: [
            'Check what Mr. Henderson already knows about his heart tracing before explaining (E1 / C1).',
            'Explain atrial fibrillation and stroke protection in plain everyday English (glossing any medical term) and check understanding (E2 / E3).',
            'Address his worry about bleeding/bruising honestly with balanced reassurance and simple safety signs (B2 / E4 / E5).',
            'Collaboratively agree starting apixaban and arrange follow-up (A4 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Arthur Henderson, 68. You heard the nurse mention "AF" last week but have no idea what it really means. You are nervous about starting a "blood thinner" because your neighbour had a bad nosebleed on warfarin years ago. Respond positively if the doctor explains simply in short chunks and contrasts apixaban gently without lecturing.',
          forbiddenUnexplainedJargon: [
            'thromboembolism',
            'anticoagulant prophylaxis',
            'haematuria',
            'melaena',
            'cha2ds2-vasc',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l4-m-ice-1',
              cueLabel: 'Knowledge Gap: Heard nurse say "AF" last week with no clue what it means',
              trustThreshold: 0.54,
              topicProbeKeywords: ['af', 'atrial', 'rhythm', 'heart', 'understand', 'heard'],
              guardedHesitationReply:
                'The nurse mentioned a couple of letters after my heart tracing last week, Doctor, though it all went over my head.',
              unlockedDisclosureText:
                'To be honest, Doctor, I heard the nurse mention AF last week and I nodded politely, but I have no real idea what it means or whether my heart is about to stop.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l4-m-ice-2',
              cueLabel: 'Hidden Fear: Neighbour suffered a severe nosebleed on warfarin blood thinners',
              trustThreshold: 0.68,
              topicProbeKeywords: ['bleed', 'blood thinner', 'warfarin', 'apixaban', 'neighbour', 'bruising'],
              guardedHesitationReply:
                'I am a little cautious about adding another strong tablet at my age, Doctor.',
              unlockedDisclosureText:
                'What makes me really nervous about starting a blood thinner is that my next-door neighbour ended up in casualty with a terrible nosebleed on warfarin years ago, and I live alone.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l4-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · E1 Prior Knowledge Check & Chunk 1 Explanation (E1 / E2 / E3)',
              targetIndicatorCodes: ['E1', 'E2', 'E3'],
              patientCueText:
                'Hello Doctor. The nurse mentioned "AF" after my heart tracing last week, though honestly I feel mostly fine—what does it actually mean?',
              patientHiddenContextForCoop:
                'Sound curious yet mildly sceptical about needing tablets when you feel fine.',
              expectedTaskGoal:
                'Check what he already understands, explain atrial fibrillation in plain terms ("which means an irregular fluttering heartbeat") linking pooled blood to stroke protection, and check understanding.',
              requiredTaskKeywords: ['irregular', 'clots', 'stroke', 'make sense'],
              gradeBPlusClinicianModel:
                'Hello Mr. Henderson, I’m Dr. Tariq—thank you for asking such a good question. First, before I go into detail, what have you already heard about AF? Simply put, atrial fibrillation, which means an irregular fluttering heartbeat, can cause blood to swirl slightly in the upper chamber and form tiny clots that risk causing a stroke. Does that make sense so far?',
            },
            {
              id: 'o6-l4-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Exploring Bleeding Worry & Plain Blood-Thinner Role (A2 / B2 / E2)',
              targetIndicatorCodes: ['A2', 'B2', 'E2'],
              patientCueText:
                'Oh, I see why that matters—though I’m nervous about blood thinners because my neighbour had awful nosebleeds and constant blood tests on warfarin.',
              patientHiddenContextForCoop:
                'Share your neighbour’s warfarin fear; look for validation plus clear plain-English explanation of apixaban.',
              expectedTaskGoal:
                'Validate his bleeding worry warmly, explain how modern apixaban works steadily without weekly blood checks, and mention minor bruising vs. urgent bleeding signs cleanly.',
              requiredTaskKeywords: ['understandable', 'apixaban', 'bruising', 'how does that sound'],
              gradeBPlusClinicianModel:
                'It’s completely understandable to feel nervous after seeing what your neighbour went through. The reassuring news is that we usually recommend a modern tablet called apixaban twice daily, which keeps protection steady without weekly blood checks. Mild bruising can happen, yet the protection against stroke is much bigger than that small risk. How does that sound to you so far?',
            },
            {
              id: 'o6-l4-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Safety-Netting & Collaborative Closure (A4 / C3 / E5)',
              targetIndicatorCodes: ['A4', 'C3', 'E5'],
              patientCueText:
                'No weekly blood tests sounds much easier. What warning signs should I look out for if I do decide to start it?',
              patientHiddenContextForCoop:
                'Sound reassured and ready to hear clear plain-English bleeding red flags.',
              expectedTaskGoal:
                'Outline plain-English bleeding red flags (nosebleed not stopping, dark black stools, blood in urine, head bump), check his understanding, and confirm follow-up.',
              requiredTaskKeywords: ['black stools', 'urine', 'emergency', 'plan'],
              gradeBPlusClinicianModel:
                'I’m glad that sounds much more manageable. Just to summarise your safety plan: if you ever notice a nosebleed that won’t settle, red urine, very dark black stools, or have a bump to the head, please seek urgent medical care straight away. We’ll also give you an alert card and review how you’re getting on in four weeks. Could you walk me through one key warning sign you’d watch for?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Leg Cellulitis IV-to-Oral Antibiotic Switch — Plain-English Discharge Coaching',
          clinicalSetting: 'Acute Medical Ward Discharge Bay',
          patientPersonaName: 'Mrs. Grace Okafor, 59',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a ward nurse preparing Mrs. Grace Okafor, aged 59, for discharge after two days of intravenous antibiotics for a lower-leg skin infection (cellulitis). The redness has shrunk inside the skin-pen border and she is afebrile, ready to finish five days of oral flucloxacillin tablets at home—yet she worries stopping the drip too early means the infection will return.',
          candidateTaskBullets: [
            'Check what Grace understands about why she is switching from the drip to tablets today (E1 / B1).',
            'Reassure her warmly and explain the pen-mark border shrinking and oral antibiotic absorption in plain English (A2 / E2 / E3).',
            'Coach practical home care (finishing all 5 days, resting with leg raised, gentle moisturising) collaboratively (A4 / E2).',
            'Confirm clear infection red flags for returning urgently and check her understanding (C3 / E5).',
          ],
          interlocutorSecretBrief:
            'You are Grace Okafor, 59. Because the leg is still slightly pink and tender, you worry the doctors are rushing you out of bed too soon by stopping the IV drip. You also stand for long hours cooking for family at home. Warm up once the nurse explains the shrinking pen line clearly and shows you how raising your leg helps.',
          forbiddenUnexplainedJargon: [
            'erythema',
            'pyrexia',
            'lymphoedema',
            'bacteraemia',
            'q.d.s.',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.40 },
          gatedIceSecrets: [
            {
              id: 'o6-l4-n-ice-1',
              cueLabel: 'Discharge Fear: Leg still looks pink — worries ward is rushing her off IV drip too early',
              trustThreshold: 0.55,
              topicProbeKeywords: ['drip', 'pink', 'redness', 'home', 'tablets', 'ready', 'early'],
              guardedHesitationReply:
                'I know the ward is busy for beds, Nurse, I just hope the infection does not flare straight back up.',
              unlockedDisclosureText:
                'Because my shin is still slightly pink and tender, I honestly worried the doctors were rushing me out of bed too soon by stopping the vein drip and giving me tablets.',
              targetIndicatorCode: 'B2',
            },
            {
              id: 'o6-l4-n-ice-2',
              cueLabel: 'Home Routine Barrier: Stands for long hours cooking for extended family',
              trustThreshold: 0.67,
              topicProbeKeywords: ['rest', 'elevate', 'stand', 'cooking', 'home', 'family'],
              guardedHesitationReply:
                'I will try to put my feet up when I can at home, Nurse.',
              unlockedDisclosureText:
                'The tricky part at home is that I usually stand at the cooker for three hours preparing meals for my whole family — nobody else cooks unless I ask them to step in.',
              targetIndicatorCode: 'A4',
            },
          ],
          exchanges: [
            {
              id: 'o6-l4-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · E1 Check & Explaining IV-to-Oral Step-Down (A2 / E1 / E2 / E3)',
              targetIndicatorCodes: ['A2', 'E1', 'E2', 'E3'],
              patientCueText:
                'Nurse, my leg is still pink and tender—aren’t you stopping the drip too early? I’m worried the infection will flare straight back up at home.',
              patientHiddenContextForCoop:
                'Sound anxious about going home before the skin looks completely normal.',
              expectedTaskGoal:
                'Validate her concern warmly, check what she noticed about the pen border, explain in plain English why tablets now finish the job safely, and pause to check understanding.',
              requiredTaskKeywords: ['understandable', 'pen line', 'tablets', 'make sense'],
              gradeBPlusClinicianModel:
                'I can hear how worrying it feels to head home while your leg still looks pink, Mrs. Okafor, and it’s completely understandable to ask. First, what have you noticed about the redness compared to our pen line? Because the redness has pulled back inside that line and your temperature is normal, oral antibiotic tablets can now finish clearing the infection safely at home without needing a hospital drip. Does that make sense so far?',
            },
            {
              id: 'o6-l4-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Collaborative Home Leg Care & Tablet Timing (A4 / E2 / E3)',
              targetIndicatorCodes: ['A4', 'E2', 'E3'],
              patientCueText:
                'Seeing it shrink inside the pen line does reassure me. At home I’m usually on my feet cooking for hours—will that slow things down?',
              patientHiddenContextForCoop:
                'Admit standing long hours cooking; listen for collaborative practical suggestions rather than scolding.',
              expectedTaskGoal:
                'Explain gently how resting with the leg raised reduces swelling, explain taking flucloxacillin on an empty stomach for all five days, and invite a realistic routine.',
              requiredTaskKeywords: ['raised', 'five days', 'empty stomach', 'how would you feel'],
              gradeBPlusClinicianModel:
                'That’s a really helpful point to raise. Standing for long stretches lets extra fluid pool in the lower leg, so resting on a sofa with your leg raised on cushions between kitchen tasks helps the swelling settle much faster. It would also be best to finish all five days of your antibiotic tablets on an empty stomach so your body absorbs them well. How would you feel about taking short seated breaks with your leg up while cooking?',
            },
            {
              id: 'o6-l4-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Red-Flag Safety Net & Teach-Back Closure (C3 / E3 / E5)',
              targetIndicatorCodes: ['C3', 'E3', 'E5'],
              patientCueText:
                'I can definitely sit with my leg propped up between tasks. What warning signs would mean I need to come straight back?',
              patientHiddenContextForCoop:
                'Sound confident and engaged; ready for clear return warning signs.',
              expectedTaskGoal:
                'Give crisp plain-English return red flags (redness spreading past the pen mark, fever/shivering, worsening pain), confirm GP check, and check understanding.',
              requiredTaskKeywords: ['past the pen', 'fever', 'shivering', 'walk me through'],
              gradeBPlusClinicianModel:
                'Just to summarise your safety plan: if the redness ever spreads past the pen line, your pain worsens sharply, or you develop a high fever or shivering, please return to urgent care straight away. Before we finish, could you walk me through the main warning signs you’ll watch for at home?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second Lay Translation & Chunk-Check Recall',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l4-r1',
          question:
            'What happens in OET Speaking when a clinician delivers a 90-word explanation without a single comprehension check?',
          options: [
            'Information Giving (E) and Providing Structure (C) are capped at 1/3 (EG-OET-07)',
            'It earns 6/6 Fluency automatically',
            'Patients retain 100% of the instructions',
            'Only grammar is checked',
          ],
          correctAnswer:
            'Information Giving (E) and Providing Structure (C) are capped at 1/3 (EG-OET-07)',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Chunking explanations into ~20-second bites followed by a check-in prevents information overload.',
        },
        {
          id: 'o6-l4-r2',
          question:
            'What should you check BEFORE launching into an explanation of a new diagnosis or medication (Indicator E1)?',
          options: [
            'What the patient already knows or has been told',
            'Every lab result from the past five years',
            'Whether they know Latin terminology',
            'Their postal code',
          ],
          correctAnswer: 'What the patient already knows or has been told',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Indicator E1 explicitly scores discovering the patient’s starting knowledge before explaining.',
        },
        {
          id: 'o6-l4-r3',
          question:
            'Which phrase turns "melaena and haematuria" into Grade A patient-safe lay English?',
          options: [
            'Very dark black stools or blood in your urine',
            'Upper GI melaena and macroscopic haematuria',
            'Occult visceral bleeding phenomena',
            'Gastro-renal exudate',
          ],
          correctAnswer: 'Very dark black stools or blood in your urine',
          errorGenomeId: 'eg_oet_01_jargon_leakage',
          explanation:
            'Concrete visual patient descriptions enable rapid emergency recognition at home.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L5 — Inhaler, Insulin & Medication Teach-Back Coaching
   * ======================================================================== */
  'o6-l5': {
    wardBriefing: {
      clinicalContextLabel: 'Device Technique & Medication Teach-Back Coaching (C2 / E3)',
      examPaperLabel: 'OET Speaking · Stepwise Device & Regimen Coaching',
      timeBudgetLabel: '38 min (3m Prep + 5m Teach-Back Coaching OSCE)',
      targetCriteria: ['C2 Stepwise Signposting', 'E3 Active Teach-Back', 'A4 Collaborative Coaching'],
      cPlusPlateauTrap:
        'Rattling off eight inhaler or insulin-pen steps in one unbroken breath and closing with a weak yes/no question ("You understood all that, right?"), where shy patients nod yes while still making dangerous dosing mistakes.',
      gradeBPlusClinicalShift:
        'Break device training into 3 crisp signposted steps ("Step 1... Step 2... Step 3..."), put the responsibility for clarity on yourself ("Just to make sure I explained clearly..."), and invite active Teach-Back ("Could you walk me through how you’ll do this at home?").',
      briefingAudioScript:
        'Welcome to Lesson 5. Asking "Do you understand?" almost always produces a polite yes—even when a patient is about to stop their preventer inhaler or inject insulin incorrectly. Master non-shaming Teach-Back: take ownership of clarity and invite the patient to talk you through the key steps in their own words.',
      strategyMicroCheck: {
        question:
          'You have just taught a newly diagnosed asthma patient how to use her daily brown preventer puffer with a spacer. Which Teach-Back prompt scores E3 3/3?',
        trapOption:
          'You understood every step I said, didn’t you? Don’t forget to rinse.',
        shiftOption:
          'Just to check I’ve explained clearly, could you walk me through how you’ll use your brown preventer and spacer tomorrow morning?',
        explanation:
          'Takes blame off the patient ("Just to check I’ve explained clearly") and verifies real-world home execution cleanly.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u14',
          coreLessonId: 'u14-l1',
          prerequisiteSkillLabel: 'Sequenced Process Coaching',
        },
      ],
      urduBriefingGloss:
        'صرف "کیا آپ سمجھ گئے؟" پوچھنے پر مریض جھجھک میں ہاں کہہ دیتا ہے۔ اس کے بجائے Teach-Back استعمال کریں: "یہ جانچنے کے لیے کہ میں نے واضح سمجھایا ہے، کیا آپ اپنے الفاظ میں بتا سکتے ہیں کہ گھر پر پہلا قدم کیا ہوگا؟"',
    },
    pragmaticShift: {
      title: 'Yes/No Compliance Quiz vs. Shame-Free Active Teach-Back',
      clinicalRationale:
        'Shame-free Teach-Back is the gold standard of safe medication coaching across UK NHS and Australian hospital frameworks—and directly unlocks 3/3 on Indicator E3.',
      opdTrapSpecimen: {
        label: 'Directive Lecture + Closed Quiz (E3 = 1/3)',
        quote:
          'You must dial 16 units, pinch the belly, inject for ten seconds, rotate sites, and if glucose drops under 4 eat sweets. Got it?',
        whyItLosesMarks:
          'Crammed imperative list ending in a closed yes/no check ("Got it?") that tests nothing and intimidates the patient.',
      },
      patientCenteredModel: {
        label: '3-Step Signposted Teach-Back (C2 & E3 = 3/3)',
        quote:
          'First we dial your dose and attach a fresh needle; next we inject gently into a rotated tummy spot and count slowly to ten. Just to make sure I’ve explained clearly, could you walk me through how you’ll give tonight’s dose?',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Crisp signposting, calm collaborative tone, and shame-free verification of real home mastery.',
      },
      urduContrastiveNote:
        'دوا یا انہیلر کے مراحل کو مختصر حصوں میں ترتیب سے سکھائیں اور مریض کو اپنے الفاظ میں دہرانے کا دوستانہ موقع دیں۔',
      keyTakeawayRule:
        'Teach-Back Frame: "Just to make sure I’ve explained clearly, could you walk me through...?" (Never "Got it?" or "Do you understand?").',
      verificationCheck: {
        question:
          'Why is "Just to make sure I explained clearly..." the ideal lead-in to Teach-Back?',
        options: [
          'It frames the check as testing the clinician’s clarity rather than quizzing or embarrassing the patient',
          'It saves you from explaining warning signs',
          'It lets you speak for 90 seconds nonstop',
        ],
        correctAnswer:
          'It frames the check as testing the clinician’s clarity rather than quizzing or embarrassing the patient',
        explanation:
          'Removing patient shame encourages honest questions and catches technique gaps immediately.',
      },
    },
    triageSprint: {
      title: 'Device Coaching & Teach-Back Sprint',
      instruction:
        'Classify each coaching phrase as Strong Teach-Back / Signposting or Weak Lecture / Quiz.',
      categories: ['Strong Teach-Back / Signposting', 'Weak Lecture / Quiz'],
      items: [
        {
          id: 'o6-l5-t1',
          clinicalSnippet:
            'Just to make sure I’ve explained clearly, could you tell me in your own words what you’d do first if you start feeling shaky or sweaty?',
          contextTag: 'Hypo Teach-Back',
          correctCategory: 'Strong Teach-Back / Signposting',
          criterionCode: 'E3 / E5',
          explanation:
            'Shame-free Teach-Back verifying life-saving hypoglycaemia Rule-of-15 recall.',
        },
        {
          id: 'o6-l5-t2',
          clinicalSnippet:
            'You must shake it, fire two puffs together, never skip, and rinse—understood?',
          contextTag: 'Rushed Directive',
          correctCategory: 'Weak Lecture / Quiz',
          criterionCode: 'EG-OET-04 / EG-OET-07',
          explanation:
            'Authoritarian command, clinical error (two puffs together instead of one at a time!), and weak yes/no check.',
        },
        {
          id: 'o6-l5-t3',
          clinicalSnippet:
            'Step one is shaking the puffer and clicking one puff into the spacer; step two is taking five slow breaths; step three is rinsing your mouth afterwards. How does that sound so far?',
          contextTag: 'Spacer Steps',
          correctCategory: 'Strong Teach-Back / Signposting',
          criterionCode: 'C2 / E2 / E3',
          explanation:
            'Clear 3-step sequence paired with a friendly check-in.',
        },
        {
          id: 'o6-l5-t4',
          clinicalSnippet:
            'Don’t forget to avoid lipohypertrophy by rotating subcutaneous abdominal depots daily.',
          contextTag: 'Jargon Leak',
          correctCategory: 'Weak Lecture / Quiz',
          criterionCode: 'EG-OET-01',
          explanation:
            'Unexplained jargon ("lipohypertrophy", "subcutaneous abdominal depots") instead of "lumpy skin spots on your tummy".',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Teach-Back Studio — Preventive Asthma Inhaler/Spacer vs. Basal Insulin & Hypo Safety',
      instructions:
        'Coach step-by-step in plain English without unexplained jargon, address fears warmly, and verify mastery using shame-free active Teach-Back.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Daily Preventer Inhaler & Spacer — Technique & Steroid Myth Coaching',
          clinicalSetting: 'General Practice Respiratory Clinic',
          patientPersonaName: 'Ms. Hannah Siddiqui, 27',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a GP starting Ms. Hannah Siddiqui, a 27-year-old university student, on a daily low-dose inhaled steroid preventer (brown inhaler) with a spacer after she needed her blue reliever inhaler five days a week. She worries "steroids" cause weight gain and wonders why she needs a plastic spacer.',
          candidateTaskBullets: [
            'Explore Hannah’s worries about daily steroid inhalers before instructing (B1 / B2 / E1).',
            'Reassure her in plain English that tiny inhaled doses target only the breathing tubes (not bodybuilding/tablet steroids) and explain why the spacer delivers more medicine safely (E2 / E3).',
            'Coach the 3-step spacer & mouth-rinsing routine cleanly without jargon (C2 / E2).',
            'Verify her home routine using shame-free active Teach-Back and confirm review (E3 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Hannah Siddiqui, 27. You associate the word "steroid" with swollen cheeks and weight gain from oral tablets your uncle took, and think plastic spacers are only for little kids. Once the doctor explains gently how tiny local doses calm airway swelling and improve lung delivery, feel relieved and happily talk through your daily routine.',
          forbiddenUnexplainedJargon: [
            'oropharyngeal candidiasis',
            'bronchoconstriction',
            'inhaled corticosteroid prophylaxis',
            'dysphonia',
            'saba overuse',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l5-m-ice-1',
              cueLabel: 'Spacer Myth: Thinks plastic spacers are only for young children',
              trustThreshold: 0.54,
              topicProbeKeywords: ['spacer', 'tube', 'puffer', 'technique', 'inhaler'],
              guardedHesitationReply:
                'I usually just spray the inhaler straight into my mouth, Doctor — it seems quicker.',
              unlockedDisclosureText:
                'Honestly, I always thought those big plastic spacer tubes were just for little kids and felt slightly silly using one as a twenty-seven-year-old.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l5-m-ice-2',
              cueLabel: 'Steroid Myth: Saw uncle gain weight and swollen cheeks from oral steroid tablets',
              trustThreshold: 0.68,
              topicProbeKeywords: ['steroid', 'preventer', 'weight', 'side effect', 'swollen', 'brown'],
              guardedHesitationReply:
                'I am not super keen on taking a daily medicine if I can manage without it, Doctor.',
              unlockedDisclosureText:
                'When I heard the brown inhaler contains a steroid, I panicked — my uncle took steroid tablets and developed swollen cheeks and major weight gain, so I did not want that happening to me.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l5-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Exploring Steroid Fear & Plain-English Distinction (A2 / B2 / E2)',
              targetIndicatorCodes: ['A2', 'B2', 'E2'],
              patientCueText:
                'Doctor, when you said daily steroid inhaler and a spacer, I got worried—won’t steroids make me gain weight, and aren’t spacers just for small children?',
              patientHiddenContextForCoop:
                'Voice both myths clearly; look for warm validation and plain-English reassurance.',
              expectedTaskGoal:
                'Validate her concern warmly, distinguish tiny inhaled airway-calming doses from steroid tablets, explain how a spacer guides medicine straight to the lungs, and check how that feels.',
              requiredTaskKeywords: ['understandable', 'tiny', 'lungs', 'spacer'],
              gradeBPlusClinicianModel:
                'Thank you for raising both of those worries—it’s completely understandable to think of steroid tablets and weight gain. The reassuring news is that this brown preventer uses a tiny local dose that goes straight to calm swelling inside your breathing tubes, not through your whole body. Using the spacer helps far more of that gentle mist reach your lungs rather than landing in your throat. How does that sound so far?',
            },
            {
              id: 'o6-l5-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · 3-Step Signposted Spacer & Rinse Coaching (C2 / E2 / E3)',
              targetIndicatorCodes: ['C2', 'E2', 'E3'],
              patientCueText:
                'Oh, that’s a huge relief—I didn’t realise it stays right in the breathing tubes. How exactly should I use the spacer each day?',
              patientHiddenContextForCoop:
                'Sound engaged and ready to learn the 3 crisp daily steps.',
              expectedTaskGoal:
                'Coach the 3-step routine clearly (1 puff morning & evening even when well -> shake, one puff into spacer, slow deep breath -> rinse mouth and spit water to keep throat healthy) and check clarity.',
              requiredTaskKeywords: ['morning and evening', 'one puff', 'rinse', 'make sense'],
              gradeBPlusClinicianModel:
                'Let’s walk through three simple steps. First, use your brown preventer every morning and evening, even on good days, to keep your airways calm. Next, shake the puffer, release one puff into the spacer, and take a slow deep breath in. Finally, rinse your mouth with water and spit it out afterwards to prevent a sore throat or hoarse voice. Does that make sense so far?',
            },
            {
              id: 'o6-l5-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Shame-Free Active Teach-Back & Follow-Up (E3 / C3 / A4)',
              targetIndicatorCodes: ['E3', 'C3', 'A4'],
              patientCueText:
                'Yes, rinsing afterwards makes total sense and sounds easy to pair with brushing my teeth!',
              patientHiddenContextForCoop:
                'Be happy to demonstrate Teach-Back when invited warmly.',
              expectedTaskGoal:
                'Affirm her toothbrushing link, run a brief shame-free Teach-Back inviting her to summarize her daily vs. blue-reliever routine, and confirm 4-week review.',
              requiredTaskKeywords: ['walk me through', 'blue reliever', 'four weeks', 'brushing'],
              gradeBPlusClinicianModel:
                'Pairing it with brushing your teeth is a brilliant idea! Just to check I’ve explained clearly, could you walk me through how you’ll use your brown preventer each day and when you’d still reach for your blue reliever? We’ll review how your breathing feels together in four weeks, and please reach out sooner if your symptoms worsen.',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Starting Basal Insulin Pen — Injection Technique & Rule-of-15 Teach-Back',
          clinicalSetting: 'Community Diabetes Nursing Clinic',
          patientPersonaName: 'Mr. Kenneth Hughes, 61',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a diabetes specialist nurse teaching Mr. Kenneth Hughes, aged 61, how to start a once-nightly basal insulin pen (12 units at bedtime). He feels nervous about needle pain and terrified of his blood sugar dropping dangerously low overnight.',
          candidateTaskBullets: [
            'Acknowledge Kenneth’s needle and low-sugar worries warmly before starting technique steps (A2 / B1 / B2).',
            'Coach the 3-step pen injection routine (fresh tiny needle, dial 12 units, rotate tummy spots and hold 10 seconds) in plain English (C2 / E2).',
            'Explain low-blood-sugar warning signs and the plain-English Rule of 15 (fast sugar + recheck in 15 minutes) without jargon (E2 / E5).',
            'Confirm safety using shame-free active Teach-Back and arrange 48-hour phone check-in (E3 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Kenneth Hughes, 61. You expect the insulin pen to hurt like a hospital blood draw and dread passing out from low sugar in your sleep. Relax visibly when the nurse explains how tiny 4 mm pen needles feel and gives you a crystal-clear bedside rescue plan.',
          forbiddenUnexplainedJargon: [
            'lipohypertrophy',
            'nocturnal hypoglycaemia',
            'subcutaneous depot',
            'neuroglycopenic',
            'titration',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.40 },
          gatedIceSecrets: [
            {
              id: 'o6-l5-n-ice-1',
              cueLabel: 'Needle Fear: Expects insulin pen to hurt like a hospital blood draw',
              trustThreshold: 0.55,
              topicProbeKeywords: ['needle', 'pain', 'hurt', 'inject', 'pen', 'skin'],
              guardedHesitationReply:
                'I have never liked needles much, Nurse, so I am just bracing myself for tonight.',
              unlockedDisclosureText:
                'Truthfully, I have been picturing a thick hospital blood-draw needle stabbing my stomach every single evening and wondering how I will ever bring myself to press it in.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l5-n-ice-2',
              cueLabel: 'Night-Time Fear: Dreads passing out from low blood sugar during sleep',
              trustThreshold: 0.68,
              topicProbeKeywords: ['low sugar', 'hypo', 'sleep', 'night', 'pass out', 'faint'],
              guardedHesitationReply:
                'I just want to make sure the dose is safe once I turn the lights off at bedtime, Nurse.',
              unlockedDisclosureText:
                'What truly terrifies me is taking insulin before bed and dropping so low in my sleep that I pass out and never wake up in time to fix it.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l5-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Empathy for Needle Fear & 3-Step Pen Coaching (A2 / C2 / E2 / E3)',
              targetIndicatorCodes: ['A2', 'C2', 'E2', 'E3'],
              patientCueText:
                'Nurse, I’m honestly dreading sticking a needle into myself every night—is it going to hurt, and how do I make sure I don’t mess up the dose?',
              patientHiddenContextForCoop:
                'Sound genuinely uneasy about self-injecting; listen for gentle reassurance and clear steps.',
              expectedTaskGoal:
                'Validate his fear warmly, reassure him about ultra-fine short pen needles, coach the 3 crisp steps (attach fresh needle & test prime -> dial 12 units -> inject into rotated tummy spot counting slowly to ten), and check how that feels.',
              requiredTaskKeywords: ['understandable', '12 units', 'count to ten', 'rotate'],
              gradeBPlusClinicianModel:
                'It’s completely understandable to feel uneasy about self-injecting, Mr. Hughes—almost everyone feels that way at first, yet these pen needles are tiny and hair-thin so most people barely feel a tap. First, click on a fresh needle and test a small drop; next, dial 12 units and press gently into a rotated tummy spot so skin stays smooth; finally, hold and count slowly to ten. How does that sound so far?',
            },
            {
              id: 'o6-l5-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Plain-English Low-Sugar Warning Signs & Rule of 15 (B2 / E2 / E5)',
              targetIndicatorCodes: ['B2', 'E2', 'E5'],
              patientCueText:
                'That sounds gentler than I pictured. My other big worry is my sugar dropping too low at night—what would I feel and what should I do?',
              patientHiddenContextForCoop:
                'Share your fear of overnight low blood sugar; respond well to simple clear rescue steps.',
              expectedTaskGoal:
                'Validate his concern, explain plain low-sugar signs (shaking, sweating, dizziness), explain keeping fast-acting glucose nearby and rechecking after 15 minutes (Rule of 15), and check clarity.',
              requiredTaskKeywords: ['shaky', 'sweaty', '15 minutes', 'glucose'],
              gradeBPlusClinicianModel:
                'That’s a very smart question, and starting gently at 12 units keeps that risk low. If your blood sugar dips below 4, you might feel shaky, sweaty, or dizzy. Keeping fast-acting glucose tablets or a small glass of sweet juice right beside your bed lets you treat it straight away, then recheck your sugar after 15 minutes until it climbs safely above 4. Does that make sense so far?',
            },
            {
              id: 'o6-l5-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Active Teach-Back & 48-Hour Support Closure (E3 / C3 / A4)',
              targetIndicatorCodes: ['E3', 'C3', 'A4'],
              patientCueText:
                'Keeping glucose tablets beside my bed makes me feel much safer. I think I’m ready to give it a go tonight.',
              patientHiddenContextForCoop:
                'Sound reassured and proud; respond openly to a friendly Teach-Back invite.',
              expectedTaskGoal:
                'Run a shame-free Teach-Back verifying his injection hold/low-sugar rescue plan, give him a written bedside card, and confirm a 48-hour nurse call.',
              requiredTaskKeywords: ['walk me through', '48 hours', 'call', 'questions'],
              gradeBPlusClinicianModel:
                'I’m really pleased you feel more confident. Just to make sure I’ve explained clearly, could you walk me through your first step if you ever feel shaky or sweaty at night? We’ll write everything on your bedside card and I’ll phone you in 48 hours so you’re never managing this alone. Are there any final questions on your mind?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second Teach-Back Coaching Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l5-r1',
          question:
            'Which check-in question best demonstrates Indicator E3 (checking patient understanding)?',
          options: [
            'Just to make sure I’ve explained clearly, could you walk me through how you’ll use your spacer at home?',
            'You understood everything I just said, right?',
            'Do you have any medical training?',
            'I will repeat all ten steps faster.',
          ],
          correctAnswer:
            'Just to make sure I’ve explained clearly, could you walk me through how you’ll use your spacer at home?',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Non-shaming active Teach-Back verifies real comprehension without embarrassing the patient.',
        },
        {
          id: 'o6-l5-r2',
          question:
            'How should "preventing lipohypertrophy" be phrased to a patient starting an insulin pen?',
          options: [
            'Moving to a fresh spot on your tummy each night so the skin stays smooth and absorbs insulin evenly',
            'Avoiding subcutaneous lipohypertrophic nodules via systematic dermatome rotation',
            'You must rotate injection sites or else your insulin will fail',
            'Do not inject near your ribs',
          ],
          correctAnswer:
            'Moving to a fresh spot on your tummy each night so the skin stays smooth and absorbs insulin evenly',
          errorGenomeId: 'eg_oet_01_jargon_leakage',
          explanation:
            'Plain everyday language explains both the action and the practical reason cleanly.',
        },
        {
          id: 'o6-l5-r3',
          question:
            'Why should device coaching be grouped into 3 short signposted steps rather than one long paragraph?',
          options: [
            'Signposted chunks (C2) prevent working-memory overload and allow mid-explanation check-ins (E3)',
            'Because OET bans speaking more than 10 words per turn',
            'So you can avoid answering patient questions',
            'Only to slow down the clock',
          ],
          correctAnswer:
            'Signposted chunks (C2) prevent working-memory overload and allow mid-explanation check-ins (E3)',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Structured 3-step signposting lifts both Providing Structure (C) and Information Giving (E) to 3/3.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L6 — OARS Motivational Interviewing & Graded Modals for Resistant Patients
   * ======================================================================== */
  'o6-l6': {
    wardBriefing: {
      clinicalContextLabel: 'OARS Motivational Interviewing & Graded Modals (A3 / A4)',
      examPaperLabel: 'OET Speaking · Negotiating Lifestyle & Adherence Resistance',
      timeBudgetLabel: '38 min (3m Prep + 5m Resistant-Patient OSCE)',
      targetCriteria: ['A3 Non-Judgemental Attitude', 'A4 Respecting Autonomy', 'Graded Modals'],
      cPlusPlateauTrap:
        'Lecturing or scolding a resistant patient ("You must quit smoking immediately or you will have a fatal stroke! Do not eat salty food!")—triggering reactance, failing A3/A4, and capping Relationship Building at 1/3.',
      gradeBPlusClinicalShift:
        'Roll with resistance using OARS (Open questions, Affirmations, Reflections, Summaries) + Ask-Tell-Ask + Graded Modals ("How would you feel about exploring one realistic first step together?").',
      briefingAudioScript:
        'Welcome to Lesson 6. One of OET’s favorite Speaking scenarios is the reluctant or resistant patient—a smoker after a mini-stroke or a heart-failure patient tired of fluid limits. If you issue authoritarian commands like "You must stop," your score collapses. Use OARS reflections, respect their autonomy, and negotiate one small realistic step together.',
      strategyMicroCheck: {
        question:
          'A 57-year-old delivery driver who just had a mini-stroke (TIA) says "Smoking is the only thing that calms my nerves—don’t tell me to quit cold turkey!" Which response earns A3 & A4 3/3?',
        trapOption:
          'You must quit smoking today—if you don’t stop immediately you are risking a massive stroke.',
        shiftOption:
          'I can hear how much smoking has been your main stress outlet, and I’m not here to lecture you. Would it be alright if I shared how stopping protects your brain after a mini-stroke, and then we look at supported options like patches that make cravings gentler?',
        explanation:
          'Reflects his stress cue without judgement (A3), asks permission before advising (Ask-Tell-Ask), and honors autonomy (A4).',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u13',
          coreLessonId: 'u13-l2',
          prerequisiteSkillLabel: 'Collaborative Option Weighing',
        },
      ],
      urduBriefingGloss:
        'ضدی یا مزاحمت کرنے والے مریض کو سخت حکم ("You must stop") دینا الٹا ردعمل پیدا کرتا ہے۔ OARS تکنیک اور نرم تعاون والے جملے ("How would you feel about trying...") استعمال کریں اور مریض کی خودمختاری کا احترام کریں۔',
    },
    pragmaticShift: {
      title: 'Paternalistic Scolding Imperatives vs. OARS Collaborative Negotiation',
      clinicalRationale:
        'Scare tactics and bare imperatives violate Indicators A3 and A4. Patients adopt lasting change when clinicians validate their barriers and co-design a realistic step.',
      opdTrapSpecimen: {
        label: 'Authoritarian Scolding (A3 & A4 = 1/3 -> EG-OET-04)',
        quote:
          'You have to stop drinking extra tea and do not eat salty curries—you must obey the 1.5 litre limit or you will be back in hospital.',
        whyItLosesMarks:
          'Uses three bare imperatives ("You have to", "do not eat", "you must obey") that alienate the patient immediately.',
      },
      patientCenteredModel: {
        label: 'OARS Graded Modal Negotiation (A3 & A4 = 3/3)',
        quote:
          'I can hear how frustrating sticking to a 1.5 litre fluid limit feels when sharing tea with family matters so much to you. One practical option might be using smaller teacups and seasoning meals with fresh herbs instead of salt—how would you feel about trying that?',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Honors cultural/social meaning of tea, avoids scolding, and negotiates practical alternatives respectfully.',
      },
      urduContrastiveNote:
        'مریض پر خوف طاری کرنے یا ڈانٹنے کے بجائے اس کی روزمرہ مشکل تسلیم کریں اور باہمی مشورے سے ایک قابلِ عمل پہلا قدم طے کریں۔',
      keyTakeawayRule:
        'Resistance Formula: Reflect the barrier -> Ask permission to share clinical benefit -> Offer 2 realistic choices with graded modals.',
      verificationCheck: {
        question:
          'Which phrase best reflects OET Indicator A4 (respecting patient autonomy)?',
        options: [
          'The choice is always yours, and one helpful option might be starting nicotine patches to take the edge off cravings—what feels realistic for you?',
          'You have no choice—you must throw away your cigarettes right now.',
          'Never argue with medical advice.',
        ],
        correctAnswer:
          'The choice is always yours, and one helpful option might be starting nicotine patches to take the edge off cravings—what feels realistic for you?',
        explanation:
          'Explicitly respects patient agency while offering evidence-based support.',
      },
    },
    triageSprint: {
      title: 'OARS Graded Modal vs. Authoritarian Directive Sprint',
      instruction:
        'Classify each negotiation phrase as Collaborative Graded Modal (A3/A4) or Authoritarian Trap (EG-OET-04).',
      categories: ['Collaborative Graded Modal (A3/A4)', 'Authoritarian Trap (EG-OET-04)'],
      items: [
        {
          id: 'o6-l6-t1',
          clinicalSnippet:
            'It sounds like cigarettes have been your main way of coping with long driving shifts. How would you feel about looking at nicotine replacement so you don’t face cravings empty-handed?',
          contextTag: 'Smoking TIA',
          correctCategory: 'Collaborative Graded Modal (A3/A4)',
          criterionCode: 'A3 / A4',
          explanation:
            'Reflects coping habit empathetically and frames support collaboratively.',
        },
        {
          id: 'o6-l6-t2',
          clinicalSnippet:
            'You must stop smoking immediately and do not make excuses about work stress.',
          contextTag: 'Scolding Command',
          correctCategory: 'Authoritarian Trap (EG-OET-04)',
          criterionCode: 'EG-OET-04',
          explanation:
            'Dismisses stress and issues a paternalistic command.',
        },
        {
          id: 'o6-l6-t3',
          clinicalSnippet:
            'Many patients find pouring their 1.5 litre water allowance into a morning jug makes tracking effortless without feeling policed—would you be open to trying that?',
          contextTag: 'Heart Failure Fluid',
          correctCategory: 'Collaborative Graded Modal (A3/A4)',
          criterionCode: 'A4 / E2',
          explanation:
            'Normalizes the challenge ("Many patients find...") and asks autonomy-respecting consent.',
        },
        {
          id: 'o6-l6-t4',
          clinicalSnippet:
            'You have to obey the sodium restriction or you will keep getting readmitted.',
          contextTag: 'Threat Imperative',
          correctCategory: 'Authoritarian Trap (EG-OET-04)',
          criterionCode: 'EG-OET-04',
          explanation:
            'Threat-based compliance language damages rapport and lowers A3/A4.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Motivational Interviewing Studio — Post-TIA Smoking Cessation vs. Heart Failure Fluid Limits',
      instructions:
        'Use OARS reflections, Ask-Tell-Ask permission, and collaborative graded modals—avoiding bare "You must" commands.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Post-TIA Smoking Cessation — Rolling With Resistance via OARS',
          clinicalSetting: 'Outpatient Stroke & TIA Prevention Clinic',
          patientPersonaName: 'Mr. Colin Fraser, 57',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a doctor reviewing Mr. Colin Fraser, a 57-year-old delivery driver one week after a transient ischaemic attack (mini-stroke causing temporary left arm weakness). He takes his new preventive tablets reliably, yet continues smoking 20 cigarettes daily and bristles whenever clinicians lecture him to quit.',
          candidateTaskBullets: [
            'Affirm his strong adherence to preventive tablets and explore his honest feelings about smoking without judgement (A3 / B1).',
            'Reflect his stress-relief barrier authentically and ask permission before linking smoking to future stroke risk in plain English (A2 / A4 / E2).',
            'Explore practical supported quit options (nicotine patches/gum, quit-line coaching) using graded modals rather than imperatives (A4 / E3).',
            'Co-agree one realistic first step and a supportive follow-up check (C3 / E4).',
          ],
          interlocutorSecretBrief:
            'You are Colin Fraser, 57. You quit cold turkey once ten years ago and felt miserable and irritable within 48 hours, so you resist any lecture. However, last week’s numb left arm quietly scared you because you want to walk your daughter down the aisle next summer. If the doctor respects your choice and suggests nicotine patches + gradual support, soften and agree to try.',
          forbiddenUnexplainedJargon: [
            'transient ischaemic attack',
            'atherosclerotic plaque rupture',
            'cerebrovascular accident',
            'vasoconstriction',
            'antiplatelet prophylaxis',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l6-m-ice-1',
              cueLabel: 'Past Quit Barrier: Failed cold turkey 10 years ago with awful irritability',
              trustThreshold: 0.55,
              topicProbeKeywords: ['smoking', 'quit', 'stopped', 'cigarettes', 'stress', 'irritable'],
              guardedHesitationReply:
                'Every doctor tells me to quit, Doctor — easier said than done when work is stressful.',
              unlockedDisclosureText:
                'I tried quitting cold turkey ten years ago and felt so miserable and snappy after forty-eight hours that I went straight back to smoking — that is why I hate being lectured about it.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l6-m-ice-2',
              cueLabel: 'Core Motivation: Last week’s numb arm scared him — wants to walk daughter down the aisle',
              trustThreshold: 0.68,
              topicProbeKeywords: ['daughter', 'wedding', 'stroke', 'numb', 'arm', 'scared', 'important'],
              guardedHesitationReply:
                'I know last week’s turn was a warning sign, Doctor, I just need to handle it at my own pace.',
              unlockedDisclosureText:
                'If I am being completely honest, having my left arm go numb last week terrified me — my daughter gets married next summer and I desperately want to be healthy enough to walk her down the aisle.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l6-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Affirmation & Non-Judgemental Exploration (A1 / A3 / B1)',
              targetIndicatorCodes: ['A1', 'A3', 'B1'],
              patientCueText:
                'Look Doctor, I’ve taken every single blood-thinning tablet since my mini-stroke, so please don’t lecture me about smoking—it’s the only thing keeping me sane during twelve-hour shifts.',
              patientHiddenContextForCoop:
                'Sound defensive upfront; soften only if the doctor affirms your tablet adherence and avoids lecturing.',
              expectedTaskGoal:
                'Affirm his dedication to his tablets, validate his long-shift stress with zero lecturing, and ask an open OARS question about his past experience or thoughts on cutting down.',
              requiredTaskKeywords: ['well done', 'stress', 'lecture', 'thoughts'],
              gradeBPlusClinicianModel:
                'First, well done for sticking so faithfully with every preventive tablet since your mini-stroke, Mr. Fraser—that already gives you strong protection, and I promise I’m not here to lecture you. I can hear how stressful twelve-hour shifts are and how much smoking has been your main outlet. If it’s alright to ask, what has been on your mind about smoking since last week’s scare?',
            },
            {
              id: 'o6-l6-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Ask-Tell-Ask Benefit & Supported Options (A2 / A4 / E2 / E3)',
              targetIndicatorCodes: ['A2', 'A4', 'E2', 'E3'],
              patientCueText:
                'Honestly, watching my left arm go numb terrified me because I want to be healthy for my daughter’s wedding next year—I just failed miserably going cold turkey ten years ago.',
              patientHiddenContextForCoop:
                'Reveal your daughter’s wedding motivation and fear of miserable withdrawal cravings.',
              expectedTaskGoal:
                'Reflect his powerful motivation (his daughter’s wedding), validate why cold turkey felt miserable, explain in plain English how stopping halves stroke risk quickly, and suggest supported options (nicotine patch + spray/coaching) collaboratively.',
              requiredTaskKeywords: ['daughter', 'nicotine', 'cravings', 'how would you feel'],
              gradeBPlusClinicianModel:
                'Walking your daughter down the aisle is such a meaningful goal, and it makes complete sense why going cold turkey without support felt miserable ten years ago. Would it be alright if I shared one encouraging fact? Cutting out smoke protects your blood vessels quickly, and combining a daily nicotine patch with a fast-acting spray takes the sharp edge off cravings while doubling success. How would you feel about exploring that supported option?',
            },
            {
              id: 'o6-l6-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Co-Agreed Realistic Step & Follow-Up (A4 / C3 / E4)',
              targetIndicatorCodes: ['A4', 'C3', 'E4'],
              patientCueText:
                'Using a patch plus spray sounds much more doable than white-knuckling it alone. Could we start with that and check back in a couple of weeks?',
              patientHiddenContextForCoop:
                'Sound genuinely hopeful and committed to the co-created quit plan.',
              expectedTaskGoal:
                'Celebrate his realistic decision, summarize the nicotine patch + spray start date and pharmacy/stop-smoking nurse link, and confirm a 2-week supportive follow-up.',
              requiredTaskKeywords: ['realistic', 'patch', 'two weeks', 'plan'],
              gradeBPlusClinicianModel:
                'That sounds like a really realistic step you can build on. Just to summarise our plan: we’ll prescribe a gentle nicotine patch and quick-relief spray today, link you with our supportive stop-smoking nurse for shift-day tips, and catch up in two weeks to see how you’re feeling. Does that feel manageable for you, and are there any final questions?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Heart Failure Fluid & Salt Limits — Collaborative Lifestyle Negotiation',
          clinicalSetting: 'Community Heart Failure Nurse Visit',
          patientPersonaName: 'Mrs. Yasmin Qadri, 69',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a heart failure nurse visiting Mrs. Yasmin Qadri, aged 69, five days after hospital discharge for ankle swelling and fluid build-up. She finds the 1.5 litre daily fluid guide and low-salt advice miserable because she loves hosting family for hot tea and traditional home-cooked meals.',
          candidateTaskBullets: [
            'Acknowledge warmly how hard fluid and salt limits feel around family hospitality without scolding (A2 / A3).',
            'Explain gently in plain English how extra salt holds water like a sponge and strains the heart pump, checking understanding (E2 / E3).',
            'Co-design practical, culturally respectful compromises (smaller teacup, lemon/fresh spices instead of table salt, morning tracking jug) using graded modals (A4 / B2).',
            'Agree a simple daily weight check and clear red-flag trigger collaboratively (C3 / E5).',
          ],
          interlocutorSecretBrief:
            'You are Yasmin Qadri, 69. Drinking four big mugs of spiced tea with family visitors is your daily joy, and plain unsalted hospital food tasted awful to you. If the nurse tells you strictly "Do not drink tea or eat curries," resist stubbornly; if they respect your food culture and suggest smaller cups plus fresh lemon, garlic, ginger, and spices instead of salt, engage warmly.',
          forbiddenUnexplainedJargon: [
            'decompensated cardiac failure',
            'sodium retention pathophysiology',
            'peripheral pitting oedema',
            'orthopnoea',
            'diuresis',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.40 },
          gatedIceSecrets: [
            {
              id: 'o6-l6-n-ice-1',
              cueLabel: 'Food Culture Barrier: Plain unsalted hospital food tasted awful — fears losing flavour',
              trustThreshold: 0.54,
              topicProbeKeywords: ['salt', 'food', 'diet', 'curries', 'cooking', 'flavour', 'taste'],
              guardedHesitationReply:
                'I know I have to watch what I eat, Nurse, though plain boiled meals are hard to swallow.',
              unlockedDisclosureText:
                'Honestly, Nurse, the plain unsalted hospital food tasted like cardboard to me — if living with heart failure means giving up tasty home curries forever, I do not know how I will manage.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l6-n-ice-2',
              cueLabel: 'Social Joy Cue: Drinking 4 big mugs of spiced tea with visiting family is her daily comfort',
              trustThreshold: 0.67,
              topicProbeKeywords: ['tea', 'fluid', 'mugs', 'cups', 'visitors', 'family', 'drink'],
              guardedHesitationReply:
                'I will try cutting back on water, Nurse, though a warm cup now and then keeps me going.',
              unlockedDisclosureText:
                'Sharing four big mugs of spiced chai whenever my children and grandchildren pop over is the highlight of my whole day — cutting out tea completely would make me feel terribly lonely.',
              targetIndicatorCode: 'A4',
            },
          ],
          exchanges: [
            {
              id: 'o6-l6-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Empathy for Cultural/Social Barrier & OARS Reflection (A2 / A3 / B2)',
              targetIndicatorCodes: ['A2', 'A3', 'B2'],
              patientCueText:
                'Nurse, I’ll be frank—that 1.5 litre fluid sheet and bland low-salt diet make me miserable. Sharing hot tea and tasty home meals with my family is my biggest joy!',
              patientHiddenContextForCoop:
                'Express frustration warmly; wait for respect for your hospitality and meals.',
              expectedTaskGoal:
                'Validate her joy in family hospitality without scolding, reflect why bland rules feel frustrating, and ask permission to share how salt and water work together.',
              requiredTaskKeywords: ['understandable', 'family', 'joy', 'alright'],
              gradeBPlusClinicianModel:
                'Thank you for being so honest with me, Mrs. Qadri—it’s completely understandable to feel frustrated when sharing tea and tasty meals with family means so much to you, and nobody wants you eating bland food. First, would it be alright if I explained briefly why salt and extra fluid make your ankles swell so we can find tasty workarounds together?',
            },
            {
              id: 'o6-l6-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Plain Sponge Analogy & Culturally Respectful Compromises (A4 / E2 / E3)',
              targetIndicatorCodes: ['A4', 'E2', 'E3'],
              patientCueText:
                'Yes, go ahead—I just don’t want to give up flavour or stop sitting down for tea when my grandchildren visit.',
              patientHiddenContextForCoop:
                'Be open to practical swaps like fresh ginger/garlic/lemon/herbs and smaller teacups.',
              expectedTaskGoal:
                'Use a plain sponge analogy linking salt to water build-up, suggest keeping flavour rich with fresh ginger, garlic, herbs, and lemon while switching to smaller teacups and a morning 1.5 L tracking jug, and check how that feels.',
              requiredTaskKeywords: ['sponge', 'spices', 'smaller', 'how would you feel'],
              gradeBPlusClinicianModel:
                'Salt acts like a sponge inside the body, holding extra water that makes your heart work harder and swells your ankles. The wonderful thing is you never need bland food—fresh ginger, garlic, lemon, coriander, and whole spices pack rich flavour without extra salt, and many patients find serving tea in smaller cups lets them still enjoy every family visit inside 1.5 litres. How would you feel about trying smaller teacups and fresh spices this week?',
            },
            {
              id: 'o6-l6-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Co-Agreed Weight Safety Check & Closure (C3 / E3 / E5)',
              targetIndicatorCodes: ['C3', 'E3', 'E5'],
              patientCueText:
                'Smaller cups and extra lemon and ginger sound completely doable—I can definitely still host my family that way!',
              patientHiddenContextForCoop:
                'Sound cheerful and empowered; confirm the daily weight safety-net plan.',
              expectedTaskGoal:
                'Affirm her positive plan, summarize the 1.5 L small-cup routine + morning weight check (calling if weight jumps > 2 kg in 3 days or breathing tightens), and verify clarity.',
              requiredTaskKeywords: ['2 kg', 'weight', 'breathing', 'walk me through'],
              gradeBPlusClinicianModel:
                'I’m so pleased that fits your home life so well! Just to recap our plan: you’ll enjoy smaller teacups within your 1.5 litre allowance, cook with fresh herbs and lemon, and step on your scales each morning—phoning our team straight away if your weight jumps more than 2 kg over three days or your breathing feels tighter. Just to check I’ve explained clearly, could you walk me through what weight jump would prompt a call?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second OARS & Graded Modal Recall',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l6-r1',
          question:
            'What does the "R" stand for in the OARS motivational interviewing framework?',
          options: [
            'Reflections (mirroring the patient’s feelings and barriers without judgement)',
            'Reprimands',
            'Rigid rules',
            'Rapid interrogation',
          ],
          correctAnswer:
            'Reflections (mirroring the patient’s feelings and barriers without judgement)',
          errorGenomeId: 'eg_oet_04_direct_imperative_advice',
          explanation:
            'OARS = Open questions, Affirmations, Reflections, Summaries.',
        },
        {
          id: 'o6-l6-r2',
          question:
            'Which graded modal phrasing best respects patient autonomy (A4) when suggesting a lifestyle change?',
          options: [
            'One practical option might be trying smaller teacups—how would you feel about starting with that?',
            'You must obey this fluid chart without question.',
            'Do not drink tea ever again.',
            'Never skip your rules.',
          ],
          correctAnswer:
            'One practical option might be trying smaller teacups—how would you feel about starting with that?',
          errorGenomeId: 'eg_oet_04_direct_imperative_advice',
          explanation:
            'Collaborative graded modals invite ownership instead of triggering resistance.',
        },
        {
          id: 'o6-l6-r3',
          question:
            'In Ask-Tell-Ask, what should you do right BEFORE sharing medical risk facts with a reluctant smoker?',
          options: [
            'Ask permission ("Would it be alright if I shared how stopping protects your brain after a mini-stroke?")',
            'Interrupt them mid-sentence with statistics',
            'Threaten to discharge them from clinic',
            'Skip mentioning smoking completely',
          ],
          correctAnswer:
            'Ask permission ("Would it be alright if I shared how stopping protects your brain after a mini-stroke?")',
          errorGenomeId: 'eg_oet_04_direct_imperative_advice',
          explanation:
            'Asking permission lowers defensiveness and makes the patient actively listen to the explanation.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L7 — SPIKES Framework for Breaking Difficult Clinical News
   * ======================================================================== */
  'o6-l7': {
    wardBriefing: {
      clinicalContextLabel: 'SPIKES Framework for Difficult Clinical News & Disappointment',
      examPaperLabel: 'OET Speaking · Compassionate Delivery & Emotional Alignment',
      timeBudgetLabel: '40 min (3m Prep + 5m Difficult-News OSCE)',
      targetCriteria: ['A2/B2 Emotional Alignment', 'C2 Pacing & Warning Shot', 'Intelligibility'],
      cPlusPlateauTrap:
        'Blurting out a difficult biopsy diagnosis or cancelled surgery abruptly ("Your biopsy came back positive for coeliac disease so no gluten ever" / "Your surgery is cancelled today") without a gentle warning shot, empathy pause, or shared next step.',
      gradeBPlusClinicalShift:
        'Follow SPIKES smoothly: check Perception first (P) -> invite readiness (I) -> deliver a gentle Warning Shot + plain-English news (K) -> pause and validate Emotion authentically (E) -> co-plan immediate Strategy & Support (S).',
      briefingAudioScript:
        'Welcome to Lesson 7. Delivering unwanted clinical news—whether a lifelong chronic diagnosis or a sudden surgery cancellation after fasting all morning—tests your compassion, pacing, and vocal calm. Always check what the patient expects, give a gentle warning shot, state the news simply, validate their reaction honestly, and build a clear next step together.',
      strategyMicroCheck: {
        question:
          'You have to tell a 54-year-old man who fasted since midnight that his elective knee operation has been postponed due to an overnight emergency trauma case. Which opening follows SPIKES best?',
        trapOption:
          'Your surgery is cancelled because of an emergency so please get dressed and go home—nothing we can do.',
        shiftOption:
          'Mr. Evans, thank you for waiting so patiently since early this morning. I’m really sorry to bring you disappointing news—because an unexpected life-saving emergency needed our operating theatre overnight, we’ve had to postpone your knee operation today. I can hear how frustrating that must feel.',
        explanation:
          'Combines sincere apology, gentle warning shot ("disappointing news"), transparent reason, and immediate emotional validation.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u6',
          coreLessonId: 'u6-l2',
          prerequisiteSkillLabel: 'Calm High-Stakes Responses',
        },
      ],
      urduBriefingGloss:
        'مشکل طبی خبر یا آپریشن ملتوی ہونے کی اطلاع اچانک مت سنائیں۔ SPIKES طریقہ اپنائیں: پہلے ہلکا سا تمہیدی اشارہ (Warning Shot) دیں، صاف اور سادہ خبر سنائیں، جذبات کا احترام کریں، اور اگلا واضح قدم ساتھ طے کریں۔',
    },
    pragmaticShift: {
      title: 'Blunt Administrative Announcement vs. Calm SPIKES Delivery',
      clinicalRationale:
        'Abrupt delivery shocks patients into shutdown so they absorb nothing that follows. A warm warning shot and unhurried empathetic pause keep the clinician-patient alliance intact.',
      opdTrapSpecimen: {
        label: 'Blunt Jargon Dump (A2 & C2 = 1/3)',
        quote:
          'Your duodenal histopathology confirmed Marsh 3 villous atrophy from coeliac disease, so you must strictly eliminate gluten forever.',
        whyItLosesMarks:
          'Zero warning shot, unexplained pathology jargon ("duodenal histopathology", "Marsh 3 villous atrophy"), and harsh imperative.',
      },
      patientCenteredModel: {
        label: 'SPIKES Compassionate Delivery (A2, B2 & E2 = 3/3)',
        quote:
          'I’m sorry it’s been an anxious wait for your biopsy results. I do have clear news that explains why you’ve felt so exhausted: the tiny stomach-lining sample confirmed coeliac disease, which means your bowel reacts to gluten in wheat. How are you feeling hearing that?',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Gentle warning shot, plain-English translation, hopeful framing (answers her fatigue), and immediate emotional check-in.',
      },
      urduContrastiveNote:
        'ناخوشگوار خبر کے بعد فوراً طویل ہدایات مت شروع کریں؛ پہلے رک کر مریض کا ردعمل اور احساسات پوچھیں۔',
      keyTakeawayRule:
        'SPIKES Beat: Check Perception -> Gentle Warning Shot -> Plain-English News -> Validate Emotion -> Co-Plan Next Steps.',
      verificationCheck: {
        question:
          'Right after delivering difficult news ("Your biopsy confirmed coeliac disease"), what should you do BEFORE listing dietary rules?',
        options: [
          'Pause, acknowledge the patient’s emotional reaction, and check how they are feeling hearing the news',
          'Read a 200-word diet sheet straight through without pausing',
          'Tell them "There’s nothing to worry about, calm down"',
        ],
        correctAnswer:
          'Pause, acknowledge the patient’s emotional reaction, and check how they are feeling hearing the news',
        explanation:
          'Addressing Emotion (the E in SPIKES) allows the patient to process the shock before absorbing practical planning.',
      },
    },
    triageSprint: {
      title: 'SPIKES Difficult-News Sequence Matcher',
      instruction:
        'Match each clinician utterance to the correct SPIKES phase or flag as Blunt Trap.',
      categories: ['Warning Shot & Plain News (K)', 'Empathy & Strategy (E / S)', 'Blunt / Jargon Trap'],
      items: [
        {
          id: 'o6-l7-t1',
          clinicalSnippet:
            'I’m sorry to bring disappointing news—because an emergency case needed theatre overnight, we’ve had to postpone today’s operation.',
          contextTag: 'Cancelled Surgery',
          correctCategory: 'Warning Shot & Plain News (K)',
          criterionCode: 'SPIKES K / C2',
          explanation:
            'Sincere warning shot followed by clear, transparent plain-English explanation.',
        },
        {
          id: 'o6-l7-t2',
          clinicalSnippet:
            'I can hear how exhausting waiting since six a.m. and arranging time off work has been—let’s get you breakfast right now and confirm a priority new date before you leave.',
          contextTag: 'Emotional + Action',
          correctCategory: 'Empathy & Strategy (E / S)',
          criterionCode: 'A2 / B2 / S',
          explanation:
            'Validates practical sacrifices and provides immediate tangible care plus rebooking.',
        },
        {
          id: 'o6-l7-t3',
          clinicalSnippet:
            'Your biopsy showed severe Marsh 3 villous atrophy and chronic malabsorption—you must never eat bread again.',
          contextTag: 'Blunt Jargon',
          correctCategory: 'Blunt / Jargon Trap',
          criterionCode: 'EG-OET-01 / EG-OET-04',
          explanation:
            'No warning shot, raw histology jargon, and authoritarian directive.',
        },
        {
          id: 'o6-l7-t4',
          clinicalSnippet:
            'Hearing a lifelong diagnosis feels big—would it help if we pause here, share what worries you most, and link you with our specialist dietitian this week?',
          contextTag: 'Coeliac Support',
          correctCategory: 'Empathy & Strategy (E / S)',
          criterionCode: 'B2 / E3 / S',
          explanation:
            'Honors emotional weight and pairs check-in with specialist multidisciplinary support.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'SPIKES Studio — Confirmed Coeliac Biopsy News vs. Cancelled Elective Surgery',
      instructions:
        'Deliver difficult news with a gentle warning shot, plain-English clarity, genuine empathy for the patient’s emotional shock, and a concrete shared plan.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Confirmed Coeliac Biopsy Results — SPIKES Delivery & Dietitian Support',
          clinicalSetting: 'Outpatient Gastroenterology Clinic',
          patientPersonaName: 'Ms. Priya Menon, 31',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a gastroenterology doctor seeing Ms. Priya Menon, aged 31, to deliver her upper-endoscopy biopsy results after months of bloating, fatigue, and low iron. The biopsy confirmed coeliac disease (meaning a lifelong gluten-free diet is the complete cure, with no cancer found). She looks anxious and fears the worst.',
          candidateTaskBullets: [
            'Check Priya’s expectations and feelings waiting for her biopsy results first (SPIKES P / B1).',
            'Deliver a calm warning shot and clear plain-English diagnosis—immediately clarifying NO cancer and explaining coeliac disease simply (K / E2).',
            'Validate her shock about lifelong food changes empathetically without minimizing (E / A2 / B2).',
            'Co-plan next steps (specialist dietitian referral, iron replacement, check-in) and verify understanding (S / E3 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Priya Menon, 31. You have barely slept worrying your camera biopsy found stomach cancer. When told it is NOT cancer you feel huge relief, then suddenly feel overwhelmed realising you can never eat normal roti, pasta, or bakery bread again. Respond warmly once the doctor validates how huge a food change feels and arranges specialist dietitian coaching.',
          forbiddenUnexplainedJargon: [
            'villous atrophy',
            'histopathology',
            'anti-tissue transglutaminase',
            'marsh grade',
            'malabsorption enteropathy',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l7-m-ice-1',
              cueLabel: 'Hidden Cancer Fear: Barely slept worrying the camera biopsy found stomach cancer',
              trustThreshold: 0.54,
              topicProbeKeywords: ['cancer', 'biopsy', 'camera', 'sleep', 'worried', 'results'],
              guardedHesitationReply:
                'I just want to hear what the biopsy showed straight away, Doctor — waiting has been exhausting.',
              unlockedDisclosureText:
                'I have barely slept a wink for two weeks because I convinced myself the camera biopsy had found stomach cancer — hearing it is definitely not cancer feels like a boulder lifting off my chest.',
              targetIndicatorCode: 'B2',
            },
            {
              id: 'o6-l7-m-ice-2',
              cueLabel: 'Lifestyle Shock: Overwhelmed realising lifelong removal of roti, pasta, and bakery bread',
              trustThreshold: 0.67,
              topicProbeKeywords: ['gluten', 'food', 'roti', 'bread', 'pasta', 'diet', 'eat', 'lifelong'],
              guardedHesitationReply:
                'Okay... I guess I will have to read food labels more carefully from now on.',
              unlockedDisclosureText:
                'Now that the cancer fear has settled, it is suddenly hitting me how huge this is — can I really never share normal roti, pasta, or bakery bread with my family ever again?',
              targetIndicatorCode: 'A2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l7-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · SPIKES P & K: Check Perception, Warning Shot & Plain News (A2 / B1 / E2)',
              targetIndicatorCodes: ['A2', 'B1', 'E2'],
              patientCueText:
                'Doctor, I’ve barely slept all week waiting for my camera-test biopsy results… please just tell me straight, is it something dreadful?',
              patientHiddenContextForCoop:
                'Sound tense and exhausted; look for immediate relief from cancer fear plus plain-English clarity.',
              expectedTaskGoal:
                'Acknowledge her sleepless wait, reassure her immediately there is NO cancer, give a gentle clear explanation of confirmed coeliac disease ("which means your gut lining reacts to gluten in wheat"), and check her reaction.',
              requiredTaskKeywords: ['no cancer', 'coeliac', 'gluten', 'feeling'],
              gradeBPlusClinicianModel:
                'I’m really sorry this wait has cost you sleep, Ms. Menon, and let me reassure you straight away—there is no cancer at all. Your biopsy did give us a clear answer for your exhaustion and bloating: it confirmed coeliac disease, which means your small bowel reacts to gluten found in wheat and barley. How are you feeling hearing that news?',
            },
            {
              id: 'o6-l7-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · SPIKES E: Validating Lifelong Lifestyle Grief (A2 / B2 / A4)',
              targetIndicatorCodes: ['A2', 'B2', 'A4'],
              patientCueText:
                'Oh thank goodness it’s not cancer! Wait—does coeliac disease mean I can never eat normal bread, pasta, or family rotis again for the rest of my life? That feels overwhelming.',
              patientHiddenContextForCoop:
                'Move from cancer relief into overwhelm about lifelong family meals.',
              expectedTaskGoal:
                'Validate how overwhelming lifelong dietary change feels, highlight the positive news that eating gluten-free lets her bowel heal completely without lifelong harsh drugs, and offer practical dietitian support.',
              requiredTaskKeywords: ['overwhelming', 'heal', 'dietitian', 'how does that sound'],
              gradeBPlusClinicianModel:
                'It’s completely understandable to feel overwhelmed—food is woven into every family meal and celebration. The encouraging side is that avoiding gluten allows your gut lining to heal completely so your energy and iron bounce back, and there are wonderful naturally gluten-free flours and foods available. First, we’ll link you directly with our specialist dietitian so you don’t have to figure this out alone. How does that sound so far?',
            },
            {
              id: 'o6-l7-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · SPIKES S: Co-Planned Next Steps & Check-In (C3 / E3 / E4)',
              targetIndicatorCodes: ['C3', 'E3', 'E4'],
              patientCueText:
                'Meeting a dietitian who knows real everyday meals would help massively. What happens with my low iron and follow-up?',
              patientHiddenContextForCoop:
                'Sound calmer and practical; appreciate a crisp summary and follow-up date.',
              expectedTaskGoal:
                'Outline iron replenishment, written coeliac starter guide, dietitian booking, and 3-month repeat blood review, checking whether anything else is on her mind.',
              requiredTaskKeywords: ['iron', 'dietitian', 'three months', 'questions'],
              gradeBPlusClinicianModel:
                'Just to summarise our plan step by step: we’ll book your specialist dietitian appointment within two weeks, start a gentle iron supplement to rebuild your energy, give you a practical starter leaflet today, and repeat your blood tests in three months to track healing. Does that feel clear and manageable, and are there any other questions today?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Cancelled Elective Knee Surgery — Compassionate Delivery & Rebooking',
          clinicalSetting: 'Day Surgery Admissions Lounge',
          patientPersonaName: 'Mr. David Evans, 54',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a senior surgical ward nurse who must inform Mr. David Evans, aged 54, that his elective knee arthroscopy scheduled for 11:00 a.m. has been postponed because an unexpected emergency trauma patient required the operating theatre overnight. David has fasted since midnight and arranged two weeks off work.',
          candidateTaskBullets: [
            'Deliver a sincere apology and gentle warning shot before explaining clearly why today’s surgery is postponed (SPIKES K / A2).',
            'Validate David’s frustration, hunger, and disrupted work arrangements authentically without defensiveness (A2 / B2 / A3).',
            'Offer immediate practical comfort (breakfast/hot drink right away) and explain how priority rebooking within 14 days works (S / E2 / E3).',
            'Confirm his priority rebooking contact and leave him feeling heard and respected (C3 / E4).',
          ],
          interlocutorSecretBrief:
            'You are David Evans, 54. You have been starving since midnight, took unpaid leave from your plumbing business, and psyched yourself up for weeks for today’s knee operation. Initially you feel deeply frustrated and angry. If the nurse gets defensive, stay upset; if they apologize sincerely, validate your lost work time, bring you breakfast immediately, and guarantee a priority new slot within two weeks, soften visibly.',
          forbiddenUnexplainedJargon: [
            'elective theatre list overrun',
            'nil by mouth protocol',
            'arthroscopic meniscectomy',
            'orthopaedic trauma prioritisation',
            'peri-operative pathway',
          ],
          initialPatientState: { trust: 0.38, frustration: 0.48 },
          gatedIceSecrets: [
            {
              id: 'o6-l7-n-ice-1',
              cueLabel: 'Physical Discomfort: Starving since midnight after psyching himself up for weeks',
              trustThreshold: 0.55,
              topicProbeKeywords: ['hungry', 'fasting', 'breakfast', 'eat', 'midnight', 'tea', 'coffee'],
              guardedHesitationReply:
                'Never mind a cup of tea right now, Nurse — I just cannot believe I sat here in a gown all morning for nothing.',
              unlockedDisclosureText:
                'I have been starving since midnight and spent three weeks psyching myself up just to walk through those ward doors — my stomach is in knots.',
              targetIndicatorCode: 'A2',
            },
            {
              id: 'o6-l7-n-ice-2',
              cueLabel: 'Financial Stress: Self-employed plumber who took unpaid leave and cancelled jobs',
              trustThreshold: 0.68,
              topicProbeKeywords: ['work', 'business', 'plumber', 'money', 'leave', 'rebook', 'slot'],
              guardedHesitationReply:
                'It is just a huge mess to rearrange everything on my end, Nurse.',
              unlockedDisclosureText:
                'I run my own small plumbing business — I cancelled a full week of paid jobs and arranged unpaid cover for today, so if I get pushed to the back of a six-month waiting list I will lose serious income.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l7-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · SPIKES K: Sincere Apology, Warning Shot & Clear Reason (A1 / A2 / C2)',
              targetIndicatorCodes: ['A1', 'A2', 'C2'],
              patientCueText:
                'Nurse, I’ve been sitting in this gown starving since six o’clock—are they finally ready to take me down to theatre?',
              patientHiddenContextForCoop:
                'Look eager and hungry; listen closely to how gently and honestly the nurse breaks the cancellation.',
              expectedTaskGoal:
                'Apologize sincerely, give a gentle warning shot, clearly explain the emergency overnight case requiring theatre, and validate how frustrating this news is.',
              requiredTaskKeywords: ['sorry', 'disappointing', 'emergency', 'postpone'],
              gradeBPlusClinicianModel:
                'Hello Mr. Evans, I’m Nurse Bilal, and thank you for waiting so patiently since early this morning. I’m really sorry to bring you disappointing news—because an urgent overnight emergency needed our operating theatre, the surgical team has had to postpone your knee operation today. I can see how frustrating and upsetting hearing that is after preparing all morning.',
            },
            {
              id: 'o6-l7-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · SPIKES E: Validating Lost Work & Offering Immediate Care (A2 / B2 / A3)',
              targetIndicatorCodes: ['A2', 'B2', 'A3'],
              patientCueText:
                'Are you serious?! I’m self-employed—I turned down two weeks of plumbing work and starved myself since midnight for nothing! How long am I stuck waiting now?',
              patientHiddenContextForCoop:
                'Express genuine anger about unpaid leave and hunger; wait for non-defensive empathy and concrete action.',
              expectedTaskGoal:
                'Validate his anger and financial/work sacrifice with zero defensiveness, immediately offer hot food/drink now that fasting ends, and explain priority rebooking within 14 days.',
              requiredTaskKeywords: ['frustration', 'work', 'breakfast', '14 days'],
              gradeBPlusClinicianModel:
                'I hear your frustration completely, Mr. Evans—turning down self-employed work and fasting since midnight only to be postponed feels deeply unfair, and I’m truly sorry for the disruption. First, let’s get you out of that gown and bring you a hot breakfast and tea straight away. Next, hospital policy places cancelled patients at top priority so our bookings coordinator will confirm a guaranteed new date within 14 days. How does that sound as an immediate start?',
            },
            {
              id: 'o6-l7-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · SPIKES S: Confirming Priority Contact & Respectful Closure (C3 / E3 / E4)',
              targetIndicatorCodes: ['C3', 'E3', 'E4'],
              patientCueText:
                'A cup of tea and knowing I’m guaranteed priority within two weeks takes some sting out of it. Will someone confirm the exact date before I leave or phone me today?',
              patientHiddenContextForCoop:
                'Sound noticeably calmer; appreciate transparent follow-through.',
              expectedTaskGoal:
                'Confirm the coordinator will meet him before discharge (or call by 3 p.m. today), offer a work-letter/parking pass reimbursement, and verify he has direct contact details.',
              requiredTaskKeywords: ['coordinator', 'today', 'contact', 'questions'],
              gradeBPlusClinicianModel:
                'I’ve already asked our surgical coordinator to come speak with you while you have breakfast—and if a date takes an extra hour to finalise, she will phone you directly before three o’clock today. Just to summarise, we’ll also validate your car parking pass and provide an official clinic letter for your work records. Is there anything else I can help arrange for you right now?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second SPIKES Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l7-r1',
          question:
            'Why is a gentle warning shot ("I’m really sorry to bring you disappointing news...") vital before delivering bad news?',
          options: [
            'It gives the patient a brief psychological brace so the news lands with compassion instead of blunt shock',
            'It hides the real diagnosis permanently',
            'It lets the clinician skip answering questions',
            'It increases medical jargon',
          ],
          correctAnswer:
            'It gives the patient a brief psychological brace so the news lands with compassion instead of blunt shock',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'A warm warning shot demonstrates high C2 pacing and A2 emotional sensitivity.',
        },
        {
          id: 'o6-l7-r2',
          question:
            'When a patient reacts angrily to a postponed operation, what is the single worst response?',
          options: [
            'Getting defensive ("Calm down, emergencies happen, nothing we can do")',
            'Apologizing sincerely and validating their disrupted work plans',
            'Offering immediate food/drink now that fasting has ended',
            'Confirming priority rebooking within 14 days',
          ],
          correctAnswer:
            'Getting defensive ("Calm down, emergencies happen, nothing we can do")',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Defensiveness and "calm down" escalate anger immediately; sincere apology and validation de-escalate.',
        },
        {
          id: 'o6-l7-r3',
          question:
            'In SPIKES, what does the final "S" represent?',
          options: [
            'Strategy and Summary — agreeing clear immediate next steps and support together',
            'Silence only',
            'Strict orders',
            'Speeding up the exit',
          ],
          correctAnswer:
            'Strategy and Summary — agreeing clear immediate next steps and support together',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Ending difficult news with a concrete co-planned Strategy ensures the patient never leaves feeling abandoned.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L8 — De-Escalating Frustrated Relatives, Delays & Error Inquiries
   * ======================================================================== */
  'o6-l8': {
    wardBriefing: {
      clinicalContextLabel: 'De-Escalating Angry Relatives, Delays & Duty of Candour (A2–A4)',
      examPaperLabel: 'OET Speaking · Conflict Repair & Professional Transparency',
      timeBudgetLabel: '38 min (3m Prep + 5m De-Escalation OSCE)',
      targetCriteria: ['Appropriateness (0–6)', 'A2–A4 Conflict Repair', 'Zero Defensiveness'],
      cPlusPlateauTrap:
        'Telling an angry family member to "calm down," blaming overworked nurses or lab staff, or hiding behind hospital excuses—immediately escalating conflict and capping Appropriateness and Relationship Building.',
      gradeBPlusClinicalShift:
        'Execute the L.A.S.T. De-Escalation Arc: Listen without interrupting -> Apologize sincerely without blaming colleagues -> Solve with immediate transparent clinical action -> Thank them for advocating for their loved one.',
      briefingAudioScript:
        'Welcome to Lesson 8. Frustrated relatives are among the highest-scoring opportunities on OET Speaking—because calm, transparent clinicians stand out immediately. Never tell an angry relative to calm down, and never blame another colleague. Acknowledge their worry, apologize sincerely for the delay, share clear immediate action, and check they feel heard.',
      strategyMicroCheck: {
        question:
          'An adult son confronts you angrily because his 79-year-old mother has waited four hours in the Emergency Department for blood results. Which opening de-escalates fastest?',
        trapOption:
          'Please calm down sir, the lab is understaffed today and other patients are much sicker than your mother.',
        shiftOption:
          'I hear your frustration completely, and I’m really sorry you and your mother have had such an exhausting four-hour wait. Thank you for speaking up for her—let’s step somewhere quieter so I can update you on her results right now and check she is comfortable.',
        explanation:
          'Validates anger without defensiveness, apologizes cleanly without blaming colleagues, offers privacy/comfort, and gives immediate action.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u5',
          coreLessonId: 'u5-l5',
          prerequisiteSkillLabel: 'Diplomatic De-Escalation',
        },
      ],
      urduBriefingGloss:
        'غصے میں آئے لواحقین کو "Calm down" کہنا یا دوسرے عملے پر الزام لگانا صورتحال کو مزید بگاڑتا ہے۔ پہلے ان کی فکر تسلیم کریں، خلوص سے معذرت کریں، اور فوراً عملی حل اور تازہ طبی صورتحال بتائیں۔',
    },
    pragmaticShift: {
      title: 'Defensive Blame-Shifting vs. Calm Transparent Duty of Candour',
      clinicalRationale:
        'Anger in hospital corridors is almost always fear in disguise. When clinicians acknowledge delays transparently and never throw team members under the bus, relatives switch from adversary to partner within 60 seconds.',
      opdTrapSpecimen: {
        label: 'Defensive Blame-Shifting (Appropriateness & A = 1/3)',
        quote:
          'Stop shouting please—the night nurse forgot to log the handover, so it’s not my fault your husband waited for painkillers.',
        whyItLosesMarks:
          'Scolds the spouse, blames a colleague unprofessionally, and neglects the husband’s immediate pain.',
      },
      patientCenteredModel: {
        label: 'Transparent L.A.S.T. Repair (Appropriateness 6/6, A = 3/3)',
        quote:
          'I’m truly sorry your husband was left waiting in pain this morning—that falls short of the care he deserves, and I completely understand why you’re upset. First, I have his prescribed pain relief ready right now, and next I’ll review our handover board so his doses stay right on schedule.',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Owns the shortfall professionally without blaming individuals, fixes the patient’s immediate pain first, and prevents recurrence.',
      },
      urduContrastiveNote:
        'ساتھی ڈاکٹر یا نرس پر الزام ڈالنے کے بجائے ٹیم کی مشترکہ ذمہ داری قبول کریں اور مریض کی فوری تکلیف دور کرنے کو اولین ترجیح دیں۔',
      keyTakeawayRule:
        'Never say "calm down" or blame another colleague. Validate fear -> Sincere apology -> Immediate patient comfort -> Clear prevention step.',
      verificationCheck: {
        question:
          'When a relative asks how a morning painkiller delay happened during shift handover, which professional attitude scores highest?',
        options: [
          'Acknowledge the gap honestly (Duty of Candour), prioritize relieving the patient’s pain immediately, and explain how the team will prevent it happening again',
          'Blame the outgoing night nurse by name',
          'Deny there was any delay at all',
        ],
        correctAnswer:
          'Acknowledge the gap honestly (Duty of Candour), prioritize relieving the patient’s pain immediately, and explain how the team will prevent it happening again',
        explanation:
          'UK GMC/NMC and AHPRA professional standards prize open Duty of Candour paired with immediate patient-safety action.',
      },
    },
    triageSprint: {
      title: 'De-Escalation & Duty of Candour Sprint',
      instruction:
        'Classify each clinician response as Professional De-Escalation or Escalation / Blame Trap.',
      categories: ['Professional De-Escalation (A2–A4)', 'Escalation / Blame Trap'],
      items: [
        {
          id: 'o6-l8-t1',
          clinicalSnippet:
            'I completely understand why watching your mother wait four hours feels deeply stressful—I’m really sorry for the delay and I’m checking her blood results with you right now.',
          contextTag: 'ED Wait Repair',
          correctCategory: 'Professional De-Escalation (A2–A4)',
          criterionCode: 'A2 / Appropriateness',
          explanation:
            'Validates emotion, apologizes transparently, and delivers immediate update.',
        },
        {
          id: 'o6-l8-t2',
          clinicalSnippet:
            'Calm down now, we have real emergencies here and the lab technicians are always slow.',
          contextTag: 'Dismissive Blame',
          correctCategory: 'Escalation / Blame Trap',
          criterionCode: 'EG-OET-06',
          explanation:
            'Dismisses the family, commands "calm down", and blames lab colleagues.',
        },
        {
          id: 'o6-l8-t3',
          clinicalSnippet:
            'You’re right to expect timely pain relief—let’s give his prescribed dose right away, and I will flag his medication chart at safety huddle so this delay doesn’t repeat.',
          contextTag: 'Duty of Candour',
          correctCategory: 'Professional De-Escalation (A2–A4)',
          criterionCode: 'A3 / C2 / Candour',
          explanation:
            'Prioritizes patient comfort first and commits to a team-level system fix.',
        },
        {
          id: 'o6-l8-t4',
          clinicalSnippet:
            'You shouldn’t be upset—a forty-minute delay in analgesia is completely harmless.',
          contextTag: 'Invalidating Jargon',
          correctCategory: 'Escalation / Blame Trap',
          criterionCode: 'EG-OET-01 / EG-OET-06',
          explanation:
            'Minimizes the patient’s suffering and uses unexplained jargon ("analgesia").',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'De-Escalation Studio — Angry Son in ED vs. Delayed Morning Ward Pain Relief',
      instructions:
        'De-escalate calmly without saying "calm down" or blaming colleagues: validate fear, apologize transparently, prioritize immediate patient comfort, and confirm concrete next steps.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: '4-Hour ED Blood-Result Wait — De-Escalating Frustrated Adult Son',
          clinicalSetting: 'Emergency Department Cubicle',
          patientPersonaName: 'Mr. Imran Siddiqi, 48 (Son of 79-year-old Mrs. Siddiqi)',
          patientGender: 'male',
          relationshipType: 'anxious_carer_or_relative',
          candidateBackgroundText:
            'You are an Emergency Department doctor speaking with Mr. Imran Siddiqi, whose 79-year-old mother attended four hours ago after a dizzy spell. The laboratory had to re-run a clotted blood tube, delaying results without anyone updating the family. Her repeat bloods and ECG are now back and reassuringly show mild dehydration only—no heart attack or stroke.',
          candidateTaskBullets: [
            'Listen calmly, apologize sincerely for the four-hour wait and lack of updates without blaming lab staff (A2 / A3 / Appropriateness).',
            'Share the reassuring repeat blood and heart-tracing results clearly in plain English without unexplained jargon (E2 / E3).',
            'Explain transparently why the sample needed a re-check and confirm immediate fluids and comfort for his mother (C2 / E2).',
            'Check Imran’s remaining concerns and agree clear discharge/observation next steps (B2 / C3 / E4).',
          ],
          interlocutorSecretBrief:
            'You are Imran Siddiqi, 48. You are terrified your elderly mother had a silent heart attack while nobody checked on her for four hours. Your anger is pure fear for your mum. If the doctor gets defensive or blames lab workers, push back harder; once they apologize genuinely and clearly share that her heart tracing and bloods are reassuring with no heart attack, melt with relief.',
          forbiddenUnexplainedJargon: [
            'haemolysed specimen',
            'troponin negative',
            'orthostatic hypotension',
            'electrocardiogram sinus rhythm',
            'syncope',
          ],
          initialPatientState: { trust: 0.38, frustration: 0.48 },
          gatedIceSecrets: [
            {
              id: 'o6-l8-m-ice-1',
              cueLabel: 'Neglect Worry: Nobody offered elderly mother water or checked on her for 4 hours',
              trustThreshold: 0.55,
              topicProbeKeywords: ['wait', 'four hours', 'water', 'comfort', 'checked', 'sorry'],
              guardedHesitationReply:
                'I can see the department is busy, Doctor, but four hours with zero explanation is just unacceptable.',
              unlockedDisclosureText:
                'She is seventy-nine years old, her lips are parched, and nobody even popped behind the curtain for four hours to tell us why her blood test had to be repeated.',
              targetIndicatorCode: 'A2',
            },
            {
              id: 'o6-l8-m-ice-2',
              cueLabel: 'Hidden Fear: Terrified his mother suffered a silent heart attack while waiting',
              trustThreshold: 0.68,
              topicProbeKeywords: ['heart attack', 'heart', 'blood', 'ecg', 'terrified', 'worried', 'results'],
              guardedHesitationReply:
                'I just need straight answers right now about whether she is actually safe.',
              unlockedDisclosureText:
                'Honestly, Doctor, my anger is pure terror — I kept watching her look pale on that trolley convinced she had a silent heart attack while we were stuck waiting for blood results.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l8-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Non-Defensive Validation & Sincere Apology (A1 / A2 / A3)',
              targetIndicatorCodes: ['A1', 'A2', 'A3'],
              patientCueText:
                'Doctor, it’s unacceptable! My 79-year-old mother has been sitting in this noisy cubicle for four hours with zero updates—nobody even told us if she’s had a heart attack!',
              patientHiddenContextForCoop:
                'Sound tense and protective of your mother; listen for calm empathy and immediate reassurance.',
              expectedTaskGoal:
                'Validate his stress and love for his mother, apologize sincerely for the lack of updates without blaming colleagues, and give immediate reassuring clarity that her heart tracing and blood tests show no heart attack.',
              requiredTaskKeywords: ['sorry', 'frustration', 'no heart attack', 'reassuring'],
              gradeBPlusClinicianModel:
                'I hear your frustration completely, Mr. Siddiqi, and I’m truly sorry you and your mother were left waiting four hours without clear updates—that must have felt terrifying. Let me reassure you straight away: her heart tracing and repeat blood tests are now back and reassuringly show no sign of a heart attack. First, I’d like to explain what caused the wait and how we’re looking after her now—is that okay?',
            },
            {
              id: 'o6-l8-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Transparent Explanation & Plain-English Findings (B2 / E2 / E3)',
              targetIndicatorCodes: ['B2', 'E2', 'E3'],
              patientCueText:
                'Oh, thank goodness it’s not her heart… why on earth did it take four hours, and why did she feel so dizzy at home?',
              patientHiddenContextForCoop:
                'Visibly exhale with relief; still expect an honest explanation of both the delay and her dizziness.',
              expectedTaskGoal:
                'Explain transparently that the first blood tube clotted and needed re-testing (owning the communication gap), explain her dizziness in plain English as mild dehydration/standing blood-pressure dip, and check clarity.',
              requiredTaskKeywords: ['re-tested', 'dehydration', 'fluids', 'make sense'],
              gradeBPlusClinicianModel:
                'Thank you for asking so directly. Her first blood sample clotted in the tube and had to be re-tested, and we should have updated you as soon as that happened—I’m sorry we didn’t. Encouragingly, her repeat results point to mild dehydration causing a brief drop in blood pressure when she stood up. We’re giving her gentle fluids and a warm cup of tea now so she perks back up. Does that make sense so far?',
            },
            {
              id: 'o6-l8-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Confirming Safe Plan & Checking Remaining Concerns (C3 / E4 / E5)',
              targetIndicatorCodes: ['C3', 'E4', 'E5'],
              patientCueText:
                'I really appreciate you being straight with me. When will she be safe to head home, and what should we watch for?',
              patientHiddenContextForCoop:
                'Now fully cooperative; appreciate clear discharge steps and red flags.',
              expectedTaskGoal:
                'Confirm standing blood-pressure recheck in one hour before safe discharge, outline clear home hydration & red-flag return signs (fainting, chest pain, confusion), and thank him for advocating for her.',
              requiredTaskKeywords: ['one hour', 'chest pain', 'fainting', 'questions'],
              gradeBPlusClinicianModel:
                'Thank you for advocating so thoughtfully for your mother. Just to summarise our plan: once she finishes her fluids and her standing blood pressure stays steady in about one hour, she’ll be safe to head home with a summary for her family doctor. At home, please return urgently if she develops chest pain, new confusion, or fainting. Are there any other questions I can answer for either of you?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Delayed Morning Pain Relief — Duty of Candour & Ward Handover Repair',
          clinicalSetting: 'Post-Operative Orthopaedic Ward',
          patientPersonaName: 'Mrs. Brenda Walsh, 64 (Wife of post-op knee patient)',
          patientGender: 'female',
          relationshipType: 'anxious_carer_or_relative',
          candidateBackgroundText:
            'You are a surgical ward nurse approached by Mrs. Brenda Walsh, who is upset because her husband (Day 1 post-knee replacement) waited 45 minutes past his 08:00 scheduled morning painkiller during shift handover and felt too sore to eat breakfast. You have checked his drug chart and now have his prescribed pain relief ready to administer immediately.',
          candidateTaskBullets: [
            'Acknowledge Brenda’s distress warmly and apologize sincerely for the 45-minute delay without blaming the night shift (A2 / A3 / Candour).',
            'Prioritize immediate action—giving her husband’s prescribed pain relief right away and checking his comfort score in 30 minutes (C2 / E2).',
            'Explain transparently how you will prevent future delays (highlighting his timed schedule on the bedside handover board and reminding him to press the bell early) (A4 / E3).',
            'Check Brenda’s comfort with the plan and invite feedback (B2 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Brenda Walsh, 64. Watching your husband grimace in pain for 45 minutes broke your heart, and you fear he is being neglected on a busy ward. If the nurse makes excuses or blames the previous shift, stay upset; if they apologize sincerely, bring the painkillers straight away, and set up a visible timed pain schedule, calm down warmly.',
          forbiddenUnexplainedJargon: [
            'post-operative analgesia',
            'prn opioid titration',
            'multimodal pharmacotherapy',
            'breakthrough nociception',
            'q.d.s.',
          ],
          initialPatientState: { trust: 0.38, frustration: 0.48 },
          gatedIceSecrets: [
            {
              id: 'o6-l8-n-ice-1',
              cueLabel: 'Emotional Distress: Heartbroken watching husband grimace in pain for 45 minutes',
              trustThreshold: 0.55,
              topicProbeKeywords: ['pain', 'minutes', 'sorry', 'husband', 'relief', 'waiting'],
              guardedHesitationReply:
                'Please just get him his tablets first, Nurse — he hates making a fuss.',
              unlockedDisclosureText:
                'He is such a proud man and never complains, so watching him grip the bedrails grimacing for forty-five minutes after pressing the bell completely broke my heart.',
              targetIndicatorCode: 'A2',
            },
            {
              id: 'o6-l8-n-ice-2',
              cueLabel: 'Trust Fear: Fears he will be neglected overnight once visiting hours end',
              trustThreshold: 0.68,
              topicProbeKeywords: ['night', 'overnight', 'neglected', 'bell', 'schedule', 'handover', 'leave'],
              guardedHesitationReply:
                'I just hope the next shift keeps a closer eye on his chart, Nurse.',
              unlockedDisclosureText:
                'Once visiting hours end at eight tonight I have to go home, and I am terrified he will lie here forgotten in agony overnight unless his pain times are clearly tracked.',
              targetIndicatorCode: 'B2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l8-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Sincere Duty-of-Candour Apology & Immediate Comfort (A2 / A3 / C2)',
              targetIndicatorCodes: ['A2', 'A3', 'C2'],
              patientCueText:
                'Nurse, my husband pressed his buzzer forty-five minutes ago in terrible pain after his knee operation and nobody came—he couldn’t even touch his breakfast!',
              patientHiddenContextForCoop:
                'Sound visibly distressed and protective; look for immediate action and zero blame-shifting.',
              expectedTaskGoal:
                'Apologize sincerely without blaming colleagues, validate how distressing seeing him in pain was, and state immediately that you have his prescribed pain medicine right here to give him now.',
              requiredTaskKeywords: ['sorry', 'pain', 'right now', 'comfort'],
              gradeBPlusClinicianModel:
                'I’m truly sorry you and your husband were left waiting forty-five minutes in pain, Mrs. Walsh—watching someone you love struggle like that is deeply upsetting, and that falls short of the care he deserves. First, I have his prescribed pain medicine ready right now so let’s help get him comfortable immediately, and once he settles we’ll bring him a fresh warm breakfast. How does that sound as our first step?',
            },
            {
              id: 'o6-l8-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Transparent Prevention Plan Without Blaming Colleagues (A4 / B2 / E2)',
              targetIndicatorCodes: ['A4', 'B2', 'E2'],
              patientCueText:
                'Thank you for sorting his tablets straight away—I just worry this is going to happen again at shift change tonight before his physiotherapy.',
              patientHiddenContextForCoop:
                'Still worried about tonight’s shift change and physio pain; listen for a concrete safeguard.',
              expectedTaskGoal:
                'Validate her concern about shift change and physiotherapy, explain concrete safeguards (re-checking his pain score in 30 minutes, setting timed reminders on his care board, and scheduling extra relief 30 minutes before physiotherapy), and check clarity.',
              requiredTaskKeywords: ['30 minutes', 'physiotherapy', 'schedule', 'make sense'],
              gradeBPlusClinicianModel:
                'It’s completely understandable to worry about tonight’s handover and physiotherapy after this morning. To make sure his relief stays right on time, I’ll re-check his comfort score in 30 minutes, highlight his exact dose times clearly on our shift handover board, and give his extra prescribed dose 30 minutes before physiotherapy starts. Does that plan reassure you, and is there anything else that helps him stay comfortable?',
            },
            {
              id: 'o6-l8-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Confirming Open Channel & Warm Closure (C3 / E3 / E4)',
              targetIndicatorCodes: ['C3', 'E3', 'E4'],
              patientCueText:
                'Timing a dose half an hour before physiotherapy and highlighting his board really puts my mind at ease. Thank you for listening.',
              patientHiddenContextForCoop:
                'Sound warm, heard, and trusting again.',
              expectedTaskGoal:
                'Thank her warmly for speaking up, recap the immediate 30-minute comfort check and direct contact with the nurse in charge if any worry recurs, and close kindly.',
              requiredTaskKeywords: ['thank you', '30 minutes', 'call bell', 'questions'],
              gradeBPlusClinicianModel:
                'Thank you for speaking up for him, Mrs. Walsh—family feedback helps us keep care safe and timely. Just to recap: I’ll check back on his comfort in 30 minutes, bring fresh breakfast once the medicine kicks in, and please never hesitate to press the call bell or speak directly with me if pain begins building. Are there any other questions right now?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second De-Escalation Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l8-r1',
          question:
            'Why must you NEVER blame an outgoing nurse or lab technician when apologizing to an upset relative?',
          options: [
            'Blaming colleagues erodes patient trust in the entire healthcare team and violates professional Duty of Candour',
            'Because relatives love hearing staff gossip',
            'Only because it takes extra words',
            'Because delays never happen in hospitals',
          ],
          correctAnswer:
            'Blaming colleagues erodes patient trust in the entire healthcare team and violates professional Duty of Candour',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Own team shortfalls transparently, relieve immediate suffering first, and commit to a clear team safeguard.',
        },
        {
          id: 'o6-l8-r2',
          question:
            'What hidden emotion most often drives an angry relative’s raised voice in an Emergency Department?',
          options: [
            'Fear and helplessness over their loved one’s safety',
            'A desire to test the doctor’s vocabulary',
            'Boredom only',
            'Disagreement with parking charges',
          ],
          correctAnswer: 'Fear and helplessness over their loved one’s safety',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Naming and reassuring the hidden fear ("reassuringly, no sign of a heart attack") immediately melts hostility.',
        },
        {
          id: 'o6-l8-r3',
          question:
            'Which single phrase almost ALWAYS escalates anger when spoken to a frustrated relative?',
          options: [
            '"Please calm down right now."',
            '"I hear your frustration completely."',
            '"I’m truly sorry for this wait."',
            '"Let’s check her results straight away."',
          ],
          correctAnswer: '"Please calm down right now."',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Commanding someone to "calm down" feels patronizing and dismissive; empathetic reflection de-escalates.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L9 — Discharge Safety-Netting, Red Flags & Follow-Up Closure
   * ======================================================================== */
  'o6-l9': {
    wardBriefing: {
      clinicalContextLabel: 'Discharge Safety-Netting, Red Flags & Warm Closure (E4 / E5 / C3)',
      examPaperLabel: 'OET Speaking · High-Reliability Discharge Closure',
      timeBudgetLabel: '38 min (3m Prep + 5m Discharge Safety-Net OSCE)',
      targetCriteria: ['E4 Written Reinforcement', 'E5 Explicit Red Flags', 'C3 Crisp Closure'],
      cPlusPlateauTrap:
        'Ending a discharge consultation vaguely ("Come back if you feel worse, bye!")—leaving patients clueless about WHICH specific red flags demand an emergency ambulance versus a routine GP visit.',
      gradeBPlusClinicalShift:
        'Use the 3-Part Safety-Net Closure (E4/E5/C3): state concrete "If [specific symptom] -> [exact action: call 999/return to ED]" triggers, reinforce with a written discharge card, verify recall via brief Teach-Back, and close warmly.',
      briefingAudioScript:
        'Welcome to Lesson 9. Never close an OET consultation with "Come back if you feel worse." High-scoring safety-netting names three to four unmistakable warning signs in plain English, tells the patient the exact action to take if they appear, backs it up with a written leaflet, and checks their understanding calmly.',
      strategyMicroCheck: {
        question:
          'You are discharging a 24-year-old rugby player after a mild concussion (normal exam and CT). Which safety-netting closing scores E5 & C3 3/3?',
        trapOption:
          'You’re fine to go home—just come back if you feel unwell or get intracranial haemorrhage symptoms.',
        shiftOption:
          'Over the next 48 hours, it would be safest for a friend to stay with you. Please return straight to the Emergency Department if you develop a worsening severe headache, repeated vomiting, confusion, or weakness in an arm or leg. I’ve written these signs on your discharge card—could you walk me through two signs that would bring you straight back?',
        explanation:
          'Specific plain-English red flags, exact destination (ED), responsible adult supervision, written backup (E4), and active Teach-Back (E3).',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u15',
          coreLessonId: 'u15-l2',
          prerequisiteSkillLabel: 'Clear "If..." Safety-Net Triggers',
        },
      ],
      urduBriefingGloss:
        'ڈسچارج کرتے وقت مبہم جملہ ("طبیعت خراب ہو تو آ جانا") کافی نہیں ہوتا۔ واضح "اگر... تو فوراً ایمرجنسی آئیں" کی 3 تا 4 خطرے کی علامات سادہ انگریزی میں بتائیں، تحریری کارڈ دیں، اور مریض سے تصدیق کروائیں۔',
    },
    pragmaticShift: {
      title: 'Vague "Come Back If Worse" vs. Specific "If-Then" Safety-Netting',
      clinicalRationale:
        'Clear safety-netting saves lives in post-concussion bleeding and post-operative sepsis—and directly secures top marks across C3, E4, and E5.',
      opdTrapSpecimen: {
        label: 'Vague Jargon Closure (E5 = 1/3)',
        quote:
          'Watch out for surgical site dehiscence, erythema, or sepsis and come back if things look worse. Take care.',
        whyItLosesMarks:
          'Uses three unexplained clinical terms ("dehiscence", "erythema", "sepsis") without clear visual triggers or written follow-up.',
      },
      patientCenteredModel: {
        label: 'Explicit Plain-English Safety-Net (C3, E4 & E5 = 3/3)',
        quote:
          'Just to summarise your home wound checks: please contact urgent care straight away if redness spreads around the stitches, cloudy fluid leaks out, tummy pain worsens, or you develop a fever above 38 degrees. We’ve printed every warning sign on your discharge card—how does that sound?',
        speakerGender: 'female',
        whyItScoresGradeBPlus:
          'Crystal-clear visual warning signs, explicit temperature threshold, written card backup, and warm final check.',
      },
      urduContrastiveNote:
        'خطرے کی ہر علامت کو آنکھوں سے نظر آنے والی سادہ مثال میں بیان کریں (مثلاً زخم سے پیپ آنا، 38 ڈگری سے زیادہ بخار، بار بار قے آنا) تاکہ مریض بروقت فیصلہ کر سکے۔',
      keyTakeawayRule:
        'Safety-Net Formula: Concrete "If [plain symptom]" -> "Then [exact destination]" + Written Leaflet (E4) + Quick Teach-Back (E3).',
      verificationCheck: {
        question:
          'Which detail is essential when discharging a post-concussion patient home safely?',
        options: [
          'Having a trusted adult stay with them for 24–48 hours, pausing contact sports/driving/alcohol temporarily, and clear ED return red flags',
          'Telling them to play rugby tomorrow if headache eases',
          'Listing medical Latin names for brain bleeds',
        ],
        correctAnswer:
          'Having a trusted adult stay with them for 24–48 hours, pausing contact sports/driving/alcohol temporarily, and clear ED return red flags',
        explanation:
          'Covers immediate supervision, practical return-to-activity safety, and exact red-flag triggers.',
      },
    },
    triageSprint: {
      title: 'Discharge Safety-Netting Precision Sprint',
      instruction:
        'Classify each discharge statement as High-Reliability Safety-Net (E4/E5) or Vague / Jargon Closure.',
      categories: ['High-Reliability Safety-Net (E4/E5)', 'Vague / Jargon Closure'],
      items: [
        {
          id: 'o6-l9-t1',
          clinicalSnippet:
            'Please come straight back to the Emergency Department if you vomit more than once, feel increasingly drowsy, or develop a severe worsening headache.',
          contextTag: 'Concussion Red Flags',
          correctCategory: 'High-Reliability Safety-Net (E4/E5)',
          criterionCode: 'E5',
          explanation:
            'Concrete symptoms paired with exact emergency destination.',
        },
        {
          id: 'o6-l9-t2',
          clinicalSnippet:
            'Just see how you go over the weekend and let someone know if you feel unwell.',
          contextTag: 'Vague Exit',
          correctCategory: 'Vague / Jargon Closure',
          criterionCode: 'Weak E5',
          explanation:
            'Zero specific triggers and zero guidance on GP vs. ED urgency.',
        },
        {
          id: 'o6-l9-t3',
          clinicalSnippet:
            'Keep the keyhole dressings clean and dry for 48 hours; I’ve noted all sepsis warning signs—fever over 38 degrees, spreading redness, or cloudy fluid—on your home card.',
          contextTag: 'Post-Op Wound',
          correctCategory: 'High-Reliability Safety-Net (E4/E5)',
          criterionCode: 'E4 / E5',
          explanation:
            'Combines clear practical wound timing, concrete infection cues, and written reinforcement.',
        },
        {
          id: 'o6-l9-t4',
          clinicalSnippet:
            'Monitor for post-concussive intracranial haematoma or neurological deterioration and return prn.',
          contextTag: 'Jargon Closure',
          correctCategory: 'Vague / Jargon Closure',
          criterionCode: 'EG-OET-01',
          explanation:
            'Unexplained jargon and Latin "prn" fail lay discharge communication.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Safety-Netting Studio — Minor Head Injury ED Discharge vs. Post-Appendicectomy Closure',
      instructions:
        'Deliver specific plain-English red flags, negotiate temporary activity limits collaboratively, reinforce with a written card (E4), and close with active Teach-Back (E3/C3).',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Minor Head Injury / Concussion — ED Discharge Red-Flag Safety-Netting',
          clinicalSetting: 'Emergency Department Observation Area',
          patientPersonaName: 'Mr. Jack Morrison, 24',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are an Emergency Department doctor discharging Mr. Jack Morrison, a 24-year-old amateur rugby player who bumped his head during a match three hours ago. He had brief dizziness without losing consciousness; neurological examination and four-hour observation are completely normal. He is eager to drive himself home and play in next Saturday’s final.',
          candidateTaskBullets: [
            'Share his reassuring examination results warmly and explain mild concussion recovery in plain English (A1 / E2).',
            'Negotiate safe 24–48 hour home precautions (having his flatmate/family stay with him, avoiding driving today, alcohol, and early contact rugby) using collaborative graded modals (A4 / E2 / E3).',
            'Give unmistakable plain-English ED red-flag signs (worsening severe headache, repeated vomiting, confusion/drowsiness, blurred vision, or limb weakness) plus a written Head Injury Card (E4 / E5).',
            'Verify recall with brief active Teach-Back and confirm return-to-play GP sign-off (E3 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Jack Morrison, 24. You feel pretty fine now apart from a mild headache and are desperate to play in Saturday’s rugby championship in six days. Push back lightly about missing Saturday’s match; accept a safe gradual return-to-play plan once the doctor explains calmly why a second knock before brain recovery is dangerous and respects your passion for rugby.',
          forbiddenUnexplainedJargon: [
            'intracranial haematoma',
            'post-concussive syndrome',
            'second-impact encephalopathy',
            'diplopia',
            'neurological deterioration',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l9-m-ice-1',
              cueLabel: 'Home Supervision Gap: Flatmate works late shifts — initially planned to drive home alone',
              trustThreshold: 0.55,
              topicProbeKeywords: ['home', 'drive', 'driving', 'flatmate', 'alone', 'tonight', 'stay'],
              guardedHesitationReply:
                'I feel pretty clear-headed now, Doctor — my flat is only ten minutes up the road.',
              unlockedDisclosureText:
                'To be honest, my car is parked outside and my flatmate does not get back until nine tonight, so I was just planning to drive myself back and sleep it off.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l9-m-ice-2',
              cueLabel: 'Hidden Priority: Desperate to play Saturday’s rugby championship final in 6 days',
              trustThreshold: 0.67,
              topicProbeKeywords: ['rugby', 'match', 'saturday', 'play', 'sport', 'captain', 'final'],
              guardedHesitationReply:
                'I will take it easy for a couple of days, Doctor, then see how my head feels by the weekend.',
              unlockedDisclosureText:
                'Look, I am captain and our championship final is this Saturday — I have trained all season for it, so sitting on the sidelines feels awful unless it is genuinely dangerous to take another knock.',
              targetIndicatorCode: 'A4',
            },
          ],
          exchanges: [
            {
              id: 'o6-l9-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Reassuring Findings & Plain Concussion Precautions (A1 / E2 / E3)',
              targetIndicatorCodes: ['A1', 'E2', 'E3'],
              patientCueText:
                'Hey Doctor, my headache is barely a two out of ten now—can I grab my car keys and head home so I’m rested up for Saturday’s rugby final?',
              patientHiddenContextForCoop:
                'Sound upbeat and impatient to drive home and play Saturday’s match.',
              expectedTaskGoal:
                'Share the good news of his normal exam warmly, explain gently why a friend/family member should drive him and stay with him for 24–48 hours, and pause to address rugby return safely.',
              requiredTaskKeywords: ['reassuring', 'stay with you', 'drive', 'how does that sound'],
              gradeBPlusClinicianModel:
                'Good news first, Mr. Morrison—your neurological check and observations look completely reassuring, so you’re safe to recover at home. Because even a mild concussion leaves the brain temporarily sensitive, it would be safest not to drive yourself today and to have a trusted friend or family member stay with you for the next 24 to 48 hours while avoiding alcohol. How does arranging a lift home sound?',
            },
            {
              id: 'o6-l9-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Negotiating Gradual Return to Rugby Collaboratively (A2 / A4 / E2)',
              targetIndicatorCodes: ['A2', 'A4', 'E2'],
              patientCueText:
                'Fair enough, my brother can pick me up—wait though, you’re not saying I have to miss Saturday’s championship final in six days, are you?',
              patientHiddenContextForCoop:
                'Sound disappointed about Saturday’s final; respond positively to empathy + plain-English explanation of second-knock risk.',
              expectedTaskGoal:
                'Validate how gutted he feels about missing the final, explain plainly why a second head knock before full healing carries serious risk, and outline a structured gradual return-to-play clearance with his GP.',
              requiredTaskKeywords: ['understandable', 'second knock', 'gradual', 'family doctor'],
              gradeBPlusClinicianModel:
                'I can hear how gutted you’d feel sitting out a championship final after training all season—it’s completely understandable to want to play. The reason we strongly recommend pausing contact rugby for at least two weeks is that taking a second knock before the brain finishes healing can cause much more serious swelling. One safe step is following our gradual return-to-sport guide and getting a quick clearance from your family doctor first. How do you feel about protecting your season long-term like that?',
            },
            {
              id: 'o6-l9-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Explicit Red Flags, Written Card & Teach-Back Closure (E3 / E4 / E5 / C3)',
              targetIndicatorCodes: ['E3', 'E4', 'E5', 'C3'],
              patientCueText:
                'Yeah, I definitely don’t want to risk a worse brain knock—my brother will keep me honest. What warning signs mean I need to come straight back here?',
              patientHiddenContextForCoop:
                'Fully on board now; ready to confirm red flags via Teach-Back.',
              expectedTaskGoal:
                'List crisp plain-English ED red flags (worsening severe headache, vomiting more than once, unusual drowsiness/confusion, blurred vision, or limb weakness), hand over written Head Injury Card, and invite brief Teach-Back.',
              requiredTaskKeywords: ['vomiting', 'confusion', 'headache', 'walk me through'],
              gradeBPlusClinicianModel:
                'Just to summarise your safety plan: please return straight to the Emergency Department if you develop a worsening severe headache, repeated vomiting, confusion or unusual drowsiness, blurred vision, or weakness in an arm or leg. I’ve written all of these onto your Head Injury Card for your brother too. Just to check I’ve explained clearly, could you walk me through two warning signs that would bring you straight back?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Post-Appendicectomy Discharge — Wound Care & Sepsis Red-Flag Closure',
          clinicalSetting: 'Surgical Ward Discharge Desk',
          patientPersonaName: 'Ms. Chloe Bennett, 28',
          patientGender: 'female',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a surgical ward nurse discharging Ms. Chloe Bennett, aged 28, one day after uncomplicated keyhole appendix removal. Her three tiny abdominal wounds are closed with dissolving stitches under waterproof dressings. She feels keen to shower tonight, lift her heavy work backpack tomorrow, and is unsure what normal healing looks like versus infection.',
          candidateTaskBullets: [
            'Congratulate Chloe on her smooth recovery and check what questions she has before heading home (A1 / E1).',
            'Explain wound hygiene (short gentle shower ok after 48 hours, pat dry, avoid soaking baths/swimming until healed) and safe 2-week heavy-lifting pause in plain English (E2 / E3).',
            'Give unmistakable plain-English infection/sepsis red flags (fever > 38°C, spreading redness/heat, cloudy or smelly discharge, worsening tummy pain) plus written discharge leaflet (E4 / E5).',
            'Verify safety understanding using brief Teach-Back and close warmly (E3 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Chloe Bennett, 28. You feel relieved to leave hospital, plan to soak in a hot bubble bath tonight and go straight back to lifting heavy camera gear at work in three days. Adjust happily when the nurse explains gently why keeping wounds dry and pausing heavy lifting for two weeks prevents hernia and wound splitting.',
          forbiddenUnexplainedJargon: [
            'wound dehiscence',
            'purulent exudate',
            'pyrexia',
            'incisional erythema',
            'sepsis criteria',
          ],
          initialPatientState: { trust: 0.42, frustration: 0.38 },
          gatedIceSecrets: [
            {
              id: 'o6-l9-n-ice-1',
              cueLabel: 'Wound Risk Plan: Plans a long hot bubble bath tonight once home',
              trustThreshold: 0.54,
              topicProbeKeywords: ['bath', 'shower', 'wash', 'wound', 'dressing', 'soak', 'water'],
              guardedHesitationReply:
                'I cannot wait to get home and freshen up properly tonight, Nurse.',
              unlockedDisclosureText:
                'Honestly, the very first thing I was planning tonight was a long hot bubble bath to wash off the hospital smell — I did not realise soaking the stitches could open the wound.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l9-n-ice-2',
              cueLabel: 'Work Pressure: Freelance videographer booked to lift heavy camera gear in 3 days',
              trustThreshold: 0.67,
              topicProbeKeywords: ['work', 'lifting', 'heavy', 'camera', 'shoot', 'job', 'rest'],
              guardedHesitationReply:
                'I will try to take it fairly light for a couple of days, Nurse.',
              unlockedDisclosureText:
                'I have a paid wedding shoot booked in three days where I carry heavy camera rigs and tripods — I was worried about letting the client down if I do not show up.',
              targetIndicatorCode: 'A4',
            },
          ],
          exchanges: [
            {
              id: 'o6-l9-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Discharge Check & Plain Wound-Care Coaching (A1 / E1 / E2 / E3)',
              targetIndicatorCodes: ['A1', 'E1', 'E2', 'E3'],
              patientCueText:
                'Hi Nurse, I’m so glad to be going home! First thing tonight I’m dreaming of a long hot bubble bath—is that fine with these little waterproof stickers?',
              patientHiddenContextForCoop:
                'Sound cheerful and eager for a hot bath; wait for kind practical wound guidance.',
              expectedTaskGoal:
                'Match her warmth, explain clearly why soaking in a bath should wait until the cuts seal (whereas a brief gentle shower and patting dry after 48 hours is fine, with dissolving stitches fading naturally), and check understanding.',
              requiredTaskKeywords: ['shower', 'bath', 'dissolving', 'make sense'],
              gradeBPlusClinicianModel:
                'I’m so glad you’re feeling ready to head home, Ms. Bennett! A hot bubble bath sounds tempting, though soaking softens the healing edges and lets germs in, so it would be safest to stick to brief gentle showers after 48 hours, pat the area dry with a clean towel, and hold off on baths or swimming for about two weeks. Your stitches dissolve by themselves, so nothing needs removing. Does that make sense so far?',
            },
            {
              id: 'o6-l9-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Collaborative Activity Pacing & Pain Balance (A4 / B2 / E2)',
              targetIndicatorCodes: ['A4', 'B2', 'E2'],
              patientCueText:
                'Good thing I asked—quick showers only! What about work—I’m a photographer and usually carry a heavy kit bag; can I jump back in on Thursday?',
              patientHiddenContextForCoop:
                'Ask about heavy camera gear in three days; look for collaborative pacing advice rather than harsh orders.',
              expectedTaskGoal:
                'Validate her eagerness to return to photography, explain gently why avoiding heavy lifting for two weeks protects deeper tummy muscles from strain, and suggest light desk/editing work first.',
              requiredTaskKeywords: ['two weeks', 'heavy lifting', 'muscles', 'how would you feel'],
              gradeBPlusClinicianModel:
                'I can hear how keen you are to get back behind the camera! Even though the surface cuts look tiny, the deeper tummy muscles take about two weeks to knit securely, so avoiding heavy bags during that time prevents painful strain. Many patients find starting with light photo editing and gentle short walks in week one works well before easing back into kit bags. How would you feel about pacing your return like that?',
            },
            {
              id: 'o6-l9-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Infection Red Flags, Written Card & Teach-Back Closure (E3 / E4 / E5 / C3)',
              targetIndicatorCodes: ['E3', 'E4', 'E5', 'C3'],
              patientCueText:
                'Starting with editing at home for a week makes total sense. What warning signs around my stitches would mean I need urgent help?',
              patientHiddenContextForCoop:
                'Engaged and ready to repeat key infection warning signs.',
              expectedTaskGoal:
                'State concrete plain-English infection red flags (fever above 38°C/shivering, spreading redness or warmth around a cut, cloudy/smelly fluid, or sharply worsening tummy pain), give written discharge card + ward phone number, and invite Teach-Back.',
              requiredTaskKeywords: ['38', 'redness', 'cloudy', 'walk me through'],
              gradeBPlusClinicianModel:
                'Just to summarise your safety plan: please phone our ward or seek urgent care straight away if you notice a fever over 38 degrees or shivering, spreading redness or warmth around any cut, cloudy or smelly fluid leaking out, or worsening tummy pain. Everything plus our 24-hour ward number is printed on your discharge card. Just to make sure I’ve explained clearly, could you walk me through two signs that would make you call us?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second Safety-Netting Recall Sprint',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l9-r1',
          question:
            'Which Calgary-Cambridge indicators specifically assess written reinforcement and explicit return red flags?',
          options: [
            'E4 (written/supplementary information) and E5 (safety netting / clear follow-up)',
            'A1 and D1 only',
            'B3 only',
            'Grammar only',
          ],
          correctAnswer:
            'E4 (written/supplementary information) and E5 (safety netting / clear follow-up)',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Pairing concrete plain-English red flags (E5) with a printed discharge card (E4) completes Grade A closing.',
        },
        {
          id: 'o6-l9-r2',
          question:
            'Why is "Call urgent care if fever goes over 38 degrees or cloudy fluid leaks from the cut" far stronger than "Come back if you get sepsis"?',
          options: [
            'Patients recognize concrete observable cues immediately, whereas "sepsis" is unexplained medical jargon',
            'Because sepsis cannot happen after keyhole surgery',
            'Because numbers should never be omitted',
            'Only to extend the conversation',
          ],
          correctAnswer:
            'Patients recognize concrete observable cues immediately, whereas "sepsis" is unexplained medical jargon',
          errorGenomeId: 'eg_oet_01_jargon_leakage',
          explanation:
            'Actionable plain-English signs directly protect patient safety after discharge.',
        },
        {
          id: 'o6-l9-r3',
          question:
            'How should a clinician check that discharge red flags actually landed before saying goodbye?',
          options: [
            'Invite brief shame-free Teach-Back ("Could you walk me through two signs that would bring you straight back?")',
            'Ask "You got all that, bye!"',
            'Skip checking to save 15 seconds',
            'Hand over a leaflet silently without explaining it',
          ],
          correctAnswer:
            'Invite brief shame-free Teach-Back ("Could you walk me through two signs that would bring you straight back?")',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'Brief active Teach-Back verifies life-saving safety recall calmly in under 20 seconds.',
        },
      ],
    },
  },

  /* ==========================================================================
   * O6-L10 — Dual-Card Back-to-Back 5-Minute OSCE Simulation (360+ Benchmark)
   * ======================================================================== */
  'o6-l10': {
    wardBriefing: {
      clinicalContextLabel: 'Full 9-Criterion OSCE Capstone Simulation (AHPRA 360+ Benchmark)',
      examPaperLabel: 'OET Speaking · Full 4-Turn High-Stakes OSCE Benchmark (Medicine & Nursing)',
      timeBudgetLabel: '42 min (3m Card Annotation + 5m 4-Turn OSCE Capstone)',
      targetCriteria: ['All 9 Speaking Criteria (/39)', 'GMC 350+ & AHPRA 360+ Readiness', 'A1–E5 Full Mastery'],
      cPlusPlateauTrap:
        'Starting strongly in Turn 1 but slipping under pressure during Turn 3 resistance—falling back into bare imperatives ("You must stop ibuprofen!"), unexplained jargon ("nephrotoxicity", "aspiration pneumonia"), or skipping Teach-Back in the closing minute.',
      gradeBPlusClinicalShift:
        'Sustain all five Calgary-Cambridge pillars across all four high-stakes turns: Turn 1 Warm Agenda & Single-Stem Opening -> Turn 2 Cue-Specific ICE Empathy -> Turn 3 Plain-English Lay Explanation + Collaborative Negotiation -> Turn 4 Explicit Safety-Netting & Teach-Back Closure.',
      briefingAudioScript:
        'Welcome to your Module O6 OSCE Capstone Simulation—the final skill studio completing all forty-four OET lessons. Today you will handle four realistic high-stakes consultation turns testing every single linguistic and clinical criterion together: warm opening, cue-triggered empathy, jargon-free negotiation, and explicit safety-net closure targeting Australia AHPRA 360-plus readiness.',
      strategyMicroCheck: {
        question:
          'To clear Australia AHPRA’s 2026 Speaking benchmark (360+ Grade B+) consistently on exam day, what balance is required?',
        trapOption:
          'Speak as rapidly as possible using complex medical Latin terms while ignoring patient interruptions.',
        shiftOption:
          'Pair clear, unhurried spoken English (5+/6 across Linguistic criteria) with sustained patient-centered clinical communication (2–3/3 across A–E, zero unexplained jargon, and active chunk-and-check).',
        explanation:
          'AHPRA 360+ requires both clean linguistic clarity and authentic Calgary-Cambridge patient partnership across the full 5-minute arc.',
      },
      coreSpiralBridges: [
        {
          coreUnitId: 'u8',
          coreLessonId: 'u8-l1',
          prerequisiteSkillLabel: 'Natural Spoken Fluency',
        },
      ],
      urduBriefingGloss:
        'یہ ماڈیول O6 کا کیپ اسٹون OSCE امتحان ہے۔ چاروں مراحل میں مستقل مزاجی برقرار رکھیں: خوشگوار آغاز، جذباتی ہمدردی، سادہ انگریزی میں باہمی مشورہ، اور خطرے کی علامات کے ساتھ Teach-Back اختتام تاکہ 360+ (AHPRA/GMC) معیار حاصل ہو۔',
    },
    pragmaticShift: {
      title: 'Mid-Consultation Regression Under Stress vs. Sustained 5-Minute A1–E5 Mastery',
      clinicalRationale:
        'Many candidates earn 340 (C+) because they open politely in Minute 1, then revert to authoritarian lecturing when the patient pushes back in Minute 3.',
      opdTrapSpecimen: {
        label: 'Minute-3 Regression (Drops from Grade B to 340 C+)',
        quote:
          'Look, I’ve already explained—ibuprofen causes acute nephrotoxicity and hyperkalaemia in CKD stage 3b, so you must stop taking it immediately!',
        whyItLosesMarks:
          'Abandons empathy under patient pushback, leaks three unexplained medical terms, and issues an authoritarian command.',
      },
      patientCenteredModel: {
        label: 'Sustained 360+ Grade B/A Consultation Arc',
        quote:
          'I can hear how unbearable this toe pain is—you just want fast relief so you can walk again. Because ibuprofen puts real strain on your kidneys, it would be much safer to switch to a short kidney-friendly tablet that calms the flare quickly instead. How would you feel about trying that safer relief today?',
        speakerGender: 'male',
        whyItScoresGradeBPlus:
          'Stays calm and empathetic under pressure, translates kidney risk plainly, and negotiates a safer alternative respectfully.',
      },
      urduContrastiveNote:
        'جب مریض تیسرے یا چوتھے منٹ میں مزاحمت کرے تو گھبراہٹ میں سخت لہجہ یا مشکل طبی الفاظ مت اپنائیں؛ پرسکون ہمدردی اور سادہ متبادل حل پیش کریں۔',
      keyTakeawayRule:
        'Capstone 4-Turn Spine: Warm Agenda (A1/C1) -> ICE Empathy (A2/B2) -> Plain Lay Negotiation (A4/E2) -> Red Flags + Teach-Back (E3/E5/C3).',
      verificationCheck: {
        question:
          'When scoring in Quiet-Lab typed mode versus live microphone capture, why does live voice capture matter for AHPRA 360+ preparation?',
        options: [
          'Live voice capture verifies real-time Intelligibility (pronunciation, stress, rhythm) above the 4/6 typed ceiling',
          'Typed mode bans Clinical Communication criteria',
          'Voice recording skips the need for empathy',
        ],
        correctAnswer:
          'Live voice capture verifies real-time Intelligibility (pronunciation, stress, rhythm) above the 4/6 typed ceiling',
        explanation:
          'Quiet-Lab typed mode is ideal for silent rehearsal, while live voice capture tests true spoken Intelligibility and Fluency for exam day.',
      },
    },
    triageSprint: {
      title: 'Capstone 9-Criterion OSCE Audit Sprint',
      instruction:
        'Match each OSCE consultation move to the OET criterion pillar it strengthens.',
      categories: ['Relationship & Perspective (A / B)', 'Structure & Gathering (C / D)', 'Lay Giving & Safety-Net (E)'],
      items: [
        {
          id: 'o6-l10-t1',
          clinicalSnippet:
            'Thank you for being so honest about how exhausted you feel caring for your husband alone day and night—anyone in your shoes would feel worn out.',
          contextTag: 'Carer Burnout Empathy',
          correctCategory: 'Relationship & Perspective (A / B)',
          criterionCode: 'A2 / B2',
          explanation:
            'Deep cue-specific empathy validating hidden caregiver guilt and exhaustion.',
        },
        {
          id: 'o6-l10-t2',
          clinicalSnippet:
            'First let’s relieve your sore toe safely today, and next we can look at keeping your kidneys protected long-term—could you tell me what painkillers you’ve tried so far?',
          contextTag: 'Agenda + Open Cone',
          correctCategory: 'Structure & Gathering (C / D)',
          criterionCode: 'C1 / D1 / D3',
          explanation:
            'Pairs crisp 2-part signposting with a single neutral open question.',
        },
        {
          id: 'o6-l10-t3',
          clinicalSnippet:
            'Swallowing thin liquids can slip the wrong way into the lungs and trigger a chest infection, so thickened drinks keep every sip safe. Does that make sense so far?',
          contextTag: 'Swallow Lay Gloss',
          correctCategory: 'Lay Giving & Safety-Net (E)',
          criterionCode: 'E2 / E3',
          explanation:
            'Translates aspiration pneumonia cleanly and checks understanding.',
        },
        {
          id: 'o6-l10-t4',
          clinicalSnippet:
            'Just to make sure I’ve explained clearly, could you walk me through what signs would make you phone our team straight away this week?',
          contextTag: 'Teach-Back Safety',
          correctCategory: 'Lay Giving & Safety-Net (E)',
          criterionCode: 'E3 / E5',
          explanation:
            'Closes the consultation with verifiable safety-netting Teach-Back.',
        },
      ],
    },
    clinicalStudio: {
      kind: 'speaking_roleplay',
      title: 'Full 4-Turn Capstone OSCE — Acute Gout + Renal Precaution vs. Post-Stroke Carer Burnout',
      instructions:
        'Complete all 4 high-stakes consultation turns (live voice recommended for full AHPRA 360+ Intelligibility calibration, or 2-Up Colleague OSCE Co-Op) covering opening, resistance pivot, plain explanation, and safety-net Teach-Back.',
      prepTimeSeconds: 180,
      rolePlayTimeSeconds: 300,
      passScaledScore: 350,
      tracks: {
        medicine: {
          profession: 'medicine',
          cardTitle: 'Acute Gout Flare + Kidney-Safe Pain Negotiation — Full 4-Turn OSCE',
          clinicalSetting: 'General Practice Acute Clinic',
          patientPersonaName: 'Mr. Tariq Abbasi, 63',
          patientGender: 'male',
          relationshipType: 'known_follow_up',
          candidateBackgroundText:
            'You are a GP seeing Mr. Tariq Abbasi, aged 63, who has moderate chronic kidney impairment (CKD stage 3b) and has hobbled in with an agonizing red, swollen right big toe from an acute gout flare. He bought high-dose ibuprofen from a pharmacy yesterday because it always worked fast before and is reluctant to give it up.',
          candidateTaskBullets: [
            'Greet Tariq warmly, validate his severe toe pain, set a clear agenda, and ask one neutral open question about what he has tried so far (A1 / C1 / D1 / D3).',
            'Respond non-judgementally to his ibuprofen use, explore his concern about getting fast relief for work, and explain plainly why anti-inflammatory painkillers strain his kidneys (A2 / A3 / B2 / E2).',
            'Negotiate a safer kidney-friendly short flare treatment (low-dose oral steroid or kidney-adjusted colchicine + ice/elevation) plus future prevention using graded modals (A4 / E2 / E3).',
            'Deliver clear red-flag safety-netting (fever, spreading redness, or stomach upset) with written notes and active Teach-Back closure (E3 / E4 / E5 / C3).',
          ],
          interlocutorSecretBrief:
            'You are Tariq Abbasi, 63. Your big toe hurts so badly even a bedsheet touching it is agony, and you run a busy family hardware store so you cannot afford a week off. You took ibuprofen because it cleared a flare five years ago. Push back when asked to stop ibuprofen—until the doctor validates your intense pain, explains kidney strain in plain English, and offers a fast kidney-safe alternative.',
          forbiddenUnexplainedJargon: [
            'acute nephrotoxicity',
            'hyperuricaemia',
            'podagra',
            'glomerular filtration rate',
            'nsaid-induced aki',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l10-m-ice-1',
              cueLabel: 'Adherence Secret: Took over-the-counter ibuprofen because it worked 5 years ago',
              trustThreshold: 0.55,
              topicProbeKeywords: ['ibuprofen', 'painkiller', 'tablets', 'anti-inflammatory', 'kidney', 'took'],
              guardedHesitationReply:
                'When a toe throbs like this you grab whatever is in the bathroom cabinet, Doctor.',
              unlockedDisclosureText:
                'I took ibuprofen three times yesterday because it cleared my last gout attack five years ago — nobody warned me back then that it could hurt my kidneys now.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l10-m-ice-2',
              cueLabel: 'Livelihood Pressure: Runs family hardware store — terrified of losing a full week of work',
              trustThreshold: 0.68,
              topicProbeKeywords: ['work', 'store', 'shop', 'stand', 'family', 'fast', 'relief'],
              guardedHesitationReply:
                'I just need something strong that gets me back on my feet fast, Doctor.',
              unlockedDisclosureText:
                'I run our family hardware shop on my feet all day and cannot afford a week closed — I only pushed back on stopping ibuprofen because I am desperate for fast relief that keeps my kidneys safe.',
              targetIndicatorCode: 'A4',
            },
          ],
          exchanges: [
            {
              id: 'o6-l10-m-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Pain Validation, Agenda & Single Open Inquiry (A1 / C1 / D1 / D3)',
              targetIndicatorCodes: ['A1', 'C1', 'D1', 'D3'],
              patientCueText:
                'Doctor, my right big toe feels like it’s on fire—even a sock touching it is agony and I’ve got my hardware shop to run!',
              patientHiddenContextForCoop:
                'Wince and sound urgent about getting back on your feet for your shop.',
              expectedTaskGoal:
                'Greet warmly, acknowledge his intense pain and shop pressure, agree a clear agenda (fast safe relief first, then kidney protection), and ask one single neutral question about what he has tried so far.',
              requiredTaskKeywords: ['pain', 'relief', 'plan', 'tried'],
              gradeBPlusClinicianModel:
                'Hello Mr. Abbasi, I’m Dr. Usman—I can see how excruciating that toe looks, and trying to run your shop with pain like that sounds exhausting. First, let’s focus on getting you fast, safe relief today, and then we can plan how to keep future flares away. Before we choose the best medicine, could you tell me what painkillers you’ve tried so far?',
            },
            {
              id: 'o6-l10-m-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Non-Judgemental Ibuprofen Pivot & Plain Kidney Risk (A2 / A3 / B2 / E2)',
              targetIndicatorCodes: ['A2', 'A3', 'B2', 'E2'],
              patientCueText:
                'I grabbed ibuprofen from the chemist yesterday because it always knocked my gout out fast—please don’t tell me I have to sit around in agony without it!',
              patientHiddenContextForCoop:
                'Resist stopping ibuprofen until you hear why it harms your kidneys AND that another fast relief exists.',
              expectedTaskGoal:
                'Thank him non-judgementally for telling you, validate his need for fast relief, explain clearly in plain English how ibuprofen reduces blood flow to already-sensitive kidneys, and check understanding.',
              requiredTaskKeywords: ['understandable', 'kidneys', 'safer', 'make sense'],
              gradeBPlusClinicianModel:
                'Thank you for telling me honestly—it’s completely understandable to reach for what worked fast before, and I definitely don’t want you sitting in agony. The catch is that ibuprofen narrows the tiny blood vessels feeding your kidneys, which puts extra strain on kidneys that are already working a bit slower. The reassuring news is we have fast, kidney-safe relief we can start today instead. Does that make sense so far?',
            },
            {
              id: 'o6-l10-m-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Collaborative Kidney-Safe Flare & Prevention Plan (A4 / E2 / E3)',
              targetIndicatorCodes: ['A4', 'E2', 'E3'],
              patientCueText:
                'I had no idea ibuprofen strained my kidneys like that—I definitely don’t want kidney damage. What can calm this toe down fast instead?',
              patientHiddenContextForCoop:
                'Now cooperative; ask for fast safe relief and listen for collaborative options.',
              expectedTaskGoal:
                'Propose a short 5-day kidney-safe steroid tablet course (prednisolone) plus resting with ice wrapped in a cloth and plenty of water, and mention starting gentle long-term uric-acid prevention once the flare settles.',
              requiredTaskKeywords: ['steroid', 'five days', 'ice', 'how would you feel'],
              gradeBPlusClinicianModel:
                'It would be much safer to stop the ibuprofen straight away and start a short five-day course of gentle steroid tablets, which calms gout swelling very quickly without straining your kidneys. Resting your foot up with a cloth-wrapped ice pack and drinking plenty of water also helps ease the throbbing. Once the flare settles in two weeks, we could look at a daily preventive tablet to stop flares returning. How would you feel about starting with that five-day course today?',
            },
            {
              id: 'o6-l10-m-e4',
              turnNumber: 4,
              stageFocusLabel: 'Turn 4 · Explicit Safety-Netting, Written Plan & Teach-Back Closure (C3 / E3 / E4 / E5)',
              targetIndicatorCodes: ['C3', 'E3', 'E4', 'E5'],
              patientCueText:
                'A five-day kidney-safe course sounds much smarter—thank you! What should I watch out for over the next few days?',
              patientHiddenContextForCoop:
                'Ready to confirm your home plan and red-flag warning signs.',
              expectedTaskGoal:
                'Give crisp plain-English warning signs (high fever/chills, redness spreading up the foot, or no improvement after 48 hours), confirm written plan + 2-week blood review, and invite brief active Teach-Back.',
              requiredTaskKeywords: ['fever', 'spreading redness', 'two weeks', 'walk me through'],
              gradeBPlusClinicianModel:
                'Just to summarise our plan on your printed sheet: pause ibuprofen permanently, take the five-day steroid course with breakfast, and come back in two weeks for a follow-up check. Please seek urgent care straight away if you develop a fever, shivering, or spreading redness up your foot, or call us if the pain isn’t easing after 48 hours. Just to check I’ve explained clearly, could you walk me through your main plan at home?',
            },
          ],
        },
        nursing: {
          profession: 'nursing',
          cardTitle: 'Post-Stroke Carer Burnout, Swallow Safety & Respite Plan — Full 4-Turn OSCE',
          clinicalSetting: 'Community Stroke Nursing Home Visit',
          patientPersonaName: 'Mrs. Margaret O’Neill, 68 (Wife & Full-Time Carer)',
          patientGender: 'female',
          relationshipType: 'anxious_carer_or_relative',
          candidateBackgroundText:
            'You are a community stroke nurse visiting Mrs. Margaret O’Neill, aged 68, who cares full-time for her husband Sean following a stroke that left him needing thickened drinks for safe swallowing. Margaret looks tearful and exhausted, admits she occasionally gives him thin tea when he begs for it, and feels deeply guilty about the idea of accepting carer respite support.',
          candidateTaskBullets: [
            'Greet Margaret warmly, notice her exhaustion empathetically, set a supportive agenda, and invite her to share how she has been coping (A1 / A2 / C1 / D1).',
            'Respond non-judgementally when she admits giving thin tea, and explain clearly in plain English why thickened drinks protect his lungs from chest infection (A3 / B2 / E2 / E3).',
            'Explore her guilt around accepting carer respite warmly and negotiate practical small respite steps using collaborative graded modals (A2 / A4 / B2).',
            'Confirm clear choking/chest-infection safety red flags, written contact card, and brief Teach-Back closure (C3 / E3 / E4 / E5).',
          ],
          interlocutorSecretBrief:
            'You are Margaret O’Neill, 68. You have been running on four hours of broken sleep for two months and feel like a "bad wife" if you let a respite carer step in for even one afternoon. You gave Sean thin tea twice because he cried missing normal tea. Open up warmly once the nurse removes guilt, explains swallow safety gently, and frames respite as keeping YOU strong for Sean.',
          forbiddenUnexplainedJargon: [
            'silent aspiration pneumonia',
            'oropharyngeal dysphagia',
            'iddsi level 2 viscosity',
            'percutaneous endoscopic gastrostomy',
            'caregiver fatigue syndrome',
          ],
          initialPatientState: { trust: 0.40, frustration: 0.42 },
          gatedIceSecrets: [
            {
              id: 'o6-l10-n-ice-1',
              cueLabel: 'Safety Secret: Gave Sean normal thin tea twice because he cried missing it',
              trustThreshold: 0.55,
              topicProbeKeywords: ['tea', 'thickener', 'drinks', 'swallow', 'cough', 'thin', 'fluids'],
              guardedHesitationReply:
                'I use the thickener powder almost every single time, Nurse — he just hates the texture sometimes.',
              unlockedDisclosureText:
                'Please do not judge me, Nurse — I gave Sean normal thin tea twice this week because he broke down crying saying thickened tea tasted dreadful, and then he coughed badly afterwards.',
              targetIndicatorCode: 'B1',
            },
            {
              id: 'o6-l10-n-ice-2',
              cueLabel: 'Carer Burnout & Guilt: Running on 4 hours sleep for 2 months — feels like a "bad wife" accepting respite',
              trustThreshold: 0.68,
              topicProbeKeywords: ['sleep', 'tired', 'exhausted', 'respite', 'break', 'guilt', 'wife', 'help'],
              guardedHesitationReply:
                'I promised to look after him in sickness and in health, Nurse — I can keep going.',
              unlockedDisclosureText:
                'I have been running on four hours of broken sleep for two solid months and I am at breaking point, yet I feel like a terrible, selfish wife if I let a respite carer sit with Sean for even one afternoon.',
              targetIndicatorCode: 'A2',
            },
          ],
          exchanges: [
            {
              id: 'o6-l10-n-e1',
              turnNumber: 1,
              stageFocusLabel: 'Turn 1 · Warm Emotional Recognition, Agenda & Open Support (A1 / A2 / C1 / D1)',
              targetIndicatorCodes: ['A1', 'A2', 'C1', 'D1'],
              patientCueText:
                'Come in Nurse… sorry the kitchen’s a mess, I’ve barely slept four hours a night this week and I feel like I’m failing Sean.',
              patientHiddenContextForCoop:
                'Sound tearful and self-blaming; listen for warmth and a supportive open invitation.',
              expectedTaskGoal:
                'Greet warmly, reassure her she is doing an extraordinary job (not failing), signpost checking both Sean’s comfort and her own wellbeing, and ask one open question about what has felt heaviest this week.',
              requiredTaskKeywords: ['exhausting', 'failing', 'wellbeing', 'heaviest'],
              gradeBPlusClinicianModel:
                'Hello Mrs. O’Neill, I’m Nurse Hina—please don’t apologize about the kitchen for a second. You’re caring around the clock on four hours of sleep, and you are not failing Sean at all; that sounds utterly exhausting. First, let’s check in on how you’re holding up as well as Sean’s swallowing routine—could you tell me what has felt heaviest for you this week?',
            },
            {
              id: 'o6-l10-n-e2',
              turnNumber: 2,
              stageFocusLabel: 'Turn 2 · Non-Judgemental Swallow Safety Explanation & Check (A3 / E2 / E3)',
              targetIndicatorCodes: ['A3', 'E2', 'E3'],
              patientCueText:
                'I feel terrible admitting this, Nurse, but twice when Sean got upset missing normal tea, I gave him a tiny cup without thickener—then he coughed and I panicked.',
              patientHiddenContextForCoop:
                'Confess giving thin tea fearfully; watch for shame-free explanation of lung protection.',
              expectedTaskGoal:
                'Thank her with zero blame for being honest, explain clearly in plain English how thin liquid can slip down the windpipe into the lungs causing a chest infection while warm thickened tea keeps him safe, and check clarity.',
              requiredTaskKeywords: ['thank you', 'lungs', 'chest infection', 'make sense'],
              gradeBPlusClinicianModel:
                'Thank you for being so honest with me—wanting to bring your husband comfort comes from pure love, so please don’t beat yourself up. The reason the thickener matters is that thin drinks move too fast for weakened throat muscles and can slip into the lungs, risking a serious chest infection. Serving his favourite tea nicely warm with the thickener keeps the flavour while giving him time to swallow safely. Does that make sense so far?',
            },
            {
              id: 'o6-l10-n-e3',
              turnNumber: 3,
              stageFocusLabel: 'Turn 3 · Reframing Carer Guilt & Negotiating Respite (A2 / A4 / B2)',
              targetIndicatorCodes: ['A2', 'A4', 'B2'],
              patientCueText:
                'Hearing why the thickener protects his lungs helps—I’ll stick to it every time. I know I’m running on empty, yet letting a respite carer sit with him makes me feel like a selfish wife.',
              patientHiddenContextForCoop:
                'Express guilt about respite; soften when framed as protecting your health so you can keep caring safely.',
              expectedTaskGoal:
                'Validate her devotion warmly, gently reframe respite as recharging her strength for Sean rather than selfishness, and propose a small trial (one 3-hour afternoon visit with a familiar trained carer) using graded modals.',
              requiredTaskKeywords: ['devoted', 'recharge', 'trial', 'how would you feel'],
              gradeBPlusClinicianModel:
                'It’s completely understandable to feel that pull when you’re such a devoted wife, yet looking after your own rest isn’t selfish—it’s what keeps you healthy enough to stay right beside Sean. One gentle option might be starting with a single three-hour afternoon trial where you stay nearby while a trained stroke carer sits with him so you can nap or have tea with a friend. How would you feel about trying just one short afternoon?',
            },
            {
              id: 'o6-l10-n-e4',
              turnNumber: 4,
              stageFocusLabel: 'Turn 4 · Swallow Red Flags, Written Card & Teach-Back Closure (C3 / E3 / E4 / E5)',
              targetIndicatorCodes: ['C3', 'E3', 'E4', 'E5'],
              patientCueText:
                'Trying one short afternoon while I catch up on sleep sounds like a lifeline, honestly. What warning signs should I watch for with Sean’s breathing?',
              patientHiddenContextForCoop:
                'Sound visibly lighter and supported; ready to summarize key chest-infection warning signs.',
              expectedTaskGoal:
                'Give clear plain-English chest-infection / choking warning signs (wet gurgly voice after drinks, persistent coughing, fever, or laboured breathing), confirm written contact card + respite referral, and invite brief active Teach-Back.',
              requiredTaskKeywords: ['wet voice', 'fever', 'breathing', 'walk me through'],
              gradeBPlusClinicianModel:
                'I’m so glad that feels like a real lifeline. Just to summarise our plan: I’ll arrange that gentle three-hour respite trial this week and leave our direct helpline number on your fridge card. Please contact our team urgently if Sean develops a wet gurgly voice, repeated coughing with drinks, a fever, or harder breathing. Just to check I’ve explained clearly, could you walk me through two warning signs you’d call us about?',
            },
          ],
        },
      },
    },
    genomeRecall: {
      title: '90-Second Capstone 9-Criterion OSCE Recall',
      targetSeconds: 90,
      passThresholdPct: 67,
      items: [
        {
          id: 'o6-l10-r1',
          question:
            'How many total raw points make up the 9 official OET Speaking criteria?',
          options: [
            '39 raw points (4 Linguistic criteria x 6 = 24 + 5 Clinical Communication criteria x 3 = 15)',
            '38 raw points (same as OET Writing)',
            '36 raw points (4 criteria x 9)',
            '42 raw points (same as Reading/Listening)',
          ],
          correctAnswer:
            '39 raw points (4 Linguistic criteria x 6 = 24 + 5 Clinical Communication criteria x 3 = 15)',
          errorGenomeId: 'eg_oet_07_info_dump_no_chunk_check',
          explanation:
            'OET Speaking combines 4 Linguistic criteria (0–6 each = 24) and 5 Clinical Communication criteria (0–3 each = 15) = 39 mapped to 0–500.',
        },
        {
          id: 'o6-l10-r2',
          question:
            'Which two thresholds distinguish UK GMC/NMC Speaking readiness from post-April 2026 Australia AHPRA Speaking readiness?',
          options: [
            'UK GMC/NMC require 350 (Grade B), whereas Australia AHPRA requires 360 (Grade B+) in Speaking',
            'Both require only 300 (Grade C+)',
            'AHPRA accepts 320 in a single sitting',
            'UK GMC requires 450 in Speaking',
          ],
          correctAnswer:
            'UK GMC/NMC require 350 (Grade B), whereas Australia AHPRA requires 360 (Grade B+) in Speaking',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Clearing 360+ in Speaking satisfies every major international healthcare regulator simultaneously.',
        },
        {
          id: 'o6-l10-r3',
          question:
            'In 2-Up Colleague OSCE Co-Op mode, what role does Seat B play during a live role-play round?',
          options: [
            'Patient Interlocutor (using the hidden emotional brief) and Calgary-Cambridge Peer Observer (checking A1–E5 live)',
            'Silent spectator with no checklist',
            'Writing a referral letter instead of speaking',
            'Reading out the clinician’s model answer verbatim',
          ],
          correctAnswer:
            'Patient Interlocutor (using the hidden emotional brief) and Calgary-Cambridge Peer Observer (checking A1–E5 live)',
          errorGenomeId: 'eg_oet_06_robotic_empathy_template',
          explanation:
            'Swapping Seat A (Clinician) and Seat B (Interlocutor & Peer Observer) builds authentic real-time cue responsiveness.',
        },
      ],
    },
  },
};

export function buildSpeakingAuthoredLessons(
  slots: readonly OetLessonCatalogItem[]
): Record<string, OetAuthoredLessonEntry> {
  const entries: Record<string, OetAuthoredLessonEntry> = {};
  for (const slot of slots) {
    const content = O6_CONTENT_BY_ID[slot.id];
    if (!content) continue;
    entries[slot.id] = { slot, content };
  }
  return entries;
}

