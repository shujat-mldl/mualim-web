import type { ProficiencyStage, VocabItem } from '../src/types/domain.ts';

export type ProficiencyStageDb =
  | 'foundation'
  | 'developing'
  | 'intermediate'
  | 'advanced';

export type LessonType = 'standard' | 'roleplay' | 'checkpoint';

export interface LessonBlueprint {
  id: string;
  unitId: string;
  orderIndex: number;
  title: string;
  lessonType: LessonType;
  totalMin: number;
  speakingMin: number;
  arcRole: string;
  pakistaniContext: string;
  targetLanguageFocus: string;
  l1TrapsFocus: [string, string];
  pronunciationWords: [string, string, string];
}

export interface UnitBlueprint {
  id: string;
  orderIndex: number;
  stageDb: ProficiencyStageDb;
  stageLabel: ProficiencyStage;
  title: string;
  focusSkills: string;
  summary: string;
  whyItMatters: string;
  speakingTargetMin: number;
  objectives: string[];
  vocab: VocabItem[];
  requiresCheckpoint: boolean;
  lessons: [
    LessonBlueprint,
    LessonBlueprint,
    LessonBlueprint,
    LessonBlueprint,
    LessonBlueprint,
  ];
}

export const PARTNER_SCHOOL_SEED = {
  code: 'LHR-094',
  name: 'Model Secondary School, Lahore',
  city: 'Lahore',
  sharedLabTimeoutSec: 600,
} as const;

/**
 * Unified 40-lesson curriculum blueprint (8 units x 5 lessons).
 * Preserves all 8 existing unit IDs/metadata from supabase/seed.sql,
 * all existing lesson IDs, and the verified flagship u1-l1 lesson.
 */
export const CURRICULUM_BLUEPRINT: UnitBlueprint[] = [
  {
    id: 'u1',
    orderIndex: 1,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Everyday School & Teamwork',
    focusSkills: 'Speaking & Listening',
    summary:
      'Listen closely to classmates, take turns politely, and share everyday school experiences.',
    whyItMatters:
      'Clear everyday conversation builds the confidence you need before giving longer talks.',
    speakingTargetMin: 34,
    objectives: [
      'Listen to a partner and repeat their main point in your own words.',
      'Use polite phrases to join or guide a group discussion.',
      'Speak clearly for 2 minutes about a teamwork experience.',
    ],
    vocab: [
      {
        word: 'collaborate',
        ipa: '/kəˈlæb.ə.reɪt/',
        urdu: 'مل کر کام کرنا',
        ex: 'Our lab group collaborated to build a solar water heater.',
      },
      {
        word: 'contribute',
        ipa: '/kənˈtrɪb.juːt/',
        urdu: 'حصہ ڈالنا',
        ex: 'Every student contributed one idea to the presentation.',
      },
      {
        word: 'clarify',
        ipa: '/ˈklær.ɪ.faɪ/',
        urdu: 'وضاحت کرنا',
        ex: 'Could you clarify what you meant by the second step?',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u1-l1',
        unitId: 'u1',
        orderIndex: 1,
        title: 'Listening & Repeating Key Ideas',
        lessonType: 'standard',
        totalMin: 12,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking (Verified Flagship)',
        pakistaniContext:
          'School Science Exhibition Planning — Computer Lab, Lahore',
        targetLanguageFocus:
          'Polite paraphrasing ("So you suggest..."), adding ideas with polite modals ("could we", "may I"), and asking clarifying questions.',
        l1TrapsFocus: [
          '"discuss about" -> "discuss [topic]"',
          '"repeat again" -> "repeat"',
        ],
        pronunciationWords: ['collaborate', 'contribute', 'clarify'],
      },
      {
        id: 'u1-l2',
        unitId: 'u1',
        orderIndex: 2,
        title: 'Taking Turns in Group Work',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Preparing a Biology Ecosystem Poster — Science Room, Rawalpindi',
        targetLanguageFocus:
          'Inviting quieter classmates politely ("Would you like to share..."), handing off turns smoothly, and avoiding blunt commands.',
        l1TrapsFocus: [
          '"I am not understanding" -> "I do not understand"',
          '"She told to me" -> "She told me"',
        ],
        pronunciationWords: ['contribute', 'teammate', 'clarify'],
      },
      {
        id: 'u1-l3',
        unitId: 'u1',
        orderIndex: 3,
        title: 'Role-Play: Planning a Science Fair',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Annual Science Fair Booth Setup — School Courtyard Pavilion, Faisalabad',
        targetLanguageFocus:
          'Dividing responsibilities fairly ("If you prepare..., I can..."), confirming materials, and clarifying timelines in live conversation.',
        l1TrapsFocus: [
          '"explain me this step" -> "explain this step to me"',
          '"reply back quickly" -> "reply quickly"',
        ],
        pronunciationWords: ['collaborate', 'exhibition', 'materials'],
      },
      {
        id: 'u1-l4',
        unitId: 'u1',
        orderIndex: 4,
        title: 'Reporting Group Progress Clearly',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Giving a Team Progress Update to the Lab Teacher — Computer Lab, Multan',
        targetLanguageFocus:
          'Summarizing what each teammate completed, what remains next, and writing a clear 4-sentence teamwork update paragraph.',
        l1TrapsFocus: [
          '"doing a mistake" -> "making a mistake"',
          '"on yesterday" -> "yesterday"',
        ],
        pronunciationWords: ['progress', 'collaborate', 'schedule'],
      },
      {
        id: 'u1-l5',
        unitId: 'u1',
        orderIndex: 5,
        title: 'Unit 1 Speaking & Teamwork Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Inter-House Teamwork Showcase — School Assembly Hall, Lahore',
        targetLanguageFocus:
          'Delivering a calm 2-minute reflection combining paraphrasing, polite turn-taking, and Unit 1 vocabulary accurately.',
        l1TrapsFocus: [
          '"more better teamwork" -> "much better teamwork"',
          '"listening our partner" -> "listening to our partner"',
        ],
        pronunciationWords: ['collaborate', 'contribute', 'clarify'],
      },
    ],
  },
  {
    id: 'u2',
    orderIndex: 2,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Smart Digital Communication',
    focusSkills: 'Speaking, Reading & Critical Thinking',
    summary:
      'Talk about online news, check whether claims are trustworthy, and express polite opinions.',
    whyItMatters:
      'Helps you separate facts from rumours and communicate respectfully online and in class.',
    speakingTargetMin: 36,
    objectives: [
      'Give a clear opinion with two simple supporting reasons.',
      'Spot respectful versus rude wording in messages and discussions.',
    ],
    vocab: [
      {
        word: 'verify',
        ipa: '/ˈver.ɪ.faɪ/',
        urdu: 'تصدیق کرنا',
        ex: 'Always verify a news headline before forwarding it.',
      },
      {
        word: 'etiquette',
        ipa: '/ˈet.ɪ.ket/',
        urdu: 'آداب',
        ex: 'Good digital etiquette means replying politely in study groups.',
      },
      {
        word: 'credible',
        ipa: '/ˈkred.ə.bəl/',
        urdu: 'قابلِ اعتماد',
        ex: 'Check whether the website is a credible educational source.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u2-l1',
        unitId: 'u2',
        orderIndex: 1,
        title: 'Fact vs. Rumour: Explaining Your View',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Checking a Viral Holiday Notice in a Class Study Group — Computer Lab, Karachi',
        targetLanguageFocus:
          'Stating a clear opinion with "First..." and "Second..." signposts to explain why a claim needs verification.',
        l1TrapsFocus: [
          '"According to me" -> "In my view / In my opinion"',
          '"This news are fake" -> "This news is fake"',
        ],
        pronunciationWords: ['verify', 'credible', 'etiquette'],
      },
      {
        id: 'u2-l2',
        unitId: 'u2',
        orderIndex: 2,
        title: 'Disagreeing Politely in Discussion',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'School Media Literacy Club Discussion — Library Reading Room, Islamabad',
        targetLanguageFocus:
          'Acknowledging a classmate’s point before introducing a respectful counter-reason with "however" or "on the other hand".',
        l1TrapsFocus: [
          '"I am agree with you" -> "I agree with you"',
          '"many informations online" -> "a lot of information online"',
        ],
        pronunciationWords: ['etiquette', 'however', 'credible'],
      },
      {
        id: 'u2-l3',
        unitId: 'u2',
        orderIndex: 3,
        title: 'Role-Play: Fact-Checking a Forwarded Alert',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Verifying a Monsoon Schedule Rumour Before Morning Exams — Study Hall, Lahore',
        targetLanguageFocus:
          'Walking a worried friend through checking official sources calmly during a realistic school-chat roleplay.',
        l1TrapsFocus: [
          '"return back the message" -> "return / forward the message"',
          '"revert back to me" -> "reply to me"',
        ],
        pronunciationWords: ['verify', 'official', 'rumour'],
      },
      {
        id: 'u2-l4',
        unitId: 'u2',
        orderIndex: 4,
        title: 'Writing & Sharing Digital Etiquette Rules',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Creating a Digital Citizenship Poster for Younger Students — IT Lab, Peshawar',
        targetLanguageFocus:
          'Explaining clear study-group messaging rules aloud and writing a structured advisory paragraph with credible examples.',
        l1TrapsFocus: [
          '"give me an advise" -> "give me advice / advise me"',
          '"too much helpful" -> "very helpful"',
        ],
        pronunciationWords: ['etiquette', 'responsible', 'credible'],
      },
      {
        id: 'u2-l5',
        unitId: 'u2',
        orderIndex: 5,
        title: 'Unit 2 Speaking & Digital Citizenship Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'School Cyber-Safety Awareness Talk — Main Auditorium, Karachi',
        targetLanguageFocus:
          'Delivering a balanced 2-minute spoken stance on fact-checking and polite disagreement using Unit 2 vocabulary accurately.',
        l1TrapsFocus: [
          '"my cousin brother sent it" -> "my cousin sent it"',
          '"do not forward without checking it first time" -> "check the source before forwarding"',
        ],
        pronunciationWords: ['verify', 'etiquette', 'credible'],
      },
    ],
  },
  {
    id: 'u3',
    orderIndex: 3,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Clear Explanations & Everyday Tenses',
    focusSkills: 'Writing, Grammar & Speaking',
    summary:
      'Keep your present and past verbs accurate and connect ideas smoothly while speaking and writing.',
    whyItMatters:
      'Accurate tenses and linking words make your answers much easier for teachers and listeners to follow.',
    speakingTargetMin: 32,
    objectives: [
      'Keep verbs consistent when talking about finished past events.',
      'Connect short sentences naturally using because, although, and however.',
    ],
    vocab: [
      {
        word: 'sequence',
        ipa: '/ˈsiː.kwəns/',
        urdu: 'ترتیب',
        ex: 'Explain the experiment in the right sequence.',
      },
      {
        word: 'contrast',
        ipa: '/ˈkɒn.trɑːst/',
        urdu: 'موازنہ / فرق',
        ex: 'Use "although" to show a contrast between two ideas.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u3-l1',
        unitId: 'u3',
        orderIndex: 1,
        title: 'Present vs. Past Tense in Speech',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Comparing Daily Lab Habits With Yesterday’s Solar Circuit Test — Physics Lab, Lahore',
        targetLanguageFocus:
          'Matching present simple to daily routines ("Every morning...") and past simple to finished events ("Yesterday...") without tense drift.',
        l1TrapsFocus: [
          '"I did not knew" -> "I did not know"',
          '"Yesterday we go to the lab" -> "Yesterday we went to the lab"',
        ],
        pronunciationWords: ['sequence', 'practiced', 'contrast'],
      },
      {
        id: 'u3-l2',
        unitId: 'u3',
        orderIndex: 2,
        title: 'Linking Words for Reasons & Contrasts',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Walking to the Library During Monsoon Showers — School Campus, Sialkot',
        targetLanguageFocus:
          'Combining choppy sentences cleanly with "because" for cause and "although / however" for contrast.',
        l1TrapsFocus: [
          '"Although it rained, but we walked" -> "Although it rained, we walked"',
          '"Because of it was hot" -> "Because it was hot"',
        ],
        pronunciationWords: ['although', 'contrast', 'because'],
      },
      {
        id: 'u3-l3',
        unitId: 'u3',
        orderIndex: 3,
        title: 'Role-Play: Explaining a Lab Experiment in Sequence',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Helping an Absent Classmate Catch Up on a Water-Filtration Lab — Chemistry Lab, Islamabad',
        targetLanguageFocus:
          'Explaining finished steps in clear sequence ("First we measured...", "Then we filtered...") and contrasting two trial results.',
        l1TrapsFocus: [
          '"Did you went to the lab?" -> "Did you go to the lab?"',
          '"Then I am adding sand" (tense slip in past story) -> "Then I added sand"',
        ],
        pronunciationWords: ['sequence', 'measured', 'filtered'],
      },
      {
        id: 'u3-l4',
        unitId: 'u3',
        orderIndex: 4,
        title: 'Comparing Study Routines & Past Breakthroughs',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Afternoon Peer Study Club Reflection — Community Library, Rawalpindi',
        targetLanguageFocus:
          'Organizing an extended explanation and cohesive paragraph that contrasts regular habits with a specific past challenge.',
        l1TrapsFocus: [
          '"I studied since two hours" -> "I studied for two hours"',
          '"In last month we finished" -> "Last month we finished"',
        ],
        pronunciationWords: ['contrast', 'routine', 'sequence'],
      },
      {
        id: 'u3-l5',
        unitId: 'u3',
        orderIndex: 5,
        title: 'Unit 3 Speaking & Clear Explanations Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Term Reflection Showcase — Classroom Presentation Circle, Quetta',
        targetLanguageFocus:
          'Delivering a 2-minute spoken explanation with consistent present/past tenses, clear sequence markers, and smooth contrast clauses.',
        l1TrapsFocus: [
          '"He don’t follow the sequence" -> "He does not follow the sequence"',
          '"We enjoyed very much yesterday" -> "We enjoyed the lab activity very much yesterday"',
        ],
        pronunciationWords: ['sequence', 'contrast', 'however'],
      },
    ],
  },
  {
    id: 'u4',
    orderIndex: 4,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Telling Stories About Heritage & Places',
    focusSkills: 'Speaking, Storytelling & Descriptive Writing',
    summary:
      'Describe a visit to a memorable place like Lahore Fort using past-tense verbs, vivid details, and clear word stress.',
    whyItMatters:
      'Telling a clear story in order helps you speak naturally in presentations, class talks, and everyday life.',
    speakingTargetMin: 38,
    objectives: [
      'Describe a visit you made to an interesting place using past-tense verbs.',
      'Pronounce longer descriptive words clearly with natural stress.',
      'Write a short, well-organized paragraph about a place you visited.',
    ],
    vocab: [
      {
        word: 'heritage',
        ipa: '/ˈher.ɪ.tɪdʒ/',
        urdu: 'ورثہ',
        ex: 'Lahore Fort is a proud symbol of Pakistan’s cultural heritage.',
      },
      {
        word: 'architectural',
        ipa: '/ˌɑː.kɪˈtek.tʃər.əl/',
        urdu: 'تعمیراتی',
        ex: 'The Mughal architectural details on the arches are remarkable.',
      },
      {
        word: 'preserved',
        ipa: '/prɪˈzɜːvd/',
        urdu: 'محفوظ',
        ex: 'The artwork on the Picture Wall is carefully preserved.',
      },
      {
        word: 'courtyard',
        ipa: '/ˈkɔːt.jɑːd/',
        urdu: 'صحن',
        ex: 'Our group gathered in the main courtyard before the guided tour.',
      },
      {
        word: 'inscription',
        ipa: '/ɪnˈskrɪp.ʃən/',
        urdu: 'کتبہ',
        ex: 'A carved inscription above the gate tells when it was built.',
      },
      {
        word: 'magnificent',
        ipa: '/mæɡˈnɪf.ɪ.sənt/',
        urdu: 'شاندار',
        ex: 'We saw a magnificent view of Badshahi Mosque from the terrace.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u4-l1',
        unitId: 'u4',
        orderIndex: 1,
        title: 'Key Words & Stress for Describing Places',
        lessonType: 'standard',
        totalMin: 12,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Pre-Trip Cultural Heritage Briefing — School Auditorium, Lahore',
        targetLanguageFocus:
          'Placing natural syllable stress on longer descriptive words (HER-i-tage, ar-chi-TEC-tur-al, mag-NIF-i-cent) when describing historic landmarks.',
        l1TrapsFocus: [
          '"very much magnificent" -> "truly magnificent / very impressive"',
          '"Lahore Fort is old building" -> "Lahore Fort is an old building"',
        ],
        pronunciationWords: ['heritage', 'architectural', 'magnificent'],
      },
      {
        id: 'u4-l2',
        unitId: 'u4',
        orderIndex: 2,
        title: 'Telling a Story About a Place You Visited',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Sharing Class Trip Memories of Lahore Fort & Badshahi Mosque — Classroom, Lahore',
        targetLanguageFocus:
          'Keeping irregular past verbs (went, saw, built) consistent and using articles ("a" / "the") accurately in travel narratives.',
        l1TrapsFocus: [
          '"We reached to the fort early" -> "We reached the fort early"',
          '"Last winter we go and see Sheesh Mahal" -> "Last winter we went and saw Sheesh Mahal"',
        ],
        pronunciationWords: ['courtyard', 'magnificent', 'preserved'],
      },
      {
        id: 'u4-l3',
        unitId: 'u4',
        orderIndex: 3,
        title: 'Describing How Things Were Built (Active & Passive)',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Writing Museum Plaques for Taxila & Rohtas Fort — History Room, Rawalpindi',
        targetLanguageFocus:
          'Using past and present passive voice ("was built", "were carved", "is preserved") to spotlight historical landmarks.',
        l1TrapsFocus: [
          '"The gate was build in 1673" -> "The gate was built in 1673"',
          '"The fort constructed by artisans" -> "The fort was constructed by artisans"',
        ],
        pronunciationWords: ['inscription', 'preserved', 'architectural'],
      },
      {
        id: 'u4-l4',
        unitId: 'u4',
        orderIndex: 4,
        title: 'Guided Tour Role-Play with AI Visitor',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 11,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Student Tour Guide Welcoming Visitors at Alamgiri Gate — Lahore Fort Courtyard',
        targetLanguageFocus:
          'Welcoming visitors warmly, guiding attention with location cues ("On your left...", "Above the archway..."), and answering questions calmly.',
        l1TrapsFocus: [
          '"enter into the courtyard" -> "enter the courtyard"',
          '"comprises of marble arches" -> "comprises marble arches / consists of marble arches"',
        ],
        pronunciationWords: ['courtyard', 'inscription', 'heritage'],
      },
      {
        id: 'u4-l5',
        unitId: 'u4',
        orderIndex: 5,
        title: 'Unit 4 Speaking Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Cultural Heritage Mini-Documentary Showcase — Media Lab, Islamabad (featuring Mohenjo-daro & Lahore Fort)',
        targetLanguageFocus:
          'Combining past-tense storytelling, passive voice, and clear word stress into a cohesive 2-minute heritage talk.',
        l1TrapsFocus: [
          '"one of the oldest fort" -> "one of the oldest forts"',
          '"four hundred years back" -> "four hundred years ago"',
        ],
        pronunciationWords: ['heritage', 'architectural', 'magnificent'],
      },
    ],
  },
  {
    id: 'u5',
    orderIndex: 5,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Real-World Problems & Formal Writing',
    focusSkills: 'Speaking, Reading & Formal Writing',
    summary:
      'Suggest practical solutions for school and community challenges, summarize short readings, and write clear formal emails.',
    whyItMatters:
      'Prepares you to explain ideas persuasively and write concise, respectful messages to teachers or principals.',
    speakingTargetMin: 40,
    objectives: [
      'Present a 2-minute proposal for saving water or energy at school.',
      'Write a clear formal email to your principal in 80–120 words.',
    ],
    vocab: [
      {
        word: 'sustainable',
        ipa: '/səˈsteɪ.nə.bəl/',
        urdu: 'پائیدار',
        ex: 'Installing solar fans is a sustainable solution for summer.',
      },
      {
        word: 'conservation',
        ipa: '/ˌkɒn.səˈveɪ.ʃən/',
        urdu: 'تحفظ',
        ex: 'Water conservation starts with fixing leaking taps.',
      },
      {
        word: 'proposal',
        ipa: '/prəˈpəʊ.zəl/',
        urdu: 'تجویز',
        ex: 'We submitted a clear proposal to start a recycling club.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u5-l1',
        unitId: 'u5',
        orderIndex: 1,
        title: 'Proposing Practical Solutions Aloud',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Campus Water-Saving Action Meeting — School Courtyard, Multan',
        targetLanguageFocus:
          'Structuring Problem -> Practical Solution -> Benefit aloud using polite modals ("could", "would", "should").',
        l1TrapsFocus: [
          '"Please suggest me a solution" -> "Please suggest a solution to me"',
          '"We must have to fix the taps" -> "We need to / should fix the taps"',
        ],
        pronunciationWords: ['sustainable', 'conservation', 'proposal'],
      },
      {
        id: 'u5-l2',
        unitId: 'u5',
        orderIndex: 2,
        title: 'Writing a Clear Formal Email',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Drafting a Computer Lab Energy-Saving Email to the Principal — IT Lab, Karachi',
        targetLanguageFocus:
          'Writing a modern, concise formal email with a clear subject line, purpose sentence, practical benefit, and polite sign-off.',
        l1TrapsFocus: [
          '"Kindly do the needful" -> "Thank you for considering our proposal"',
          '"I beg to state that I want bins" -> "I am writing to propose placing recycling bins"',
        ],
        pronunciationWords: ['proposal', 'sincerely', 'conservation'],
      },
      {
        id: 'u5-l3',
        unitId: 'u5',
        orderIndex: 3,
        title: 'Role-Play: Presenting a Campus Conservation Plan',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Student Eco-Committee Pitch to the Vice Principal — School Admin Office, Islamabad',
        targetLanguageFocus:
          'Presenting a shade-tree or paper-recycling proposal politely and responding constructively to budget and timetable questions.',
        l1TrapsFocus: [
          '"We are having a water shortage" -> "We have a water shortage"',
          '"cope up with the summer heat" -> "cope with the summer heat"',
        ],
        pronunciationWords: ['sustainable', 'committee', 'proposal'],
      },
      {
        id: 'u5-l4',
        unitId: 'u5',
        orderIndex: 4,
        title: 'Summarizing Local Solutions & Writing Action Plans',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Reviewing a Solar-Fan & Rainwater Harvesting School Report — Library, Lahore',
        targetLanguageFocus:
          'Turning short community report facts into a spoken action brief and a well-organized 80–120 word formal proposal.',
        l1TrapsFocus: [
          '"new solar equipments" -> "new solar equipment"',
          '"a good news for our school" -> "good news for our school"',
        ],
        pronunciationWords: ['conservation', 'harvesting', 'sustainable'],
      },
      {
        id: 'u5-l5',
        unitId: 'u5',
        orderIndex: 5,
        title: 'Unit 5 Speaking & Formal Proposal Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'School Sustainability Council Pitch Day — Assembly Hall, Peshawar',
        targetLanguageFocus:
          'Delivering a crisp 2-minute spoken proposal and formal follow-up message using sustainable, conservation, proposal, and polite conditionals.',
        l1TrapsFocus: [
          '"I look forward to hear from you" -> "I look forward to hearing from you"',
          '"We would appreciate if you approve" -> "We would appreciate it if you could approve"',
        ],
        pronunciationWords: ['sustainable', 'conservation', 'proposal'],
      },
    ],
  },
  {
    id: 'u6',
    orderIndex: 6,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Youth Leadership & Structured Presentations',
    focusSkills: 'Speaking & Presentation Skills',
    summary:
      'Plan and deliver structured 3-minute talks with clear signposting, confident pacing, and calm Q&A responses.',
    whyItMatters:
      'Builds independent speaking confidence for presentations, assemblies, and interviews.',
    speakingTargetMin: 40,
    objectives: [
      'Structure a short talk with an opening hook, two key points, and a closing takeaway.',
      'Answer follow-up questions clearly without memorizing a script.',
    ],
    vocab: [
      {
        word: 'initiative',
        ipa: '/ɪˈnɪʃ.ə.tɪv/',
        urdu: 'پہل / اقدام',
        ex: 'Students launched a peer-tutoring initiative after school.',
      },
      {
        word: 'persuasive',
        ipa: '/pəˈsweɪ.sɪv/',
        urdu: 'مؤثر',
        ex: 'Clear real-world examples make your talk more persuasive.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u6-l1',
        unitId: 'u6',
        orderIndex: 1,
        title: 'Structuring a 3-Minute Talk',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Preparing a Morning Assembly Talk on a 15-Minute Reading Initiative — Auditorium, Lahore',
        targetLanguageFocus:
          'Opening with an engaging question hook, previewing two signposted points, and closing with a memorable takeaway.',
        l1TrapsFocus: [
          '"Myself Hamza from Cohort B" -> "My name is Hamza / I am Hamza from Cohort B"',
          '"Today I will tell about reading" -> "Today I will talk about reading"',
        ],
        pronunciationWords: ['initiative', 'persuasive', 'audience'],
      },
      {
        id: 'u6-l2',
        unitId: 'u6',
        orderIndex: 2,
        title: 'Handling Follow-Up Questions Calmly',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Inter-School Youth Leadership Forum Q&A Session — Conference Room, Islamabad',
        targetLanguageFocus:
          'Using Thank -> Answer Directly -> Add One Concrete Example to respond calmly without memorized scripts.',
        l1TrapsFocus: [
          '"Thank you for clearing my doubt" -> "Thank you for clarifying my question"',
          '"I am not knowing the exact cost" -> "I do not have the exact figure yet, but..."',
        ],
        pronunciationWords: ['persuasive', 'volunteer', 'question'],
      },
      {
        id: 'u6-l3',
        unitId: 'u6',
        orderIndex: 3,
        title: 'Role-Play: Pitching a Student Library Initiative',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Student Council Pitch for an After-School Book Swap & Tutoring Corner — Library Hall, Karachi',
        targetLanguageFocus:
          'Pitching a student-led initiative in live dialogue and responding constructively to teacher questions on scheduling and fairness.',
        l1TrapsFocus: [
          '"order for twenty storybooks" -> "order twenty storybooks"',
          '"take a quick decision" -> "make a quick decision"',
        ],
        pronunciationWords: ['initiative', 'schedule', 'collaborate'],
      },
      {
        id: 'u6-l4',
        unitId: 'u6',
        orderIndex: 4,
        title: 'Persuasive Examples & Smooth Transitions',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Coaching Younger Students in Public Speaking — Activity Room, Bahawalpur',
        targetLanguageFocus:
          'Backing every claim with a real school example and writing a persuasive talk script with crisp transitions.',
        l1TrapsFocus: [
          '"In my opinion, I think we should..." -> "In my opinion, we should..."',
          '"For example like peer tutoring" -> "For example, peer tutoring / such as peer tutoring"',
        ],
        pronunciationWords: ['persuasive', 'transition', 'initiative'],
      },
      {
        id: 'u6-l5',
        unitId: 'u6',
        orderIndex: 5,
        title: 'Unit 6 Youth Leadership Presentation Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Annual Youth Voices Showcase — Main Assembly Hall, Sialkot',
        targetLanguageFocus:
          'Delivering a structured 3-minute presentation plan and calm Q&A answer combining initiative, persuasive, and clear signposting.',
        l1TrapsFocus: [
          '"Every students can join" -> "Every student can join"',
          '"Thank you for listening me" -> "Thank you for listening to me"',
        ],
        pronunciationWords: ['initiative', 'persuasive', 'confident'],
      },
    ],
  },
  {
    id: 'u7',
    orderIndex: 7,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Analytical Reading & Concise Summaries',
    focusSkills: 'Reading, Writing & Vocabulary',
    summary:
      'Read non-fiction articles critically, spot the author’s main argument, and summarize key points in your own words.',
    whyItMatters:
      'Strengthens deep reading comprehension and concise academic writing.',
    speakingTargetMin: 36,
    objectives: [
      'Identify an author’s main claim and supporting evidence.',
      'Paraphrase a passage accurately without copying sentences word-for-word.',
    ],
    vocab: [
      {
        word: 'evidence',
        ipa: '/ˈev.ɪ.dəns/',
        urdu: 'ثبوت / شواہد',
        ex: 'Support your opinion with concrete evidence from the article.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u7-l1',
        unitId: 'u7',
        orderIndex: 1,
        title: 'Spotting the Author’s Main Claim & Evidence',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Analyzing a Non-Fiction Article on Urban Tree Canopy — Senior Library, Lahore',
        targetLanguageFocus:
          'Distinguishing an author’s central claim from supporting evidence and reporting ideas cleanly with academic verbs ("argues", "demonstrates").',
        l1TrapsFocus: [
          '"The author tells that trees cool streets" -> "The author argues / states that trees cool streets"',
          '"Strong evidences prove this" -> "Strong evidence supports this"',
        ],
        pronunciationWords: ['evidence', 'argument', 'analyze'],
      },
      {
        id: 'u7-l2',
        unitId: 'u7',
        orderIndex: 2,
        title: 'Paraphrasing Accurately in Your Own Words',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Climate & Clean-Water Reading Seminar — Computer Lab, Islamabad',
        targetLanguageFocus:
          'Restating key facts with fresh sentence structures and accurate synonyms without copying sentences word-for-word.',
        l1TrapsFocus: [
          '"The reason is because rainfall dropped" -> "The reason is that rainfall dropped"',
          '"Compared to last year than this year" -> "Compared to last year, this year..."',
        ],
        pronunciationWords: ['paraphrase', 'evidence', 'accurate'],
      },
      {
        id: 'u7-l3',
        unitId: 'u7',
        orderIndex: 3,
        title: 'Role-Play: Explaining an Article in a Reading Circle',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Weekly Non-Fiction Reading Circle on Solar Micro-Grids in Gilgit — Study Lounge, Karachi',
        targetLanguageFocus:
          'Summarizing a real non-fiction article orally to peers, citing concrete evidence, and answering follow-up comprehension questions.',
        l1TrapsFocus: [
          '"What the author means here?" -> "What does the author mean here?"',
          '"Let me describe about the chart" -> "Let me describe the chart"',
        ],
        pronunciationWords: ['evidence', 'summary', 'significant'],
      },
      {
        id: 'u7-l4',
        unitId: 'u7',
        orderIndex: 4,
        title: 'Writing Concise Objective Summaries',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Preparing an Objective Science Digest for the School Newsletter — Media Room, Hyderabad',
        targetLanguageFocus:
          'Condensing a multi-point passage into a neutral 60–100 word summary using concise linking phrases and objective reporting tone.',
        l1TrapsFocus: [
          '"Despite of high costs, solar grew" -> "Despite high costs, solar grew"',
          '"Recent researches prove that..." -> "Recent research shows that..."',
        ],
        pronunciationWords: ['objective', 'concise', 'evidence'],
      },
      {
        id: 'u7-l5',
        unitId: 'u7',
        orderIndex: 5,
        title: 'Unit 7 Analytical Reading & Summary Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Inter-School Academic Reading Colloquium — Main Auditorium, Quetta',
        targetLanguageFocus:
          'Synthesizing an author’s main claim, two concrete pieces of evidence, and a concise paraphrased spoken + written summary.',
        l1TrapsFocus: [
          '"One of the main reason is..." -> "One of the main reasons is..."',
          '"It is depending on local rainfall" -> "It depends on local rainfall"',
        ],
        pronunciationWords: ['evidence', 'paraphrase', 'objective'],
      },
    ],
  },
  {
    id: 'u8',
    orderIndex: 8,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Wellbeing, Expressions & Class Debate',
    focusSkills: 'Speaking, Vocabulary & Critical Thinking',
    summary:
      'Use natural everyday expressions, support peers empathetically, and defend balanced arguments calmly in extended debate.',
    whyItMatters:
      'Helps you move from prepared answers to fluent, independent English conversation.',
    speakingTargetMin: 44,
    objectives: [
      'Use everyday English expressions naturally in conversation.',
      'Respond politely to a counter-argument during a structured debate.',
    ],
    vocab: [],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u8-l1',
        unitId: 'u8',
        orderIndex: 1,
        title: 'Natural Everyday Expressions in Conversation',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Exam-Week Study Break Conversation — Shaded Courtyard Bench, Lahore',
        targetLanguageFocus:
          'Using natural everyday phrases ("take a breather", "on the same page", "step by step") smoothly in relaxed peer speech.',
        l1TrapsFocus: [
          '"I am having too much tension" -> "I am feeling quite stressed / overwhelmed"',
          '"We must do hard work" -> "We must work hard"',
        ],
        pronunciationWords: ['expression', 'overwhelmed', 'perspective'],
      },
      {
        id: 'u8-l2',
        unitId: 'u8',
        orderIndex: 2,
        title: 'Supporting Peers With Empathetic Language',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Peer Mentoring Corner Before Oral Presentations — Study Room, Islamabad',
        targetLanguageFocus:
          'Validating a classmate’s concern empathetically ("It makes sense that you feel...") and suggesting calm next steps with soft modals.',
        l1TrapsFocus: [
          '"Don’t take tension" -> "Try not to worry; let us break it down step by step"',
          '"You should must sleep early" -> "You really ought to / should sleep early"',
        ],
        pronunciationWords: ['empathetic', 'reassure', 'balance'],
      },
      {
        id: 'u8-l3',
        unitId: 'u8',
        orderIndex: 3,
        title: 'Role-Play: Handling Counter-Arguments Calmly',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Inter-House Parliamentary Debate Practice on Digital Study Tools — Debate Hall, Karachi',
        targetLanguageFocus:
          'Conceding valid parts of an opponent’s point ("While I appreciate that...") before delivering a focused, respectful rebuttal.',
        l1TrapsFocus: [
          '"I am totally disagree with that" -> "I respectfully disagree with that"',
          '"Even though it helps, still it distracts" -> "Even though it helps, it can still distract students"',
        ],
        pronunciationWords: ['counterargument', 'respectfully', 'balanced'],
      },
      {
        id: 'u8-l4',
        unitId: 'u8',
        orderIndex: 4,
        title: 'Building a Balanced Argument Paragraph',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Drafting a Student Wellbeing & Healthy Screen-Time Position Piece — Library, Peshawar',
        targetLanguageFocus:
          'Weighing two viewpoints using "while", "nevertheless", and "consequently" in both spoken mini-arguments and structured paragraphs.',
        l1TrapsFocus: [
          '"On the other side, screens tire eyes" -> "On the other hand, screens tire our eyes"',
          '"Less students sleep eight hours" -> "Fewer students sleep eight hours"',
        ],
        pronunciationWords: ['nevertheless', 'consequently', 'wellbeing'],
      },
      {
        id: 'u8-l5',
        unitId: 'u8',
        orderIndex: 5,
        title: 'Unit 8 Fluency & Structured Debate Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Capstone Debate & Peer Feedback Showcase — School Auditorium, Lahore',
        targetLanguageFocus:
          'Delivering an independent 2–3 minute balanced argument, responding calmly to a counter-argument, and closing with an empathetic reflection.',
        l1TrapsFocus: [
          '"According to my opinion" -> "In my opinion"',
          '"Let us discuss on wellbeing" -> "Let us discuss wellbeing"',
        ],
        pronunciationWords: ['perspective', 'counterargument', 'empathetic'],
      },
    ],
  },
];

export const ALL_BLUEPRINT_LESSONS: LessonBlueprint[] =
  CURRICULUM_BLUEPRINT.flatMap((unit) => unit.lessons);
