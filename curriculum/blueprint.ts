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
  lessons: LessonBlueprint[];
}

export const PARTNER_SCHOOL_SEED = {
  code: 'LHR-094',
  name: 'Model Secondary School, Lahore',
  city: 'Lahore',
  sharedLabTimeoutSec: 600,
} as const;

/**
 * Unified curriculum blueprint (24 open-access units across 4 proficiency stages,
 * 6 units per stage x 7 Four-Strands lessons = 168 rich lessons & 360 vocab items).
 * Preserves all existing unit IDs/metadata and the verified flagship `u1-l1` lesson.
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
    speakingTargetMin: 56,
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
      {
        word: 'paraphrase',
        ipa: '/ˈpær.ə.freɪz/',
        urdu: 'اپنے الفاظ میں دہرانا',
        ex: 'Before adding your suggestion, paraphrase your partner’s main point clearly.',
      },
      {
        word: 'teammate',
        ipa: '/ˈtiːm.meɪt/',
        urdu: 'ساتھی / ٹیم کا رکن',
        ex: 'Every teammate helped prepare labels for our Faisalabad science fair booth.',
      },
      {
        word: 'exhibition',
        ipa: '/ˌek.sɪˈbɪʃ.ən/',
        urdu: 'نمائش',
        ex: 'Our class built a working solar model for the annual school science exhibition.',
      },
      {
        word: 'progress',
        ipa: '/ˈprəʊ.ɡres/',
        urdu: 'پیش رفت',
        ex: 'Hamza shared a brief progress update with our computer lab teacher in Multan.',
      },
      {
        word: 'take turns',
        ipa: '/teɪk tɜːnz/',
        urdu: 'باری باری بولنا',
        ex: 'Taking turns politely gives quieter classmates space to share fresh ideas.',
      },
      {
        word: 'build on',
        ipa: '/bɪld ɒn/',
        urdu: 'خیال کو آگے بڑھانا',
        ex: 'Building on Ayesha’s suggestion, could we add two real measurements to our poster?',
      },
      {
        word: 'divide tasks',
        ipa: '/dɪˈvaɪd tɑːsks/',
        urdu: 'کام تقسیم کرنا',
        ex: 'If we divide tasks fairly today, our group will finish the booth before Friday.',
      },
      {
        word: 'on the same page',
        ipa: '/ɒn ðə seɪm peɪdʒ/',
        urdu: 'متفق / ہم خیال',
        ex: 'A quick summary keeps every group member on the same page before rehearsals.',
      },
      {
        word: 'compromise',
        ipa: '/ˈkɒm.prə.maɪz/',
        urdu: 'باہمی رضامندی / درمیانی راستہ',
        ex: 'Our poster club reached a fair compromise that combined both design ideas.',
      },
      {
        word: 'encourage',
        ipa: '/ɪnˈkʌr.ɪdʒ/',
        urdu: 'حوصلہ افزائی کرنا',
        ex: 'Good teammates encourage quieter classmates to share their ideas aloud.',
      },
      {
        word: 'follow up',
        ipa: '/ˈfɒl.əʊ ʌp/',
        urdu: 'دوبارہ رابطہ یا جائزہ لینا',
        ex: 'Let us follow up after break to check whether our display charts are ready.',
      },
      {
        word: 'sum up',
        ipa: '/sʌm ʌp/',
        urdu: 'خلاصہ بیان کرنا',
        ex: 'Could you sum up our three teamwork goals before the teacher arrives?',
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
        pronunciationWords: ['paraphrase', 'teammate', 'politely'],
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
        pronunciationWords: ['exhibition', 'materials', 'divide'],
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
        pronunciationWords: ['progress', 'schedule', 'summary'],
      },
      {
        id: 'u1-l5',
        unitId: 'u1',
        orderIndex: 5,
        title: 'Polite Disagreement & Encouraging Quieter Teammates',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Pragmatics, Polite Disagreement & Inclusive Turn-Taking',
        pakistaniContext: 'School Poster Club — Activity Room, Quetta',
        targetLanguageFocus:
          'Contrasting blunt rejections with respectful partial agreement ("I see your point about ______, and could we also try ______?") and inviting quieter peers.',
        l1TrapsFocus: [
          '"I am agree with you" -> "I agree with you"',
          '"Listen my point" -> "Please listen to my point"',
        ],
        pronunciationWords: ['compromise', 'encourage', 'disagree'],
      },
      {
        id: 'u1-l6',
        unitId: 'u1',
        orderIndex: 6,
        title: 'Role-Play: Solving a Last-Minute Presentation Hiccup',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Classroom Projector & Chart Setup — Assembly Block, Peshawar',
        targetLanguageFocus:
          'Reassigning tasks calmly under time pressure using "divide tasks", "follow up", "sum up", and "on the same page".',
        l1TrapsFocus: [
          '"Don’t take tension" -> "Stay calm, we can handle this"',
          '"Who will do starting?" -> "Who will introduce our topic first?"',
        ],
        pronunciationWords: ['projector', 'rehearse', 'solution'],
      },
      {
        id: 'u1-l7',
        unitId: 'u1',
        orderIndex: 7,
        title: 'Unit 1 Speaking & Teamwork Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Inter-House Teamwork Showcase — School Assembly Hall, Lahore',
        targetLanguageFocus:
          'Delivering a calm 2-minute reflection combining paraphrasing, polite disagreement, compromise, and Unit 1 vocabulary accurately.',
        l1TrapsFocus: [
          '"more better teamwork" -> "much better teamwork"',
          '"listening our partner" -> "listening to our partner"',
        ],
        pronunciationWords: ['collaborate', 'compromise', 'encourage'],
      },
    ],
  },
  {
    id: 'u9',
    orderIndex: 2,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Daily Routines, Time & Polite Requests',
    focusSkills: 'Speaking, Listening & Everyday Politeness',
    summary:
      'Describe your school-day routine with clear time expressions and make polite classroom requests naturally.',
    whyItMatters:
      'Talking smoothly about daily habits and making polite requests is the foundation of everyday English fluency.',
    speakingTargetMin: 56,
    objectives: [
      'Describe morning, school, and evening routines using accurate present-simple verbs and time phrases.',
      'Make and respond to polite requests using "Could you...", "May I...", and "Would you mind...".',
      'Speak clearly for 2 minutes comparing your weekday and weekend study routines.',
    ],
    vocab: [
      {
        word: 'routine',
        ipa: '/ruːˈtiːn/',
        urdu: 'معمول',
        ex: 'A steady study routine helps Bilal finish homework before dinner.',
      },
      {
        word: 'punctual',
        ipa: '/ˈpʌŋk.tʃu.əl/',
        urdu: 'وقت کا پابند',
        ex: 'Being punctual for morning assembly shows respect for teachers and classmates.',
      },
      {
        word: 'schedule',
        ipa: '/ˈʃed.juːl/',
        urdu: 'نظام الاوقات',
        ex: 'Our science lab schedule is posted beside the classroom noticeboard.',
      },
      {
        word: 'courteous',
        ipa: '/ˈkɜː.ti.əs/',
        urdu: 'شائستہ',
        ex: 'Using "please" and "excuse me" makes every classroom request more courteous.',
      },
      {
        word: 'borrow',
        ipa: '/ˈbɒr.əʊ/',
        urdu: 'ادھار لینا',
        ex: 'May I borrow your geometry compass for the next ten minutes?',
      },
      {
        word: 'lend',
        ipa: '/lend/',
        urdu: 'ادھار دینا',
        ex: 'Could you lend me a blue pen until the end of the quiz?',
      },
      {
        word: 'manage time',
        ipa: '/ˈmæn.ɪdʒ taɪm/',
        urdu: 'وقت کا درست استعمال کرنا',
        ex: 'Writing a short checklist helps students manage time during exam weeks.',
      },
      {
        word: 'take a break',
        ipa: '/teɪk ə breɪk/',
        urdu: 'تھوڑا آرام کرنا',
        ex: 'We take a break in the shaded courtyard after third period.',
      },
      {
        word: 'run late',
        ipa: '/rʌn leɪt/',
        urdu: 'دیر ہو جانا',
        ex: 'If the school van runs late in rain, we inform the homeroom teacher politely.',
      },
      {
        word: 'on time',
        ipa: '/ɒn taɪm/',
        urdu: 'عین وقت پر',
        ex: 'Every group submitted its English reading log on time.',
      },
      {
        word: 'excuse me',
        ipa: '/ɪkˈskjuːz miː/',
        urdu: 'معاف کیجیے',
        ex: 'Excuse me, Miss Sana, could you repeat the page number please?',
      },
      {
        word: 'prioritize',
        ipa: '/praɪˈɒr.ɪ.taɪz/',
        urdu: 'ترجیح دینا',
        ex: 'We prioritize our hardest math problems before taking an evening break.',
      },
      {
        word: 'appointment',
        ipa: '/əˈpɔɪnt.mənt/',
        urdu: 'طے شدہ ملاقات / وقت',
        ex: 'Please book a short appointment with the lab coordinator before Friday.',
      },
      {
        word: 'in advance',
        ipa: '/ɪn ədˈvɑːns/',
        urdu: 'پہلے سے / پیشگی',
        ex: 'Informing your teacher in advance shows maturity and respect.',
      },
      {
        word: 'catch up',
        ipa: '/kætʃ ʌp/',
        urdu: 'پچھلا کام پورا کرنا',
        ex: 'After missing Tuesday class, Bilal stayed twenty minutes to catch up on notes.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u9-l1',
        unitId: 'u9',
        orderIndex: 1,
        title: 'Describing Your School-Day Routine Clearly',
        lessonType: 'standard',
        totalMin: 12,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Morning Homeroom Routine Exchange — Boys & Girls Campus, Lahore',
        targetLanguageFocus:
          'Using present simple with frequency adverbs ("usually", "always", "rarely") and crisp time phrases ("at half past seven", "before lunch").',
        l1TrapsFocus: [
          '"at 7 o’clock in the morning time" -> "at 7 o’clock in the morning"',
          '"I am waking up at six every day" -> "I wake up at six every day"',
        ],
        pronunciationWords: ['routine', 'punctual', 'schedule'],
      },
      {
        id: 'u9-l2',
        unitId: 'u9',
        orderIndex: 2,
        title: 'Asking for Help & Borrowing Items Politely',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Sharing Lab Equipment & Stationery — Classroom Desk Row, Faisalabad',
        targetLanguageFocus:
          'Distinguishing "borrow" vs. "lend" and softening blunt imperatives into polite modals ("Could you lend me...", "May I borrow...").',
        l1TrapsFocus: [
          '"Give me your ruler" (blunt command) -> "Could I please borrow your ruler?"',
          '"Can you borrow me a pen?" -> "Can you lend me a pen?"',
        ],
        pronunciationWords: ['courteous', 'borrow', 'excuse'],
      },
      {
        id: 'u9-l3',
        unitId: 'u9',
        orderIndex: 3,
        title: 'Role-Play: Arriving Late & Rescheduling Study Time',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Explaining a Rain-Delayed School Bus & Planning After-School Practice — School Corridor, Karachi',
        targetLanguageFocus:
          'Apologizing politely for running late, stating exact times accurately, and agreeing on a clear afternoon study slot.',
        l1TrapsFocus: [
          '"What is the time in your watch?" -> "What time is it by your watch?"',
          '"I came late because traffic" -> "I arrived late because of the traffic"',
        ],
        pronunciationWords: ['apologize', 'traffic', 'afternoon'],
      },
      {
        id: 'u9-l4',
        unitId: 'u9',
        orderIndex: 4,
        title: 'Comparing Weekday & Weekend Routines',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Weekly Study-Planner Workshop — School Library, Multan',
        targetLanguageFocus:
          'Linking daily sequence words ("first", "afterward", "finally") to speak and write a well-paced routine paragraph.',
        l1TrapsFocus: [
          '"In Sunday I visit my grandparents" -> "On Sunday I visit my grandparents"',
          '"She go to coaching at four" -> "She goes to study club at four"',
        ],
        pronunciationWords: ['evening', 'manage', 'weekend'],
      },
      {
        id: 'u9-l5',
        unitId: 'u9',
        orderIndex: 5,
        title: 'Polite Tone & Register: Peers, Teachers & Elders',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Social Register, Polite Requests & Respectful Modals',
        pakistaniContext: 'School Staffroom & Library Desk, Islamabad',
        targetLanguageFocus:
          'Matching request politeness to social relationship ("Can I borrow..." with a peer vs. "Excuse me, Madam, may I request..." with a teacher).',
        l1TrapsFocus: [
          '"I want two days leave" -> "May I request two days’ leave?"',
          '"Tell me the time" -> "Could you please tell me the time?"',
        ],
        pronunciationWords: ['appointment', 'advance', 'request'],
      },
      {
        id: 'u9-l6',
        unitId: 'u9',
        orderIndex: 6,
        title: 'Role-Play: Rearranging a Busy Study & Sports Afternoon',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'School Canteen Table, Gujranwala',
        targetLanguageFocus:
          'Negotiating a balanced afternoon timetable using "prioritize", "catch up", "manage time", and "take a break".',
        l1TrapsFocus: [
          '"I am having test tomorrow" -> "I have a test tomorrow"',
          '"Prepone the study session" -> "Move our study session earlier"',
        ],
        pronunciationWords: ['prioritize', 'balance', 'revision'],
      },
      {
        id: 'u9-l7',
        unitId: 'u9',
        orderIndex: 7,
        title: 'Unit 2 Daily Routines & Polite Requests Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Student Time-Management Sharing Circle — Activity Hall, Rawalpindi',
        targetLanguageFocus:
          'Presenting a fluent 2-minute overview of a balanced school day while weaving in polite requests and Unit 2 vocabulary naturally.',
        l1TrapsFocus: [
          '"Every days I read for twenty minutes" -> "Every day I read for twenty minutes"',
          '"Please open the light" -> "Please turn on the light"',
        ],
        pronunciationWords: ['punctual', 'courteous', 'prioritize'],
      },
    ],
  },
  {
    id: 'u10',
    orderIndex: 3,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Describing People, Family & Community Helpers',
    focusSkills: 'Speaking, Descriptive Vocabulary & Listening',
    summary:
      'Introduce family members, teachers, and neighbourhood helpers with warm personality words and accurate details.',
    whyItMatters:
      'Knowing how to describe people respectfully helps you introduce friends, appreciate mentors, and speak warmly in any conversation.',
    speakingTargetMin: 56,
    objectives: [
      'Describe a person’s appearance, daily role, and character traits using clear adjectives.',
      'Explain how family members and community helpers support local neighbourhoods.',
      'Deliver a confident 2-minute spoken tribute about someone you admire.',
    ],
    vocab: [
      {
        word: 'dependable',
        ipa: '/dɪˈpen.də.bəl/',
        urdu: 'قابلِ بھروسا',
        ex: 'Uncle Rashid, our school librarian, is dependable and always helps us find books.',
      },
      {
        word: 'generous',
        ipa: '/ˈdʒen.ər.əs/',
        urdu: 'سخی / فیاض',
        ex: 'Our neighbour is generous with her time and tutors younger children.',
      },
      {
        word: 'patient',
        ipa: '/ˈpeɪ.ʃənt/',
        urdu: 'صابر / تحمل مزاج',
        ex: 'A patient teacher explains a tricky grammar rule calmly until everyone understands.',
      },
      {
        word: 'cheerful',
        ipa: '/ˈtʃɪə.fəl/',
        urdu: 'خوش مزاج',
        ex: 'Her cheerful greeting makes every morning assembly brighter.',
      },
      {
        word: 'dedicated',
        ipa: '/ˈded.ɪ.keɪ.tɪd/',
        urdu: 'لگن والا / وقف شدہ',
        ex: 'Dedicated nurses at our local clinic care for dozens of families each day.',
      },
      {
        word: 'mentor',
        ipa: '/ˈmen.tɔːr/',
        urdu: 'رہنما / سرپرست',
        ex: 'My older sister acts as a mentor whenever I prepare for a class speech.',
      },
      {
        word: 'neighbourhood',
        ipa: '/ˈneɪ.bə.hʊd/',
        urdu: 'محلہ / پڑوس',
        ex: 'Volunteers across our neighbourhood planted neem trees along the main lane.',
      },
      {
        word: 'soft-spoken',
        ipa: '/ˌsɒftˈspəʊ.kən/',
        urdu: 'نرم گو',
        ex: 'Our science lab technician is soft-spoken yet firm about safety goggles.',
      },
      {
        word: 'look up to',
        ipa: '/lʊk ʌp tuː/',
        urdu: 'قدر کرنا / مثالی ماننا',
        ex: 'Many younger students look up to the school cricket captain for his fair play.',
      },
      {
        word: 'lend a hand',
        ipa: '/lend ə hænd/',
        urdu: 'مدد کرنا',
        ex: 'Classmates quickly lend a hand whenever someone carries heavy lab models.',
      },
      {
        word: 'hardworking',
        ipa: '/ˌhɑːdˈwɜː.kɪŋ/',
        urdu: 'محنتی',
        ex: 'Hardworking shopkeepers open early every morning to serve our street.',
      },
      {
        word: 'thoughtful',
        ipa: '/ˈθɔːt.fəl/',
        urdu: 'خیال رکھنے والا',
        ex: 'Our thoughtful school librarian saves extra reference books for exam week.',
      },
      {
        word: 'compassionate',
        ipa: '/kəmˈpæʃ.ən.ət/',
        urdu: 'ہمدرد / شفیق',
        ex: 'The compassionate clinic nurse speaks calmly to nervous younger patients.',
      },
      {
        word: 'role model',
        ipa: '/ˈrəʊl ˌmɒd.əl/',
        urdu: 'مثالی شخصیت',
        ex: 'My science teacher is a true role model because she treats every student fairly.',
      },
      {
        word: 'count on',
        ipa: '/kaʊnt ɒn/',
        urdu: 'بھروسہ کرنا',
        ex: 'Every family on our street knows they can count on Uncle Salim for help.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u10-l1',
        unitId: 'u10',
        orderIndex: 1,
        title: 'Introducing Family Members & Close Friends',
        lessonType: 'standard',
        totalMin: 12,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'New-Term Partner Introductions — Classroom Circle, Islamabad',
        targetLanguageFocus:
          'Combining appearance, role, and personality adjectives smoothly with "is", "has", and "works as a...".',
        l1TrapsFocus: [
          '"He is my cousin brother" -> "He is my cousin"',
          '"She is my real sister" -> "She is my sister / older sister"',
        ],
        pronunciationWords: ['cheerful', 'generous', 'patient'],
      },
      {
        id: 'u10-l2',
        unitId: 'u10',
        orderIndex: 2,
        title: 'Describing Personality & Habits Accurately',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Appreciating Teachers & Lab Staff on Teachers’ Day — Staff Courtyard, Peshawar',
        targetLanguageFocus:
          'Supporting every personality adjective with a concrete example ("She is patient because she always...").',
        l1TrapsFocus: [
          '"My uncle is a doctor by profession" (redundant) -> "My uncle is a doctor"',
          '"He is having a kind heart" -> "He has a kind heart"',
        ],
        pronunciationWords: ['dependable', 'dedicated', 'mentor'],
      },
      {
        id: 'u10-l3',
        unitId: 'u10',
        orderIndex: 3,
        title: 'Role-Play: Interviewing a Local Community Helper',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'School Newsletter Interview With a Community Clinic Nurse & Rescue Volunteer — Quetta',
        targetLanguageFocus:
          'Greeting a guest respectfully, asking warm follow-up questions about their daily work, and summarizing what makes them inspiring.',
        l1TrapsFocus: [
          '"What is your good name?" -> "May I ask your name? / Could you introduce yourself?"',
          '"Since how many years you work here?" -> "How long have you worked here?"',
        ],
        pronunciationWords: ['neighbourhood', 'volunteer', 'community'],
      },
      {
        id: 'u10-l4',
        unitId: 'u10',
        orderIndex: 4,
        title: 'Writing & Sharing a Short Portrait of Someone You Admire',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Community Heroes Wall Exhibit — School Library, Hyderabad',
        targetLanguageFocus:
          'Organizing a descriptive profile (Who they are -> Two character traits with examples -> Why I look up to them).',
        l1TrapsFocus: [
          '"He is very much hardworking" -> "He is very hardworking"',
          '"She always helps to everyone" -> "She always helps everyone"',
        ],
        pronunciationWords: ['hardworking', 'respectful', 'admire'],
      },
      {
        id: 'u10-l5',
        unitId: 'u10',
        orderIndex: 5,
        title: 'Expressing Specific Appreciation & Thanking Helpers',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Warm Pragmatics, Gratitude & Character Collocations',
        pakistaniContext: 'School Library & Community Clinic Visit, Bahawalpur',
        targetLanguageFocus:
          'Backing warm compliments with specific real actions using "thoughtful", "compassionate", "count on", and "lend a hand".',
        l1TrapsFocus: [
          '"Thank you for your cooperations" -> "Thank you for your support and patience"',
          '"She is very nice nature" -> "She has a very kind and patient nature"',
        ],
        pronunciationWords: ['thoughtful', 'compassionate', 'appreciate'],
      },
      {
        id: 'u10-l6',
        unitId: 'u10',
        orderIndex: 6,
        title: 'Role-Play: Welcoming a New Neighbour to Your Street',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Residential Courtyard, Hyderabad',
        targetLanguageFocus:
          'Warmly introducing helpful neighbours and local shopkeepers using "neighbourhood", "dependable", "role model", and "cheerful".',
        l1TrapsFocus: [
          '"Where are you putting up?" -> "Which street did your family move from?"',
          '"He is my real brother" -> "He is my older brother"',
        ],
        pronunciationWords: ['courtyard', 'welcome', 'neighbour'],
      },
      {
        id: 'u10-l7',
        unitId: 'u10',
        orderIndex: 7,
        title: 'Unit 3 People & Community Helpers Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Community Gratitude Assembly — School Auditorium, Sialkot',
        targetLanguageFocus:
          'Delivering a warm 2-minute spoken portrait using accurate articles, descriptive collocations, and concrete appreciation examples.',
        l1TrapsFocus: [
          '"She is elder than me" -> "She is older than me"',
          '"Everyone respect our librarian" -> "Everyone respects our librarian"',
        ],
        pronunciationWords: ['dependable', 'compassionate', 'thoughtful'],
      },
    ],
  },
  {
    id: 'u11',
    orderIndex: 4,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Asking Questions & Navigating School Life',
    focusSkills: 'Speaking, Question Forms & Practical Listening',
    summary:
      'Form clear Wh- and Yes/No questions, ask for directions around campus, and get help at school offices or libraries.',
    whyItMatters:
      'Accurate question structure removes hesitation whenever you need information in class, libraries, or new places.',
    speakingTargetMin: 56,
    objectives: [
      'Form accurate Yes/No and Wh- questions with correct auxiliary word order ("do", "does", "is", "can").',
      'Give and follow step-by-step campus directions using clear location phrases.',
      'Handle practical school conversations at the library desk, canteen, and admin office calmly.',
    ],
    vocab: [
      {
        word: 'corridor',
        ipa: '/ˈkɒr.ɪ.dɔːr/',
        urdu: 'راہداری / برآمدہ',
        ex: 'Walk straight down the main corridor to reach the computer lab.',
      },
      {
        word: 'noticeboard',
        ipa: '/ˈnəʊ.tɪs.bɔːd/',
        urdu: 'نوٹس بورڈ',
        ex: 'The updated library hours are pinned on the entrance noticeboard.',
      },
      {
        word: 'inquire',
        ipa: '/ɪnˈkwaɪər/',
        urdu: 'معلومات حاصل کرنا',
        ex: 'Students can inquire at the front office about science club registration.',
      },
      {
        word: 'opposite',
        ipa: '/ˈɒp.ə.zɪt/',
        urdu: 'سامنے',
        ex: 'The chemistry lab is directly opposite the school courtyard.',
      },
      {
        word: 'adjacent',
        ipa: '/əˈdʒeɪ.sənt/',
        urdu: 'ملحقہ / برابر میں',
        ex: 'The reading room is adjacent to the main staircase.',
      },
      {
        word: 'landmark',
        ipa: '/ˈlænd.mɑːk/',
        urdu: 'نمایاں نشان',
        ex: 'The tall banyan tree serves as an easy landmark near the gate.',
      },
      {
        word: 'register',
        ipa: '/ˈredʒ.ɪ.stər/',
        urdu: 'اندراج کروانا',
        ex: 'Where do new students register for the debating society?',
      },
      {
        word: 'straight ahead',
        ipa: '/streɪt əˈhed/',
        urdu: 'بالکل سیدھے آگے',
        ex: 'Go straight ahead past the water cooler, then turn left.',
      },
      {
        word: 'double-check',
        ipa: '/ˌdʌb.əlˈtʃek/',
        urdu: 'دوبارہ تصدیق کرنا',
        ex: 'Let us double-check the room number before the seminar starts.',
      },
      {
        word: 'sign up',
        ipa: '/saɪn ʌp/',
        urdu: 'نام درج کروانا',
        ex: 'How can I sign up for the weekend robotics workshop?',
      },
      {
        word: 'campus',
        ipa: '/ˈkæm.pəs/',
        urdu: 'اسکول کا احاطہ',
        ex: 'Senior prefects welcomed new learners with a guided tour of the campus.',
      },
      {
        word: 'reception',
        ipa: '/rɪˈsep.ʃən/',
        urdu: 'استقبالیہ دفتر',
        ex: 'Visitors sign the guest register at the school reception near the main gate.',
      },
      {
        word: 'deadline',
        ipa: '/ˈded.laɪn/',
        urdu: 'آخری تاریخ',
        ex: 'Could you confirm whether the science club registration deadline is Thursday?',
      },
      {
        word: 'confirm',
        ipa: '/kənˈfɜːm/',
        urdu: 'تصدیق کرنا',
        ex: 'Always confirm the room number aloud before guiding visitors upstairs.',
      },
      {
        word: 'point out',
        ipa: '/pɔɪnt aʊt/',
        urdu: 'نشاندہی کرنا',
        ex: 'The student guide will point out each exhibition hall along the courtyard.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u11-l1',
        unitId: 'u11',
        orderIndex: 1,
        title: 'Asking Clear Wh- & Yes/No Questions',
        lessonType: 'standard',
        totalMin: 12,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Joining an After-School Science & Reading Club — School Noticeboard, Karachi',
        targetLanguageFocus:
          'Placing auxiliary verbs before the subject ("Where does the club meet?", "Do we need a notebook?") with natural rising/falling intonation.',
        l1TrapsFocus: [
          '"Where the library is?" -> "Where is the library?"',
          '"When the assembly starts?" -> "When does the assembly start?"',
        ],
        pronunciationWords: ['inquire', 'noticeboard', 'register'],
      },
      {
        id: 'u11-l2',
        unitId: 'u11',
        orderIndex: 2,
        title: 'Giving & Following Campus Directions Clearly',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Guiding Visiting Parents on Open-House Morning — Main Gate & Courtyard, Lahore',
        targetLanguageFocus:
          'Combining sequence verbs ("walk past", "turn left at") with precise prepositions ("opposite", "next to", "on the first floor").',
        l1TrapsFocus: [
          '"Go straight and take left side" -> "Go straight ahead and turn left"',
          '"It is back side of the hall" -> "It is behind the hall"',
        ],
        pronunciationWords: ['corridor', 'opposite', 'adjacent'],
      },
      {
        id: 'u11-l3',
        unitId: 'u11',
        orderIndex: 3,
        title: 'Role-Play: Getting Help at the School Library & Office',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Issuing a Library Card & Asking About Club Timings — School Library Desk, Islamabad',
        targetLanguageFocus:
          'Opening with polite indirect questions ("Could you tell me where..."), confirming details aloud, and thanking staff clearly.',
        l1TrapsFocus: [
          '"Could you tell me where is the form?" -> "Could you tell me where the form is?"',
          '"How much books can I issue?" -> "How many books can I borrow?"',
        ],
        pronunciationWords: ['campus', 'library', 'borrow'],
      },
      {
        id: 'u11-l4',
        unitId: 'u11',
        orderIndex: 4,
        title: 'Writing a Helpful New-Student Campus Guide',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Creating a Welcome Orientation Card for New Classmates — Activity Room, Rawalpindi',
        targetLanguageFocus:
          'Explaining three key school locations and helpful FAQ answers clearly in both spoken walkthroughs and structured paragraphs.',
        l1TrapsFocus: [
          '"You can ask from the prefect" -> "You can ask the prefect"',
          '"In the second floor is the lab" -> "The lab is on the second floor"',
        ],
        pronunciationWords: ['landmark', 'staircase', 'orientation'],
      },
      {
        id: 'u11-l5',
        unitId: 'u11',
        orderIndex: 5,
        title: 'Polite Indirect Questions & Confirming Deadlines',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Indirect Question Word Order & Polite Register',
        pakistaniContext: 'Science Club Registration Desk, Sialkot',
        targetLanguageFocus:
          'Mastering statement word order inside polite indirect questions ("Could you tell me when the deadline is?") using "reception", "deadline", "confirm", and "double-check".',
        l1TrapsFocus: [
          '"Do you know where is the reception?" -> "Do you know where the reception is?"',
          '"What is the last date of form?" -> "When is the registration deadline?"',
        ],
        pronunciationWords: ['reception', 'deadline', 'confirm'],
      },
      {
        id: 'u11-l6',
        unitId: 'u11',
        orderIndex: 6,
        title: 'Role-Play: Guiding Visitors on Annual Exhibition Day',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Main Campus Gate & Science Block, Sargodha',
        targetLanguageFocus:
          'Giving live step-by-step campus wayfinding and landmark confirmations using "straight ahead", "opposite", "point out", and "landmark".',
        l1TrapsFocus: [
          '"Go straight and turn from left side" -> "Walk straight ahead and turn left at the library"',
          '"You will reach on the hall" -> "You will reach the main hall"',
        ],
        pronunciationWords: ['auditorium', 'exhibition', 'straight'],
      },
      {
        id: 'u11-l7',
        unitId: 'u11',
        orderIndex: 7,
        title: 'Unit 4 Navigating School Life Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Campus Ambassador Welcome Walkthrough — Main Courtyard, Multan',
        targetLanguageFocus:
          'Asking accurate direct and indirect questions, confirming deadlines, and giving clear step-by-step campus directions during a 2-minute spoken guide.',
        l1TrapsFocus: [
          '"Why you are going to the lab?" -> "Why are you going to the lab?"',
          '"Walk till the end and turn right side" -> "Walk to the end and turn right"',
        ],
        pronunciationWords: ['reception', 'deadline', 'opposite'],
      },
    ],
  },
  {
    id: 'u21',
    orderIndex: 5,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Health, Clinic Visits & Everyday Emergencies',
    focusSkills: 'Everyday Health & Functional Speaking',
    summary:
      'Describe symptoms clearly at a school clinic or family doctor, check pharmacy dosage instructions, and report minor injuries calmly.',
    whyItMatters:
      'Clear health and safety English helps you explain how you feel, understand instructions accurately, and help classmates stay calm during everyday emergencies.',
    speakingTargetMin: 56,
    objectives: [
      'Describe common symptoms and how long they have lasted using accurate present simple and present perfect ("I have a headache", "since last night").',
      'Ask clear pharmacy, clinic-reception, and first-aid questions using polite modals ("Could you confirm...", "Should I take...").',
      'Speak clearly and calmly for 2 minutes to report an injury, write a polite sick-leave note, or check in on an unwell classmate.',
    ],
    vocab: [
      {
        word: 'symptom',
        ipa: '/ˈsɪmp.təm/',
        urdu: 'علامت',
        ex: 'Please tell the school nurse every symptom you noticed this morning.',
      },
      {
        word: 'appointment',
        ipa: '/əˈpɔɪnt.mənt/',
        urdu: 'طے شدہ ملاقات / وقت',
        ex: 'My mother booked an afternoon clinic appointment in Islamabad for Thursday.',
      },
      {
        word: 'prescription',
        ipa: '/prɪˈskrɪp.ʃən/',
        urdu: 'ڈاکٹر کا نسخہ',
        ex: 'Bring the doctor’s written prescription when you visit the neighbourhood pharmacy.',
      },
      {
        word: 'pharmacy',
        ipa: '/ˈfɑː.mə.si/',
        urdu: 'دواخانہ / میڈیکل اسٹور',
        ex: 'The pharmacist at our Rawalpindi pharmacy explained when to take each syrup spoon.',
      },
      {
        word: 'dizzy',
        ipa: '/ˈdɪz.i/',
        urdu: 'چکر آنا',
        ex: 'Sit in the shade and drink water right away if you feel dizzy after assembly.',
      },
      {
        word: 'fever',
        ipa: '/ˈfiː.vər/',
        urdu: 'بخار',
        ex: 'Bilal has had a mild fever since last night, so he rested at home today.',
      },
      {
        word: 'recover',
        ipa: '/rɪˈkʌv.ər/',
        urdu: 'صحت یاب ہونا',
        ex: 'Drinking warm fluids and sleeping early will help you recover quickly.',
      },
      {
        word: 'first aid',
        ipa: '/ˌfɜːst ˈeɪd/',
        urdu: 'ابتدائی طبی امداد',
        ex: 'Every house captain knows where the campus first aid kit is stored.',
      },
      {
        word: 'sore throat',
        ipa: '/ˌsɔː ˈθrəʊt/',
        urdu: 'گلا خراب ہونا',
        ex: 'Ayesha spoke softly in class because she woke up with a sore throat.',
      },
      {
        word: 'rest up',
        ipa: '/rest ʌp/',
        urdu: 'مکمل آرام کرنا',
        ex: 'The clinic nurse advised Usman to rest up at home for two full days.',
      },
      {
        word: 'check in on',
        ipa: '/tʃek ɪn ɒn/',
        urdu: 'خیریت دریافت کرنا',
        ex: 'Our group called after school to check in on Sara and share today’s notes.',
      },
      {
        word: 'bandage',
        ipa: '/ˈbæn.dɪdʒ/',
        urdu: 'پٹی',
        ex: 'The sports coach cleaned the scraped knee gently and wrapped a clean bandage around it.',
      },
      {
        word: 'allergic',
        ipa: '/əˈlɜː.dʒɪk/',
        urdu: 'حساس / الرجی ہونا',
        ex: 'Always inform the doctor if you are allergic to dust or any medicine.',
      },
      {
        word: 'dosage',
        ipa: '/ˈdəʊ.sɪdʒ/',
        urdu: 'دوا کی خوراک / مقدار',
        ex: 'Read the printed label twice so you follow the exact dosage safely.',
      },
      {
        word: 'stay calm',
        ipa: '/steɪ kɑːm/',
        urdu: 'پُرسکون رہنا',
        ex: 'When someone trips in the corridor, the first rule is to stay calm and call a teacher.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u21-l1',
        unitId: 'u21',
        orderIndex: 1,
        title: 'Describing Common Symptoms Clearly at the School Clinic',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 7,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext: 'School Dispensary, Lahore',
        targetLanguageFocus:
          'Naming symptoms accurately with "I have a..." / "I feel..." and stating duration cleanly with "since" and "for".',
        l1TrapsFocus: [
          '"Pain is happening in my head" -> "I have a headache"',
          '"I am having fever from night" -> "I have had a fever since last night"',
        ],
        pronunciationWords: ['symptom', 'fever', 'dizzy'],
      },
      {
        id: 'u21-l2',
        unitId: 'u21',
        orderIndex: 2,
        title: 'Understanding Dosage Instructions & Asking Pharmacy Questions',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext: 'Neighbourhood Pharmacy, Rawalpindi',
        targetLanguageFocus:
          'Checking medicine frequency, meal timing, and allergies clearly using "twice a day", "after meals", and "Could you confirm...".',
        l1TrapsFocus: [
          '"Take two-two tablets" -> "Take two tablets twice a day after meals"',
          '"How much dose I should eat?" -> "What is the right dosage, and should I take it after meals?"',
        ],
        pronunciationWords: ['pharmacy', 'prescription', 'dosage'],
      },
      {
        id: 'u21-l3',
        unitId: 'u21',
        orderIndex: 3,
        title: 'Role-Play: Explaining an Injury & Getting First Aid on the Field',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext: 'School Sports Ground & First-Aid Room, Faisalabad',
        targetLanguageFocus:
          'Explaining what happened in crisp simple past, locating the injury accurately, and requesting ice or a clean bandage calmly.',
        l1TrapsFocus: [
          '"My leg got bend during running" -> "I twisted my ankle while running"',
          '"Put one bandage on my knee fast" -> "Could you please check my knee and wrap a clean bandage?"',
        ],
        pronunciationWords: ['bandage', 'injury', 'sprain'],
      },
      {
        id: 'u21-l4',
        unitId: 'u21',
        orderIndex: 4,
        title: 'Writing a Polite Sick-Leave Note & Checking In on a Classmate',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext: 'Classroom & Evening Phone Call, Multan',
        targetLanguageFocus:
          'Composing a polite sick-leave message to a teacher and calling an absent classmate warmly to check in and share homework.',
        l1TrapsFocus: [
          '"Kindly grant me leave because I am suffering from sore throat since yesterday" -> "I have had a sore throat since yesterday, so may I request one day of sick leave?"',
          '"Get well fastly and come school" -> "Please rest up and recover soon — I will share today’s class notes with you"',
        ],
        pronunciationWords: ['recover', 'absent', 'throat'],
      },
      {
        id: 'u21-l5',
        unitId: 'u21',
        orderIndex: 5,
        title: 'Booking or Rescheduling a Family Clinic Appointment Politely',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Pragmatics, Telephone Politeness & Clear Scheduling',
        pakistaniContext: 'Family Clinic Reception, Islamabad',
        targetLanguageFocus:
          'Requesting, confirming, and politely rescheduling a clinic slot while mentioning any known allergies clearly.',
        l1TrapsFocus: [
          '"Give me doctor time at five" -> "Could I book an appointment with Dr. Malik around five o’clock?"',
          '"I have allergy from pollen" -> "I am allergic to pollen"',
        ],
        pronunciationWords: ['appointment', 'allergic', 'clinic'],
      },
      {
        id: 'u21-l6',
        unitId: 'u21',
        orderIndex: 6,
        title: 'Role-Play: Reporting an Everyday Campus Emergency Calmly',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Science Block Corridor, Peshawar',
        targetLanguageFocus:
          'Giving exact location, clear facts, and immediate help needed under time pressure while staying calm and clear.',
        l1TrapsFocus: [
          '"Come quick, problem happened outside!" -> "Please come to the Science Block corridor — a student feels dizzy and needs first aid."',
          '"Don’t panic everyone, sit here" -> "Let us stay calm, give him space, and bring cool water right away."',
        ],
        pronunciationWords: ['emergency', 'stretcher', 'calm'],
      },
      {
        id: 'u21-l7',
        unitId: 'u21',
        orderIndex: 7,
        title: 'Unit 5 Health, Clinic Visits & First-Aid Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext: 'School Health & Safety Awareness Corner, Lahore',
        targetLanguageFocus:
          'Delivering a clear 2-minute health and safety briefing combining accurate symptom phrasing, dosage confirmation, polite appointment requests, and calm emergency reporting.',
        l1TrapsFocus: [
          '"Fever is coming to me since Monday" -> "I have had a fever since Monday"',
          '"Read carefully the medicine timing" -> "Read the dosage label carefully before taking any medicine"',
        ],
        pronunciationWords: ['symptom', 'prescription', 'appointment'],
      },
    ],
  },
  {
    id: 'u12',
    orderIndex: 6,
    stageDb: 'foundation',
    stageLabel: 'Foundation',
    title: 'Clear Storytelling: Simple Past & Everyday Events',
    focusSkills: 'Speaking, Narrative Flow & Past Tense',
    summary:
      'Retell school matches, rainy-day adventures, and memorable weekend events in clear chronological order using simple past verbs.',
    whyItMatters:
      'Telling everyday stories smoothly in the past tense prepares you to move confidently from Foundation into Developing fluency.',
    speakingTargetMin: 58,
    objectives: [
      'Use regular and high-frequency irregular past-simple verbs accurately while telling a story.',
      'Organize everyday events with clear beginning, middle, and ending markers ("first", "suddenly", "in the end").',
      'Speak fluently for 2 minutes about a memorable school or family event.',
    ],
    vocab: [
      {
        word: 'memorable',
        ipa: '/ˈmem.ər.ə.bəl/',
        urdu: 'یادگار',
        ex: 'Our inter-school sports morning became the most memorable day of the term.',
      },
      {
        word: 'unexpected',
        ipa: '/ˌʌn.ɪkˈspek.tɪd/',
        urdu: 'غیر متوقع',
        ex: 'An unexpected downpour turned the cricket match into an indoor quiz.',
      },
      {
        word: 'excited',
        ipa: '/ɪkˈsaɪ.tɪd/',
        urdu: 'پُرجوش',
        ex: 'The whole class felt excited when our model rocket lifted off cleanly.',
      },
      {
        word: 'celebrate',
        ipa: '/ˈsel.ɪ.breɪt/',
        urdu: 'جشن منانا',
        ex: 'We stayed after school to celebrate our team’s clean-campus award.',
      },
      {
        word: 'nervous',
        ipa: '/ˈnɜː.vəs/',
        urdu: 'گھبرایا ہوا',
        ex: 'Zainab felt nervous before her first speech, but her voice grew steady.',
      },
      {
        word: 'proud',
        ipa: '/praʊd/',
        urdu: 'فخر محسوس کرنے والا',
        ex: 'Our teacher looked proud when every teammate spoke without reading notes.',
      },
      {
        word: 'turning point',
        ipa: '/ˈtɜː.nɪŋ pɔɪnt/',
        urdu: 'اہم موڑ',
        ex: 'The turning point of the match came in the final over.',
      },
      {
        word: 'in the end',
        ipa: '/ɪn ði end/',
        urdu: 'آخر کار',
        ex: 'In the end, both teams shook hands and shared cold lemonade.',
      },
      {
        word: 'all of a sudden',
        ipa: '/ɔːl əv ə ˈsʌd.ən/',
        urdu: 'اچانک',
        ex: 'All of a sudden, the power blinked out right before our slide show.',
      },
      {
        word: 'cheer on',
        ipa: '/tʃɪər ɒn/',
        urdu: 'حوصلہ افزائی کرنا',
        ex: 'Friends gathered along the boundary rope to cheer on the runners.',
      },
      {
        word: 'lesson learned',
        ipa: '/ˈles.ən lɜːnd/',
        urdu: 'حاصل کردہ سبق',
        ex: 'My biggest lesson learned was to test the microphone ten minutes early.',
      },
      {
        word: 'relieved',
        ipa: '/rɪˈliːvd/',
        urdu: 'پُرسکون / مطمئن',
        ex: 'Everyone felt relieved when the backup projector worked smoothly before assembly.',
      },
      {
        word: 'overcome',
        ipa: '/ˌəʊ.vəˈkʌm/',
        urdu: 'قابو پانا',
        ex: 'Our class worked together calmly to overcome the unexpected power outage.',
      },
      {
        word: 'meanwhile',
        ipa: '/ˈmiːn.waɪl/',
        urdu: 'اِسی دوران',
        ex: 'I organized the cue cards; meanwhile, Bilal checked the stage microphone.',
      },
      {
        word: 'look back on',
        ipa: '/lʊk bæk ɒn/',
        urdu: 'ماضی کو یاد کرنا',
        ex: 'When I look back on our sports day, I still smile about our teamwork.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u12-l1',
        unitId: 'u12',
        orderIndex: 1,
        title: 'Setting the Scene: Who, Where & When in the Past',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Recounting an Inter-House Sports Morning — School Ground, Faisalabad',
        targetLanguageFocus:
          'Opening a past story smoothly ("Last Friday morning...", "Our class gathered...") using consistent simple-past verbs.',
        l1TrapsFocus: [
          '"Yesterday night it rained heavily" -> "Last night it rained heavily"',
          '"We were went to the stadium" -> "We went to the stadium"',
        ],
        pronunciationWords: ['memorable', 'excited', 'celebrate'],
      },
      {
        id: 'u12-l2',
        unitId: 'u12',
        orderIndex: 2,
        title: 'Mastering Irregular Past Verbs & Negatives',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Talking About a Surprise Rainy-Day Assembly Change — Hallway, Peshawar',
        targetLanguageFocus:
          'Using irregular past verbs (brought, caught, felt, spoke, won) and clean negatives ("did not + base verb").',
        l1TrapsFocus: [
          '"We didn’t brought umbrellas" -> "We didn’t bring umbrellas"',
          '"He catched the ball cleanly" -> "He caught the ball cleanly"',
        ],
        pronunciationWords: ['unexpected', 'nervous', 'brought'],
      },
      {
        id: 'u12-l3',
        unitId: 'u12',
        orderIndex: 3,
        title: 'Role-Play: Sharing a Memorable Weekend Event With a Friend',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Monday Morning Courtyard Catch-Up After a Family Book Fair Visit — Lahore',
        targetLanguageFocus:
          'Telling a lively 3-part event while reacting naturally to a friend’s story ("Really? What happened next?", "That sounds wonderful!").',
        l1TrapsFocus: [
          '"I enjoyed a lot at the book fair" -> "I enjoyed the book fair a lot / I had a great time"',
          '"Then I told him that come with me" -> "Then I asked him to come with me"',
        ],
        pronunciationWords: ['suddenly', 'proud', 'weekend'],
      },
      {
        id: 'u12-l4',
        unitId: 'u12',
        orderIndex: 4,
        title: 'Structuring a Clear 3-Part Story Paragraph',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Writing a Short Event Report for the School Wall Magazine — Quetta',
        targetLanguageFocus:
          'Connecting Setting -> Turning Point -> Lesson Learned aloud and in a concise 50–100 word narrative paragraph.',
        l1TrapsFocus: [
          '"In last week our team won" -> "Last week our team won"',
          '"We were very much happy" -> "We were very happy"',
        ],
        pronunciationWords: ['chronological', 'turning', 'finally'],
      },
      {
        id: 'u12-l5',
        unitId: 'u12',
        orderIndex: 5,
        title: 'Active Listening Reactions & Follow-Up Story Questions',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Empathetic Listener Reactions & Past-Tense Follow-Up Questions',
        pakistaniContext: 'Classroom Morning Circle, Abbottabad',
        targetLanguageFocus:
          'Reacting warmly with curiosity and empathy ("Really? What happened next?", "You must have felt so relieved!") using "relieved", "meanwhile", and "unexpected".',
        l1TrapsFocus: [
          '"Why you did not called anyone?" -> "Why didn’t you call anyone?"',
          '"Then what was happened?" -> "Then what happened next?"',
        ],
        pronunciationWords: ['relieved', 'meanwhile', 'happened'],
      },
      {
        id: 'u12-l6',
        unitId: 'u12',
        orderIndex: 6,
        title: 'Role-Play: How Our Team Overcame an Unexpected Setback',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Morning Assembly Rehearsal, Gilgit',
        targetLanguageFocus:
          'Collaboratively recounting a setback and solution in the past tense using "overcome", "turning point", "look back on", and "lesson learned".',
        l1TrapsFocus: [
          '"We did hardwork and won" -> "We worked hard together and succeeded"',
          '"In last everything became fine" -> "In the end, everything worked out smoothly"',
        ],
        pronunciationWords: ['overcome', 'rehearsal', 'teamwork'],
      },
      {
        id: 'u12-l7',
        unitId: 'u12',
        orderIndex: 7,
        title: 'Unit 6 Foundation Stage Storytelling & Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Foundation Stage Story Circle — School Auditorium, Hyderabad',
        targetLanguageFocus:
          'Delivering a polished 2-minute chronological story with consistent simple past verbs, vivid feelings, listener interaction, and a clear ending reflection.',
        l1TrapsFocus: [
          '"She didn’t forgot her lines" -> "She didn’t forget her lines"',
          '"After that we returned back home" -> "After that we returned home"',
        ],
        pronunciationWords: ['memorable', 'relieved', 'overcome'],
      },
    ],
  },
  {
    id: 'u2',
    orderIndex: 7,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Smart Digital Communication',
    focusSkills: 'Speaking, Reading & Critical Thinking',
    summary:
      'Talk about online news, check whether claims are trustworthy, and express polite opinions.',
    whyItMatters:
      'Helps you separate facts from rumours and communicate respectfully online and in class.',
    speakingTargetMin: 58,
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
      {
        word: 'rumour',
        ipa: '/ˈruː.mər/',
        urdu: 'افواہ',
        ex: 'Never forward a holiday rumour in your study group without checking official school notices.',
      },
      {
        word: 'official',
        ipa: '/əˈfɪʃ.əl/',
        urdu: 'سرکاری / باضابطہ',
        ex: 'Always confirm exam changes on the school’s official portal before messaging classmates.',
      },
      {
        word: 'responsible',
        ipa: '/rɪˈspɒn.sə.bəl/',
        urdu: 'ذمہ دار',
        ex: 'Responsible digital citizens double-check links and avoid rude replies online.',
      },
      {
        word: 'trustworthy',
        ipa: '/ˈtrʌstˌwɜː.ði/',
        urdu: 'قابلِ اعتبار',
        ex: 'Educational portals and verified city bulletins are trustworthy sources of information.',
      },
      {
        word: 'disagree politely',
        ipa: '/ˌdɪs.əˈɡriː pəˈlaɪt.li/',
        urdu: 'شائستگی سے اختلاف کرنا',
        ex: 'In our Islamabad media club, students learn to disagree politely using clear reasons.',
      },
      {
        word: 'check the source',
        ipa: '/tʃek ðə sɔːs/',
        urdu: 'ذریعے کی تصدیق کرنا',
        ex: 'Before forwarding any monsoon alert, take thirty seconds to check the source.',
      },
      {
        word: 'in my view',
        ipa: '/ɪn maɪ vjuː/',
        urdu: 'میری نظر میں',
        ex: 'In my view, sharing verified facts keeps every class chat calm and helpful.',
      },
      {
        word: 'on the other hand',
        ipa: '/ɒn ði ˈʌð.ər hænd/',
        urdu: 'دوسری جانب',
        ex: 'Fast chats save time; on the other hand, rushing often spreads misleading alerts.',
      },
      {
        word: 'misunderstanding',
        ipa: '/ˌmɪs.ʌn.dəˈstæn.dɪŋ/',
        urdu: 'غلط فہمی',
        ex: 'Adding one polite sentence prevents a misunderstanding in a busy class chat.',
      },
      {
        word: 'clarification',
        ipa: '/ˌklær.ɪ.fɪˈkeɪ.ʃən/',
        urdu: 'وضاحت',
        ex: 'When a forwarded timetable looked unclear, Bilal asked our teacher for clarification.',
      },
      {
        word: 'privacy',
        ipa: '/ˈprɪv.ə.si/',
        urdu: 'رازداری / ذاتی معلومات کا تحفظ',
        ex: 'Respecting privacy means never sharing a classmate’s phone number without permission.',
      },
      {
        word: 'double-check',
        ipa: '/ˌdʌb.əl ˈtʃek/',
        urdu: 'دوبارہ تسلی کرنا',
        ex: 'Always double-check exam announcements on the official school portal before replying.',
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
        pronunciationWords: ['however', 'opinion', 'trustworthy'],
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
        pronunciationWords: ['official', 'rumour', 'source'],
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
        pronunciationWords: ['responsible', 'advice', 'helpful'],
      },
      {
        id: 'u2-l5',
        unitId: 'u2',
        orderIndex: 5,
        title: 'Tone in Text & Voice Notes: Avoiding Group-Chat Misunderstandings',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Digital Pragmatics, Tone & Privacy Etiquette',
        pakistaniContext: 'Class Study Group Chat, Karachi',
        targetLanguageFocus:
          'Transforming terse or ambiguous messages into courteous updates using "etiquette", "misunderstanding", "clarification", and "privacy".',
        l1TrapsFocus: [
          '"Revert back to me fast" -> "Please reply to me when you have a moment"',
          '"Why you didn’t seen my message?" -> "Did you get a chance to read my message?"',
        ],
        pronunciationWords: ['misunderstanding', 'clarification', 'privacy'],
      },
      {
        id: 'u2-l6',
        unitId: 'u2',
        orderIndex: 6,
        title: 'Role-Play: Calming a Class Group Chat After a False Exam Rumour',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Evening Study Voice Call, Lahore',
        targetLanguageFocus:
          'Verifying the official school portal and drafting a calm group correction using "verify", "rumour", "official", "double-check", and "check the source".',
        l1TrapsFocus: [
          '"This news is hundred percent confirm" -> "This update is officially confirmed on the school portal"',
          '"Don’t forward uselessly" -> "Let’s double-check the source before forwarding it"',
        ],
        pronunciationWords: ['portal', 'confirmed', 'calmly'],
      },
      {
        id: 'u2-l7',
        unitId: 'u2',
        orderIndex: 7,
        title: 'Unit 7 Digital Communication & Fact-Checking Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'School Cyber-Safety Awareness Talk — Main Auditorium, Karachi',
        targetLanguageFocus:
          'Delivering a balanced 2-minute spoken stance on fact-checking, privacy, and polite digital communication using Unit 7 vocabulary accurately.',
        l1TrapsFocus: [
          '"my cousin brother sent it" -> "my cousin sent it"',
          '"do not forward without checking it first time" -> "check the source before forwarding"',
        ],
        pronunciationWords: ['verify', 'etiquette', 'misunderstanding'],
      },
    ],
  },
  {
    id: 'u3',
    orderIndex: 8,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Clear Explanations & Everyday Tenses',
    focusSkills: 'Writing, Grammar & Speaking',
    summary:
      'Keep your present and past verbs accurate and connect ideas smoothly while speaking and writing.',
    whyItMatters:
      'Accurate tenses and linking words make your answers much easier for teachers and listeners to follow.',
    speakingTargetMin: 56,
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
      {
        word: 'consistent',
        ipa: '/kənˈsɪs.tənt/',
        urdu: 'مستقل / یکساں',
        ex: 'Keep your past-tense verbs consistent when describing yesterday’s physics lab trial.',
      },
      {
        word: 'connector',
        ipa: '/kəˈnek.tər/',
        urdu: 'جوڑنے والا لفظ',
        ex: 'Choosing the right connector like "because" or "although" makes explanations flow smoothly.',
      },
      {
        word: 'routine',
        ipa: '/ruːˈtiːn/',
        urdu: 'روزمرہ معمول',
        ex: 'Compare your daily study routine in present simple with a finished past breakthrough.',
      },
      {
        word: 'measure',
        ipa: '/ˈmeʒ.ər/',
        urdu: 'پیمائش کرنا',
        ex: 'First we measured five hundred millilitres of river water for the filtration trial.',
      },
      {
        word: 'filter',
        ipa: '/ˈfɪl.tər/',
        urdu: 'چھاننا',
        ex: 'Next, our chemistry partners filtered the sample through clean sand and recorded results.',
      },
      {
        word: 'however',
        ipa: '/haʊˈev.ər/',
        urdu: 'تاہم',
        ex: 'The first trial looked clear; however, the second beaker remained slightly cloudy.',
      },
      {
        word: 'although',
        ipa: '/ɔːlˈðəʊ/',
        urdu: 'اگرچہ',
        ex: 'Although rain fell across Sialkot, our group walked calmly to the library.',
      },
      {
        word: 'in order',
        ipa: '/ɪn ˈɔː.dər/',
        urdu: 'ترتیب سے',
        ex: 'Explaining lab steps in order helps absent classmates catch up without confusion.',
      },
      {
        word: 'catch up',
        ipa: '/kætʃ ʌp/',
        urdu: 'پچھلا کام پورا کرنا',
        ex: 'Saad stayed after chemistry class to help his partner catch up on the notes.',
      },
      {
        word: 'meanwhile',
        ipa: '/ˈmiːn.waɪl/',
        urdu: 'اِسی دوران',
        ex: 'I timed the filtration trial; meanwhile, Bilal wrote every measurement in our logbook.',
      },
      {
        word: 'gradually',
        ipa: '/ˈɡrædʒ.u.ə.li/',
        urdu: 'بتدریج / آہستہ آہستہ',
        ex: 'With consistent speaking practice, our fluency has gradually improved this term.',
      },
      {
        word: 'recently',
        ipa: '/ˈriː.sənt.li/',
        urdu: 'حال ہی میں',
        ex: 'Recently our Faisalabad coding club has built a solar-powered temperature logger.',
      },
      {
        word: 'as a result',
        ipa: '/æz ə rɪˈzʌlt/',
        urdu: 'نتیجے کے طور پر',
        ex: 'We practiced our tense transitions daily; as a result, our lab explanations sound much clearer.',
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
        pronunciationWords: ['although', 'because', 'however'],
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
        pronunciationWords: ['measured', 'filtered', 'sample'],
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
        pronunciationWords: ['routine', 'consistent', 'breakthrough'],
      },
      {
        id: 'u3-l5',
        unitId: 'u3',
        orderIndex: 5,
        title: 'Connecting Recent Progress to Present Results',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Past Simple vs. Present Perfect Updates & Cause-Result Flow',
        pakistaniContext: 'Coding & Robotics Club Check-In, Faisalabad',
        targetLanguageFocus:
          'Contrasting finished past time expressions ("Last Tuesday we tested...") with recent present-relevance updates ("Recently we have improved...") using "recently", "gradually", "consistent", and "as a result".',
        l1TrapsFocus: [
          '"I have completed the worksheet yesterday" -> "I completed the worksheet yesterday"',
          '"Since two weeks we are practicing" -> "We have been practicing for two weeks"',
        ],
        pronunciationWords: ['recently', 'gradually', 'result'],
      },
      {
        id: 'u3-l6',
        unitId: 'u3',
        orderIndex: 6,
        title: 'Role-Play: Briefing a Lab Partner Who Missed Yesterday’s Experiment',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Water-Filtration Lab Bench, Multan',
        targetLanguageFocus:
          'Switching cleanly between yesterday’s procedure, general lab rules, and today’s next step using "sequence", "measure", "filter", "meanwhile", and "catch up".',
        l1TrapsFocus: [
          '"First we boil the sample and then filtered it" -> "First we boiled the sample, and then we filtered it"',
          '"Let me explain you the readings" -> "Let me walk you through the readings in order"',
        ],
        pronunciationWords: ['meanwhile', 'procedure', 'readings'],
      },
      {
        id: 'u3-l7',
        unitId: 'u3',
        orderIndex: 7,
        title: 'Unit 8 Clear Explanations & Everyday Tenses Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Term Reflection Showcase — Classroom Presentation Circle, Quetta',
        targetLanguageFocus:
          'Delivering a 2-minute spoken explanation with consistent present, past, and recent-progress tenses, clear sequence markers, and smooth contrast clauses.',
        l1TrapsFocus: [
          '"He don’t follow the sequence" -> "He does not follow the sequence"',
          '"We enjoyed very much yesterday" -> "We enjoyed the lab activity very much yesterday"',
        ],
        pronunciationWords: ['sequence', 'consistent', 'gradually'],
      },
    ],
  },
  {
    id: 'u13',
    orderIndex: 9,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Comparing Choices, Health & Healthy Habits',
    focusSkills: 'Speaking, Comparisons & Reasoning',
    summary:
      'Compare everyday food, sleep, and study choices using clear comparatives, superlatives, and practical health reasons.',
    whyItMatters:
      'Making clear comparisons helps you explain smart decisions in discussions, essays, and daily life.',
    speakingTargetMin: 58,
    objectives: [
      'Compare two or more options accurately using comparatives ("healthier than", "more balanced than") and superlatives.',
      'Explain how daily habits like hydration, sleep, and exercise support focus in school.',
      'Deliver a balanced 2-minute comparison recommending a practical healthy habit for students.',
    ],
    vocab: [
      {
        word: 'nutritious',
        ipa: '/njuːˈtrɪʃ.əs/',
        urdu: 'غذائیت سے بھرپور',
        ex: 'A nutritious breakfast of eggs and chapati keeps students focused through morning classes.',
      },
      {
        word: 'balanced',
        ipa: '/ˈbæl.ənst/',
        urdu: 'متوازن',
        ex: 'A balanced schedule combines study hours, outdoor play, and proper sleep.',
      },
      {
        word: 'hydration',
        ipa: '/haɪˈdreɪ.ʃən/',
        urdu: 'جسم میں پانی کی مقدار',
        ex: 'Good hydration matters even more during hot May afternoons in Multan.',
      },
      {
        word: 'stamina',
        ipa: '/ˈstæm.ɪ.nə/',
        urdu: 'برداشت / جسمانی طاقت',
        ex: 'Jogging three mornings a week builds stamina for school athletics.',
      },
      {
        word: 'preferable',
        ipa: '/ˈpref.ər.ə.bəl/',
        urdu: 'زیادہ بہتر / ترجیحی',
        ex: 'Fresh seasonal fruit is preferable to sugary packaged snacks during break.',
      },
      {
        word: 'alert',
        ipa: '/əˈlɜːt/',
        urdu: 'چوکنا / ہوشیار',
        ex: 'Sleeping eight hours helps learners stay alert during math and science labs.',
      },
      {
        word: 'moderation',
        ipa: '/ˌmɒd.əˈreɪ.ʃən/',
        urdu: 'اعتدال',
        ex: 'Using screens in moderation protects eyesight and evening rest.',
      },
      {
        word: 'cut down on',
        ipa: '/kʌt daʊn ɒn/',
        urdu: 'کم کرنا',
        ex: 'Our sports coach advised us to cut down on fizzy drinks before matches.',
      },
      {
        word: 'stay active',
        ipa: '/steɪ ˈæk.tɪv/',
        urdu: 'متحرک رہنا',
        ex: 'Walking to the neighbourhood park is an easy way to stay active after homework.',
      },
      {
        word: 'weigh the options',
        ipa: '/weɪ ði ˈɒp.ʃənz/',
        urdu: 'مختلف پہلوؤں کا موازنہ کرنا',
        ex: 'Before choosing a school canteen menu, the committee weighed the options carefully.',
      },
      {
        word: 'well-rested',
        ipa: '/ˌwelˈres.tɪd/',
        urdu: 'تازہ دم / اچھی نیند لیا ہوا',
        ex: 'Well-rested students remember new vocabulary faster than tired classmates.',
      },
      {
        word: 'refreshing',
        ipa: '/rɪˈfreʃ.ɪŋ/',
        urdu: 'تازگی بخش',
        ex: 'Cool lemon water is far more refreshing than sweet fizzy drinks after sports.',
      },
      {
        word: 'consistent',
        ipa: '/kənˈsɪs.tənt/',
        urdu: 'مستقل مزاج / باقاعدہ',
        ex: 'Keeping a consistent bedtime helps students stay alert during early exams.',
      },
      {
        word: 'beneficial',
        ipa: '/ˌben.ɪˈfɪʃ.əl/',
        urdu: 'فائدہ مند',
        ex: 'A twenty-minute evening walk is highly beneficial for both focus and stamina.',
      },
      {
        word: 'in the long run',
        ipa: '/ɪn ðə lɒŋ rʌn/',
        urdu: 'طویل مدت میں / آگے چل کر',
        ex: 'Choosing balanced meals over fried snacks pays off steadily in the long run.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u13-l1',
        unitId: 'u13',
        orderIndex: 1,
        title: 'Comparing Daily Food & Sleep Choices Clearly',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'School Canteen Healthy-Menu Survey — Courtyard Tables, Lahore',
        targetLanguageFocus:
          'Forming accurate comparatives ("healthier than", "more nutritious than") and superlatives ("the most practical option") without doubling forms.',
        l1TrapsFocus: [
          '"Fruit is more healthier than chips" -> "Fruit is healthier than chips"',
          '"Water is best than soda" -> "Water is better than soda"',
        ],
        pronunciationWords: ['nutritious', 'balanced', 'preferable'],
      },
      {
        id: 'u13-l2',
        unitId: 'u13',
        orderIndex: 2,
        title: 'Expressing Preferences & Weighing Trade-Offs',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Morning Walk vs. Evening Sports Club Debate — Sports Field, Rawalpindi',
        targetLanguageFocus:
          'Using "prefer X to Y", "whereas", and "as energetic as" cleanly when comparing two healthy routines.',
        l1TrapsFocus: [
          '"I prefer cycling than running" -> "I prefer cycling to running"',
          '"He is tallest boy in class" -> "He is the tallest boy in class"',
        ],
        pronunciationWords: ['stamina', 'hydration', 'moderation'],
      },
      {
        id: 'u13-l3',
        unitId: 'u13',
        orderIndex: 3,
        title: 'Role-Play: Choosing a Healthy School Canteen Menu',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Student Health Committee Tasting & Menu Meeting — Canteen Pavilion, Karachi',
        targetLanguageFocus:
          'Comparing cost, taste, and nutrition politely in live dialogue to agree on two fresh snack options for classmates.',
        l1TrapsFocus: [
          '"This snack is more cheaper" -> "This snack is cheaper"',
          '"We should avoid to eat fried food daily" -> "We should avoid eating fried food daily"',
        ],
        pronunciationWords: ['alert', 'canteen', 'seasonal'],
      },
      {
        id: 'u13-l4',
        unitId: 'u13',
        orderIndex: 4,
        title: 'Writing a Practical Comparison Paragraph on Study & Health',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Healthy Exam-Week Habits Bulletin — Student Noticeboard, Sialkot',
        targetLanguageFocus:
          'Structuring a comparison paragraph (Two choices -> Key contrast with reasons -> Clear recommendation) using accurate comparatives.',
        l1TrapsFocus: [
          '"Less students drink enough water" -> "Fewer students drink enough water"',
          '"Sleeping early is more easy" -> "Sleeping early is easier"',
        ],
        pronunciationWords: ['comparison', 'energy', 'restful'],
      },
      {
        id: 'u13-l5',
        unitId: 'u13',
        orderIndex: 5,
        title: 'Sharing Health & Habit Suggestions Without Sounding Judgmental',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Empathetic Comparative Advice & Tactful Register',
        pakistaniContext: 'School Sports Ground & Hydration Break, Rawalpindi',
        targetLanguageFocus:
          'Sharing gentle comparative habit suggestions using "beneficial", "refreshing", "cut down on", "in the long run", and "preferable".',
        l1TrapsFocus: [
          '"More healthier than fizzy drinks" -> "Much healthier than fizzy drinks"',
          '"You are taking too much sugar" -> "Cutting down on sugary drinks helps keep energy steady"',
        ],
        pronunciationWords: ['beneficial', 'refreshing', 'judgmental'],
      },
      {
        id: 'u13-l6',
        unitId: 'u13',
        orderIndex: 6,
        title: 'Role-Play: Designing a Balanced Exam-Week Sleep & Study Plan',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'After-School Library Table, Peshawar',
        targetLanguageFocus:
          'Weighing late-night cramming against rest, hydration, and movement using "well-rested", "alert", "consistent", "stay active", and "weigh the options".',
        l1TrapsFocus: [
          '"I was awaking whole night" -> "I stayed awake late into the night"',
          '"Sleep is more better for memory" -> "Being well-rested is far better for memory"',
        ],
        pronunciationWords: ['consistent', 'memory', 'active'],
      },
      {
        id: 'u13-l7',
        unitId: 'u13',
        orderIndex: 7,
        title: 'Unit 9 Comparisons & Healthy Habits Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'School Wellness Awareness Showcase — Assembly Courtyard, Multan',
        targetLanguageFocus:
          'Delivering a structured 2-minute spoken comparison weighing two student routines and recommending the healthiest choice with tact and evidence.',
        l1TrapsFocus: [
          '"It is the most easiest habit" -> "It is the easiest habit"',
          '"Compared than last term, I sleep earlier" -> "Compared to last term, I sleep earlier"',
        ],
        pronunciationWords: ['nutritious', 'beneficial', 'consistent'],
      },
    ],
  },
  {
    id: 'u14',
    orderIndex: 10,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Explaining How Things Work (Science & Everyday Tech)',
    focusSkills: 'Speaking, Process Explanations & Precision',
    summary:
      'Break down solar panels, water filters, and everyday digital devices into clear step-by-step explanations anyone can follow.',
    whyItMatters:
      'Explaining technical processes in plain English is essential for science exhibitions, lab vivas, and modern teamwork.',
    speakingTargetMin: 58,
    objectives: [
      'Explain a multi-step scientific or everyday tech process using sequence signposts and present simple.',
      'Connect causes and results clearly using "so that", "which allows", and "as a result".',
      'Present a crisp 2-minute demonstration of how a useful device works.',
    ],
    vocab: [
      {
        word: 'mechanism',
        ipa: '/ˈmek.ə.nɪ.zəm/',
        urdu: 'طریقۂ کار / پرزہ کاری',
        ex: 'The teacher opened the clock to show how the simple gear mechanism turns.',
      },
      {
        word: 'convert',
        ipa: '/kənˈvɜːt/',
        urdu: 'تبدیل کرنا',
        ex: 'Rooftop solar panels convert sunlight into usable electricity for our computer lab.',
      },
      {
        word: 'filter',
        ipa: '/ˈfɪl.tər/',
        urdu: 'چھاننا / فلٹر',
        ex: 'Layers of sand and charcoal filter dust and impurities out of muddy water.',
      },
      {
        word: 'sensor',
        ipa: '/ˈsen.sər/',
        urdu: 'حساس آلہ',
        ex: 'A soil moisture sensor alerts the garden club when plants need watering.',
      },
      {
        word: 'efficient',
        ipa: '/ɪˈfɪʃ.ənt/',
        urdu: 'مؤثر / کم خرچ اور کارآمد',
        ex: 'LED bulbs are more efficient because they produce bright light with less heat.',
      },
      {
        word: 'circuit',
        ipa: '/ˈsɜː.kɪt/',
        urdu: 'برقی دور',
        ex: 'The buzzer sounds only when the copper wire completes the circuit.',
      },
      {
        word: 'component',
        ipa: '/kəmˈpəʊ.nənt/',
        urdu: 'جزو / پرزہ',
        ex: 'Label each component clearly before demonstrating your science model.',
      },
      {
        word: 'battery-powered',
        ipa: '/ˈbæt.ər.iˌpaʊ.əd/',
        urdu: 'بیٹری سے چلنے والا',
        ex: 'Our group designed a battery-powered study lamp for load-shedding hours.',
      },
      {
        word: 'step by step',
        ipa: '/step baɪ step/',
        urdu: 'مرحلہ وار',
        ex: 'Walk the judges step by step through how the rainwater collector works.',
      },
      {
        word: 'keep track of',
        ipa: '/kiːp træk ɒv/',
        urdu: 'نگرانی / حساب رکھنا',
        ex: 'A simple spreadsheet helps lab monitors keep track of voltage readings.',
      },
      {
        word: 'store energy',
        ipa: '/stɔːr ˈen.ə.dʒi/',
        urdu: 'توانائی محفوظ کرنا',
        ex: 'Rechargeable cells store energy during sunny afternoons for evening classes.',
      },
      {
        word: 'troubleshoot',
        ipa: '/ˈtrʌb.əl.ʃuːt/',
        urdu: 'خرابی تلاش کر کے دُرست کرنا',
        ex: 'When the fan stopped spinning, we checked each wire step by step to troubleshoot the circuit.',
      },
      {
        word: 'automatic',
        ipa: '/ˌɔː.təˈmæt.ɪk/',
        urdu: 'خودکار',
        ex: 'An automatic sensor turns off our water pump as soon as the rooftop tank is full.',
      },
      {
        word: 'prevent',
        ipa: '/prɪˈvent/',
        urdu: 'روکنا / بچاؤ کرنا',
        ex: 'Ventilation slots prevent the battery charger from overheating during summer afternoons.',
      },
      {
        word: 'shut off',
        ipa: '/ʃʌt ɒf/',
        urdu: 'خودکار طور پر بند ہونا',
        ex: 'Modern school stabilizers shut off safely whenever the voltage spikes unexpectedly.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u14-l1',
        unitId: 'u14',
        orderIndex: 1,
        title: 'Explaining a Simple Process From Start to Finish',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Demonstrating a Rooftop Solar Fan Circuit — Physics Lab, Islamabad',
        targetLanguageFocus:
          'Using present simple for scientific facts ("Sunlight hits the cell...") alongside clear step markers ("First", "Next", "Once it reaches...").',
        l1TrapsFocus: [
          '"The panel is converting sunlight every day" -> "The panel converts sunlight every day"',
          '"It is working by solar power" -> "It runs on solar power / works with solar power"',
        ],
        pronunciationWords: ['convert', 'circuit', 'efficient'],
      },
      {
        id: 'u14-l2',
        unitId: 'u14',
        orderIndex: 2,
        title: 'Linking Cause, Purpose & Result Clearly',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Building a Low-Cost Charcoal Water Filter — Chemistry Bench, Faisalabad',
        targetLanguageFocus:
          'Explaining why each part exists using "in order to", "so that", and "which prevents..." with precise subject-verb agreement.',
        l1TrapsFocus: [
          '"We add sand for filtering cleanly" -> "We add sand to filter out fine particles"',
          '"The charcoal absorb bad smells" -> "The charcoal absorbs unpleasant odours"',
        ],
        pronunciationWords: ['component', 'mechanism', 'filter'],
      },
      {
        id: 'u14-l3',
        unitId: 'u14',
        orderIndex: 3,
        title: 'Role-Play: Demonstrating a Model at the Science Exhibition',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Inter-School STEM Exhibition Booth Q&A — Auditorium Hall, Lahore',
        targetLanguageFocus:
          'Guiding a visitor’s attention ("Notice how this sensor..."), answering "What happens if..." questions calmly, and simplifying technical terms.',
        l1TrapsFocus: [
          '"What happens when the battery finish?" -> "What happens when the battery runs out?"',
          '"Let me show to you this switch" -> "Let me show you this switch"',
        ],
        pronunciationWords: ['sensor', 'battery', 'voltage'],
      },
      {
        id: 'u14-l4',
        unitId: 'u14',
        orderIndex: 4,
        title: 'Writing a Clear How-It-Works Explainer Paragraph',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Preparing Display Cards for a School Robotics & Clean-Tech Corner — Karachi',
        targetLanguageFocus:
          'Transforming a labelled diagram into a smooth spoken walkthrough and a concise 60–100 word process paragraph.',
        l1TrapsFocus: [
          '"This machine have three parts" -> "This device has three main parts"',
          '"First of all, we are turning on the switch" -> "First, we turn on the switch"',
        ],
        pronunciationWords: ['diagram', 'device', 'process'],
      },
      {
        id: 'u14-l5',
        unitId: 'u14',
        orderIndex: 5,
        title: 'Using Everyday Analogies & Checking Listener Understanding',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accessible Technical Explaining & Listener Check-Ins',
        pakistaniContext: 'Solar & Electronics Workshop, Islamabad',
        targetLanguageFocus:
          'Clarifying technical mechanisms with relatable everyday analogies and listener check-ins using "automatic", "prevent", "shut off", "mechanism", and "step by step".',
        l1TrapsFocus: [
          '"This wire is giving current to the pump" -> "This wire supplies electric current to the pump"',
          '"The switch gets off by itself" -> "The sensor shuts off automatically to prevent overheating"',
        ],
        pronunciationWords: ['automatic', 'prevent', 'analogy'],
      },
      {
        id: 'u14-l6',
        unitId: 'u14',
        orderIndex: 6,
        title: 'Role-Play: Troubleshooting a Solar Fan Circuit Live',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'School Makerspace Bench, Gujranwala',
        targetLanguageFocus:
          'Conducting a systematic live diagnostic check using "troubleshoot", "circuit", "component", "battery-powered", and "keep track of".',
        l1TrapsFocus: [
          '"Why the fan is not spinning?" -> "Let’s check why the fan isn’t spinning"',
          '"Maybe the battery is finish" -> "The battery might be drained — let’s test the connection"',
        ],
        pronunciationWords: ['troubleshoot', 'connection', 'drained'],
      },
      {
        id: 'u14-l7',
        unitId: 'u14',
        orderIndex: 7,
        title: 'Unit 10 Science & Everyday Tech Explainer Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Young Innovators Demo Afternoon — Computer & Science Wing, Peshawar',
        targetLanguageFocus:
          'Delivering a clear 2-minute step-by-step explanation and troubleshooting walkthrough using accurate present simple, purpose clauses, and Unit 10 vocabulary.',
        l1TrapsFocus: [
          '"The wire carry current to the fan" -> "The wire carries current to the fan"',
          '"It is very much useful for villages" -> "It is very useful for rural communities"',
        ],
        pronunciationWords: ['mechanism', 'automatic', 'troubleshoot'],
      },
    ],
  },
  {
    id: 'u22',
    orderIndex: 11,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Everyday Transactions, Transport & Local Services',
    focusSkills: 'Practical Transactions & Clear Inquiries',
    summary:
      'Compare prices and warranty terms, request polite exchanges with a receipt, navigate metro bus transfers, and confirm repair estimates or school orders clearly.',
    whyItMatters:
      'Handling everyday shops, transport desks, and service calls in polite, accurate English turns classroom language into real-world independence.',
    speakingTargetMin: 58,
    objectives: [
      'Compare options, prices, warranties, and repair estimates accurately using natural question forms and polite modals.',
      'Request an exchange, check transport departures and transfers, or resolve a mixed-up delivery calmly without sounding blunt.',
      'Deliver a clear 2-minute consumer or commuter walkthrough combining exact practical details and polite follow-up questions.',
    ],
    vocab: [
      {
        word: 'receipt',
        ipa: '/rɪˈsiːt/',
        urdu: 'رسید',
        ex: 'Please keep your printed receipt in case you need to exchange the lab headset.',
      },
      {
        word: 'exchange',
        ipa: '/ɪksˈtʃeɪndʒ/',
        urdu: 'تبدیل کرنا / بدلوانا',
        ex: 'Could I exchange this cracked geometry box for an undamaged one?',
      },
      {
        word: 'defective',
        ipa: '/dɪˈfek.tɪv/',
        urdu: 'ناقص / خراب',
        ex: 'The left earbud turned out to be defective right after we opened the box.',
      },
      {
        word: 'fare',
        ipa: '/feər/',
        urdu: 'کرایہ',
        ex: 'The single metro bus fare from Saddar to Faizabad is affordable for students.',
      },
      {
        word: 'departure',
        ipa: '/dɪˈpɑː.tʃər/',
        urdu: 'روانگی',
        ex: 'Let us check the digital screen to confirm our exact departure time.',
      },
      {
        word: 'platform',
        ipa: '/ˈplæt.fɔːm/',
        urdu: 'پلیٹ فارم',
        ex: 'Excuse me, which platform serves the northbound express bus toward Secretariat?',
      },
      {
        word: 'warranty',
        ipa: '/ˈwɒr.ən.ti/',
        urdu: 'وارنٹی / ضمانت',
        ex: 'Does this scientific calculator include a one-year replacement warranty?',
      },
      {
        word: 'estimate',
        ipa: '/ˈes.tɪ.mət/',
        urdu: 'تخمینہ / اندازہ',
        ex: 'Before opening the laptop, could you share a written repair cost estimate?',
      },
      {
        word: 'affordable',
        ipa: '/əˈfɔː.də.bəl/',
        urdu: 'مناسب قیمت / قابلِ استطاعت',
        ex: 'Our science club compared three shops to find an affordable set of notebooks.',
      },
      {
        word: 'convenient',
        ipa: '/kənˈviː.ni.ənt/',
        urdu: 'سہولت بخش / آسان',
        ex: 'Paying with a prepaid travel card is much more convenient during morning rush hour.',
      },
      {
        word: 'transfer',
        ipa: '/ˈtræns.fɜːr/',
        urdu: 'سواری بدلنا / منتقلی',
        ex: 'Passengers make a quick transfer at the interchange station to reach the university.',
      },
      {
        word: 'running behind',
        ipa: '/ˈrʌn.ɪŋ bɪˈhaɪnd/',
        urdu: 'تاخیر کا شکار ہونا',
        ex: 'The evening shuttle is running behind by ten minutes because of roadwork.',
      },
      {
        word: 'out of stock',
        ipa: '/ˌaʊt əv ˈstɒk/',
        urdu: 'دستیاب نہ ہونا / ختم ہو جانا',
        ex: 'That dictionary edition is currently out of stock, so the clerk checked the next branch.',
      },
      {
        word: 'make sure',
        ipa: '/meɪk ʃɔːr/',
        urdu: 'تسلی کرنا / یقینی بنانا',
        ex: 'Please make sure the printer spells our school name accurately on every certificate.',
      },
      {
        word: 'on behalf of',
        ipa: '/ɒn bɪˈhɑːf əv/',
        urdu: 'کی جانب سے',
        ex: 'I am calling on behalf of our Multan robotics club to confirm tomorrow’s order.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u22-l1',
        unitId: 'u22',
        orderIndex: 1,
        title: 'Comparing Options, Prices & Warranty Terms at a Bookshop',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext: 'Urdu Bazaar Bookshop, Lahore',
        targetLanguageFocus:
          'Asking natural price, stock, and warranty questions ("How much does this cost?", "Does it come with a warranty?") and comparing affordable options politely.',
        l1TrapsFocus: [
          '"How much price of this?" -> "How much does this dictionary cost?"',
          '"This book is finish in shop" -> "This edition is currently out of stock"',
        ],
        pronunciationWords: ['warranty', 'affordable', 'compare'],
      },
      {
        id: 'u22-l2',
        unitId: 'u22',
        orderIndex: 2,
        title: 'Politely Requesting an Exchange or Refund With a Receipt',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext: 'Lab-Supply & Electronics Shop, Karachi',
        targetLanguageFocus:
          'Describing a product fault factually, presenting a receipt, and requesting an exchange or refund respectfully without redundant phrases.',
        l1TrapsFocus: [
          '"Return back my money" -> "Could I exchange this defective headset with my receipt?"',
          '"This charger is not working since purchase" -> "This charger has been defective since I bought it yesterday"',
        ],
        pronunciationWords: ['receipt', 'exchange', 'defective'],
      },
      {
        id: 'u22-l3',
        unitId: 'u22',
        orderIndex: 3,
        title: 'Role-Play: Navigating Metro Bus Transfers, Fares & Timings',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext: 'Metro Bus Station Desk, Islamabad/Rawalpindi',
        targetLanguageFocus:
          'Confirming ticket fares, platforms, departure timings, transfers, and service delays cleanly in real-time commuter exchanges.',
        l1TrapsFocus: [
          '"Which number bus go to Saddar?" -> "Which platform serves the bus to Saddar?"',
          '"Bus is late ten minutes" -> "The next departure is running behind by ten minutes"',
        ],
        pronunciationWords: ['departure', 'platform', 'transfer'],
      },
      {
        id: 'u22-l4',
        unitId: 'u22',
        orderIndex: 4,
        title: 'Explaining a Repair Issue & Asking for a Cost Estimate',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext: 'Computer Repair Counter, Faisalabad',
        targetLanguageFocus:
          'Describing a technical issue accurately, asking for a clear repair estimate and pickup time, and writing a concise service request note.',
        l1TrapsFocus: [
          '"Tell me exact money before repairing" -> "Could you give me a cost estimate before starting the repair?"',
          '"My laptop hinge broke itself" -> "The laptop hinge came loose and does not close properly"',
        ],
        pronunciationWords: ['estimate', 'repair', 'technician'],
      },
      {
        id: 'u22-l5',
        unitId: 'u22',
        orderIndex: 5,
        title: 'Confirming Club Orders & Bookings on Behalf of Your Team',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Pragmatics, Polite Verification & Service Register',
        pakistaniContext: 'Printing Shop Call, Multan',
        targetLanguageFocus:
          'Opening a service call professionally with "on behalf of", double-checking quantities, spellings, and pickup times with "make sure".',
        l1TrapsFocus: [
          '"I am calling from my club side" -> "I am calling on behalf of our school science club"',
          '"Do confirmation of thirty badges" -> "Could we confirm that all thirty badges will be ready by noon?"',
        ],
        pronunciationWords: ['convenient', 'confirm', 'behalf'],
      },
      {
        id: 'u22-l6',
        unitId: 'u22',
        orderIndex: 6,
        title: 'Role-Play: Resolving a Mixed-Up Supply Delivery Calmly',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'School Main Reception, Gujranwala',
        targetLanguageFocus:
          'Checking an invoice calmly, spotting missing or swapped items without blaming, and agreeing on a prompt replacement delivery.',
        l1TrapsFocus: [
          '"You sent wrong-wrong notebooks!" -> "There seems to be a mix-up on our invoice — two packs are missing."',
          '"Send correct box right now only" -> "Could you arrange the replacement delivery before two o’clock?"',
        ],
        pronunciationWords: ['delivery', 'invoice', 'missing'],
      },
      {
        id: 'u22-l7',
        unitId: 'u22',
        orderIndex: 7,
        title: 'Unit 11 Everyday Transactions & Transport Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 17,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext: 'Student Life-Skills & Commuter Fair, Lahore',
        targetLanguageFocus:
          'Delivering a clear 2-minute practical walkthrough covering price/warranty checks, polite receipt exchanges, metro transfers, and calm delivery verification.',
        l1TrapsFocus: [
          '"Ask receipt back from cashier" -> "Always ask for a printed receipt and check the warranty terms"',
          '"Change this broken speaker for me" -> "Could I exchange this defective speaker with my receipt, please?"',
        ],
        pronunciationWords: ['receipt', 'warranty', 'departure'],
      },
    ],
  },
  {
    id: 'u15',
    orderIndex: 12,
    stageDb: 'developing',
    stageLabel: 'Developing',
    title: 'Giving Advice, Solving Problems & Making Plans',
    focusSkills: 'Speaking, Problem-Solving & Modals',
    summary:
      'Offer practical advice, brainstorm fair team solutions, and coordinate realistic plans using natural modals and conditionals.',
    whyItMatters:
      'Giving constructive suggestions and organizing shared plans marks the bridge from Developing confidence to Intermediate fluency.',
    speakingTargetMin: 60,
    objectives: [
      'Give helpful, polite advice using "should", "could", "why don’t we...", and "it might help to...".',
      'Discuss likely outcomes clearly with first-conditional sentences ("If we start early, we will...").',
      'Lead a structured 2-minute problem-solving plan for a school or community task.',
    ],
    vocab: [
      {
        word: 'practical',
        ipa: '/ˈpræk.tɪ.kəl/',
        urdu: 'عملی / قابلِ عمل',
        ex: 'Pairing senior and junior readers is a practical way to support new learners.',
      },
      {
        word: 'compromise',
        ipa: '/ˈkɒm.prə.maɪz/',
        urdu: 'سمجھوتہ / درمیانی راستہ',
        ex: 'Both clubs reached a fair compromise on sharing the auditorium stage.',
      },
      {
        word: 'priority',
        ipa: '/praɪˈɒr.ə.ti/',
        urdu: 'ترجیح',
        ex: 'Fixing the lab projector before Friday’s seminar is our top priority.',
      },
      {
        word: 'backup plan',
        ipa: '/ˈbæk.ʌp plæn/',
        urdu: 'متبادل منصوبہ',
        ex: 'Always prepare a backup plan in case rain interrupts an outdoor event.',
      },
      {
        word: 'obstacle',
        ipa: '/ˈɒb.stə.kəl/',
        urdu: 'رکاوٹ',
        ex: 'Limited rehearsal time was our main obstacle, so we split tasks wisely.',
      },
      {
        word: 'coordinate',
        ipa: '/kəʊˈɔː.dɪ.neɪt/',
        urdu: 'ہم آہنگی پیدا کرنا',
        ex: 'Hamza helped coordinate volunteers from three different classrooms.',
      },
      {
        word: 'realistic',
        ipa: '/ˌrɪəˈlɪs.tɪk/',
        urdu: 'حقیقت پسندانہ',
        ex: 'Setting a realistic twenty-minute daily speaking goal beats cramming once a month.',
      },
      {
        word: 'work out a solution',
        ipa: '/wɜːk aʊt ə səˈluː.ʃən/',
        urdu: 'حل نکالنا',
        ex: 'When two teams wanted the same lab slot, they worked out a solution calmly.',
      },
      {
        word: 'run out of time',
        ipa: '/rʌn aʊt ɒv taɪm/',
        urdu: 'وقت ختم ہو جانا',
        ex: 'If we rehearse with a timer, we will not run out of time on stage.',
      },
      {
        word: 'talk it through',
        ipa: '/tɔːk ɪt θruː/',
        urdu: 'تفصیل سے بات کر کے سلجھانا',
        ex: 'Whenever teammates disagree, it helps to talk it through respectfully.',
      },
      {
        word: 'feasible',
        ipa: '/ˈfiː.zə.bəl/',
        urdu: 'ممکن / قابلِ عمل',
        ex: 'Collecting clean notebooks for a book drive is feasible within two weeks.',
      },
      {
        word: 'alternative',
        ipa: '/ɒlˈtɜː.nə.tɪv/',
        urdu: 'متبادل راستہ / انتخاب',
        ex: 'When the courtyard got flooded, shifting booths indoors proved a realistic alternative.',
      },
      {
        word: 'postpone',
        ipa: '/pəʊstˈpəʊn/',
        urdu: 'ملتوی کرنا / آگے بڑھانا',
        ex: 'If heavy rain continues until nine, we will postpone the outdoor parade until Saturday.',
      },
      {
        word: 'deadline',
        ipa: '/ˈded.laɪn/',
        urdu: 'آخری مقررہ وقت',
        ex: 'Agreeing on a realistic Thursday deadline keeps every volunteer relaxed and organized.',
      },
      {
        word: 'sort out',
        ipa: '/sɔːt aʊt/',
        urdu: 'مسئلہ سلجھانا',
        ex: 'Our student committee met for ten minutes to sort out the table arrangement calmly.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u15-l1',
        unitId: 'u15',
        orderIndex: 1,
        title: 'Giving Friendly, Practical Advice With Modals',
        lessonType: 'standard',
        totalMin: 13,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Peer Study Help Desk Before Mid-Term Quizzes — Library Corner, Quetta',
        targetLanguageFocus:
          'Using "should", "ought to", and "could try + -ing" to offer encouraging advice without sounding bossy.',
        l1TrapsFocus: [
          '"You should to practice aloud daily" -> "You should practice aloud daily"',
          '"I give you one advice" -> "Let me give you a piece of advice / some advice"',
        ],
        pronunciationWords: ['practical', 'priority', 'realistic'],
      },
      {
        id: 'u15-l2',
        unitId: 'u15',
        orderIndex: 2,
        title: 'Planning Ahead With "If..." Conditions',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Organizing an Outdoor Tree-Plantation Drive — School Courtyard, Hyderabad',
        targetLanguageFocus:
          'Forming accurate first conditionals ("If it rains tomorrow, we will move...") without putting "will" inside the if-clause.',
        l1TrapsFocus: [
          '"If it will rain, we will shift indoors" -> "If it rains, we will shift indoors"',
          '"Unless you don’t confirm early..." -> "Unless you confirm early..."',
        ],
        pronunciationWords: ['coordinate', 'obstacle', 'feasible'],
      },
      {
        id: 'u15-l3',
        unitId: 'u15',
        orderIndex: 3,
        title: 'Role-Play: Solving a Group Project Schedule Clash',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Resolving Auditorium & Lab Booking Overlap Between Two Student Clubs — Islamabad',
        targetLanguageFocus:
          'Listening to both priorities, proposing a fair compromise ("What if we split..."), and agreeing on concrete next steps.',
        l1TrapsFocus: [
          '"Let us do a compromise" -> "Let us reach a compromise"',
          '"Can we prepone the meeting?" -> "Can we move the meeting earlier?"',
        ],
        pronunciationWords: ['compromise', 'schedule', 'solution'],
      },
      {
        id: 'u15-l4',
        unitId: 'u15',
        orderIndex: 4,
        title: 'Writing a Step-by-Step Event Action Plan',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Planning a Weekend Book-Collection Drive for a Local Community School — Lahore',
        targetLanguageFocus:
          'Presenting a clear 3-step plan with priorities and a backup plan aloud and in a well-organized 60–100 word paragraph.',
        l1TrapsFocus: [
          '"We will discuss about the budget" -> "We will discuss the budget"',
          '"Everyone must have to bring boxes" -> "Everyone needs to bring boxes"',
        ],
        pronunciationWords: ['budget', 'volunteer', 'action'],
      },
      {
        id: 'u15-l5',
        unitId: 'u15',
        orderIndex: 5,
        title: 'Responding Gracefully to Advice & Proposing Realistic Alternatives',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Diplomatic Counter-Proposals & First-Conditional Planning',
        pakistaniContext: 'Campus Book-Drive Committee, Quetta',
        targetLanguageFocus:
          'Accepting, adapting, or politely proposing a counter-option with clear reasons using "alternative", "feasible", "postpone", and "deadline".',
        l1TrapsFocus: [
          '"If it will rain tomorrow, we will postpone" -> "If it rains tomorrow, we will postpone the outdoor stall"',
          '"Your suggestion is not possible" -> "That timeline feels tight — one realistic alternative could be..."',
        ],
        pronunciationWords: ['alternative', 'postpone', 'deadline'],
      },
      {
        id: 'u15-l6',
        unitId: 'u15',
        orderIndex: 6,
        title: 'Role-Play: Activating a Rainy-Day Backup Plan on Event Morning',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'School Veranda & Auditorium Entrance, Sialkot',
        targetLanguageFocus:
          'Coordinating rapid event contingencies calmly using "backup plan", "coordinate", "sort out", "priority", and "work out a solution".',
        l1TrapsFocus: [
          '"What we will do first now?" -> "What should our top priority be right now?"',
          '"Shift all stalls on auditorium" -> "Let’s move the display stalls into the auditorium"',
        ],
        pronunciationWords: ['veranda', 'auditorium', 'backup'],
      },
      {
        id: 'u15-l7',
        unitId: 'u15',
        orderIndex: 7,
        title: 'Unit 12 Developing Stage Problem-Solving & Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Student Organizers Planning Forum — Main Hall, Rawalpindi',
        targetLanguageFocus:
          'Delivering a confident 2-minute problem-solving pitch combining polite advice, realistic alternatives, and accurate first-conditional backup plans.',
        l1TrapsFocus: [
          '"If we will divide tasks, it gets easier" -> "If we divide tasks, it will be easier"',
          '"Let us solve out this problem" -> "Let us solve this problem / work out a solution"',
        ],
        pronunciationWords: ['alternative', 'coordinate', 'feasible'],
      },
    ],
  },
  {
    id: 'u4',
    orderIndex: 13,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Telling Stories About Heritage & Places',
    focusSkills: 'Speaking, Storytelling & Descriptive Writing',
    summary:
      'Describe a visit to a memorable place like Lahore Fort using past-tense verbs, vivid details, and clear word stress.',
    whyItMatters:
      'Telling a clear story in order helps you speak naturally in presentations, class talks, and everyday life.',
    speakingTargetMin: 60,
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
      {
        word: 'artisan',
        ipa: '/ˌɑː.tɪˈzæn/',
        urdu: 'کاریگر / ہنرمند',
        ex: 'Skilled Mughal artisans carved delicate geometric patterns into red sandstone.',
      },
      {
        word: 'monument',
        ipa: '/ˈmɒn.jʊ.mənt/',
        urdu: 'تاریخی یادگار',
        ex: 'Taxila and Rohtas Fort remain proud monuments that connect students with history.',
      },
      {
        word: 'restore',
        ipa: '/rɪˈstɔːr/',
        urdu: 'بحال کرنا',
        ex: 'Conservation experts worked carefully to restore the painted tiles on the Picture Wall.',
      },
      {
        word: 'guided tour',
        ipa: '/ˌɡaɪ.dɪd ˈtʊər/',
        urdu: 'رہنمائی کے ساتھ سیر',
        ex: 'During our guided tour of Lahore Fort, we gathered near Alamgiri Gate.',
      },
      {
        word: 'date back to',
        ipa: '/deɪt bæk tuː/',
        urdu: 'قدیم دور سے تعلق رکھنا',
        ex: 'The carved marble pavilion and archway date back to the seventeenth century.',
      },
      {
        word: 'craftsmanship',
        ipa: '/ˈkrɑːfts.mən.ʃɪp/',
        urdu: 'ہنرمندی / کاریگری',
        ex: 'Multan blue pottery showcases intricate hand-painted craftsmanship admired across Pakistan.',
      },
      {
        word: 'landmark',
        ipa: '/ˈlænd.mɑːk/',
        urdu: 'مشہور تاریخی مقام',
        ex: 'Badshahi Mosque stands as a beloved cultural landmark welcoming visitors from every province.',
      },
      {
        word: 'atmosphere',
        ipa: '/ˈæt.mə.sfɪər/',
        urdu: 'ماحول / فضا',
        ex: 'Early morning sunlight creates a calm, inspiring atmosphere across the sandstone courtyard.',
      },
      {
        word: 'pass down',
        ipa: '/pɑːs daʊn/',
        urdu: 'اگلی نسل تک منتقل کرنا',
        ex: 'Master potters in Multan pass down traditional glazing techniques to younger apprentices.',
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
        pronunciationWords: ['courtyard', 'pavilion', 'memorable'],
      },
      {
        id: 'u4-l3',
        unitId: 'u4',
        orderIndex: 3,
        title: 'Describing How Things Were Built (Heritage Tour Role-Play)',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'History Room & Rohtas Fort Heritage Tour Role-Play — Rawalpindi / Lahore',
        targetLanguageFocus:
          'Using past and present passive voice ("was built", "was constructed", "is preserved") in a lively heritage guide & visitor role-play.',
        l1TrapsFocus: [
          '"The gate was build in 1673" -> "The gate was built in 1673"',
          '"The fort constructed by artisans" -> "The fort was constructed by artisans"',
        ],
        pronunciationWords: ['inscription', 'preserved', 'constructed'],
      },
      {
        id: 'u4-l4',
        unitId: 'u4',
        orderIndex: 4,
        title: 'Explaining Preservation Challenges & Heritage Care',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Rohtas Fort & Mohenjo-daro Conservation Study — Jhelum / Larkana',
        targetLanguageFocus:
          'Explaining how weathering affects historic monuments and how restoration teams protect inscriptions and courtyards without "enter into" or "comprises of" slips.',
        l1TrapsFocus: [
          '"enter into the courtyard" -> "enter the courtyard"',
          '"comprises of marble arches" -> "comprises marble arches / consists of marble arches"',
        ],
        pronunciationWords: ['monument', 'restore', 'conservation'],
      },
      {
        id: 'u4-l5',
        unitId: 'u4',
        orderIndex: 5,
        title: 'Comparing Historical Eras & Traditional Craftsmanship',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Register Control & Extended Comparison',
        pakistaniContext:
          'Multan Blue-Pottery & Taxila Museum Gallery — Multan / Taxila',
        targetLanguageFocus:
          'Contrasting ancient stone construction with living artisan traditions passed down across generations using "craftsmanship", "pass down", "restore", and "date back to".',
        l1TrapsFocus: [
          '"This craft is passing down from centuries" -> "This craft has been passed down for centuries"',
          '"Taxila museum is dating back to ancient time" -> "Taxila ruins date back to ancient times"',
        ],
        pronunciationWords: ['craftsmanship', 'artisan', 'century'],
      },
      {
        id: 'u4-l6',
        unitId: 'u4',
        orderIndex: 6,
        title: 'Role-Play: Hosting Out-of-Town Visitors at a Cultural Landmark',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Badshahi Mosque & Walled City Courtyard — Lahore',
        targetLanguageFocus:
          'Delivering a fluid 6-turn visitor tour describing the landmark, morning atmosphere, architectural highlights, and respectful visitor etiquette.',
        l1TrapsFocus: [
          '"Welcome in Lahore landmark" -> "Welcome to this historic Lahore landmark"',
          '"Please take out your shoes here" -> "Please remove your shoes at the courtyard entrance"',
        ],
        pronunciationWords: ['landmark', 'atmosphere', 'terrace'],
      },
      {
        id: 'u4-l7',
        unitId: 'u4',
        orderIndex: 7,
        title: 'Unit 13 Heritage Storytelling & Descriptive Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Cultural Heritage Mini-Documentary Showcase — Media Lab, Islamabad (featuring Mohenjo-daro & Lahore Fort)',
        targetLanguageFocus:
          'Combining past-tense storytelling, passive voice, craftsmanship details, and clear word stress into a cohesive 2-minute heritage talk.',
        l1TrapsFocus: [
          '"one of the oldest fort" -> "one of the oldest forts"',
          '"four hundred years back" -> "four hundred years ago"',
        ],
        pronunciationWords: ['heritage', 'architectural', 'craftsmanship'],
      },
    ],
  },
  {
    id: 'u5',
    orderIndex: 14,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Real-World Problems & Formal Writing',
    focusSkills: 'Speaking, Reading & Formal Writing',
    summary:
      'Suggest practical solutions for school and community challenges, summarize short readings, and write clear formal emails.',
    whyItMatters:
      'Prepares you to explain ideas persuasively and write concise, respectful messages to teachers or principals.',
    speakingTargetMin: 60,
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
      {
        word: 'initiative',
        ipa: '/ɪˈnɪʃ.ə.tɪv/',
        urdu: 'عملی قدم / پہل',
        ex: 'Our eco-committee launched a campus shade-tree initiative before May exams.',
      },
      {
        word: 'implement',
        ipa: '/ˈɪm.plɪ.ment/',
        urdu: 'نافذ / عملی شکل دینا',
        ex: 'The school can implement motion-sensor lights in the IT lab within two weeks.',
      },
      {
        word: 'harvesting',
        ipa: '/ˈhɑː.vɪs.tɪŋ/',
        urdu: 'جمع کرنا (جیسے بارش کا پانی)',
        ex: 'Rainwater harvesting tanks help irrigate the school courtyard during dry months.',
      },
      {
        word: 'committee',
        ipa: '/kəˈmɪt.i/',
        urdu: 'کمیٹی / مجلس',
        ex: 'Our student sustainability committee presented its budget clearly to the Vice Principal.',
      },
      {
        word: 'sincerely',
        ipa: '/sɪnˈsɪə.li/',
        urdu: 'خلوص کے ساتھ',
        ex: 'Close a formal email to your principal cleanly with "Sincerely" followed by your full name.',
      },
      {
        word: 'put forward',
        ipa: '/pʊt ˈfɔː.wəd/',
        urdu: 'تجویز پیش کرنا',
        ex: 'Students put forward a realistic plan to fix leaking taps near the playground.',
      },
      {
        word: 'cut down on',
        ipa: '/kʌt daʊn ɒn/',
        urdu: 'کم کرنا',
        ex: 'Turning off idle lab monitors helps our campus cut down on daytime electricity waste.',
      },
      {
        word: 'look forward to',
        ipa: '/lʊk ˈfɔː.wəd tuː/',
        urdu: 'منتظر رہنا',
        ex: 'Thank you for reviewing our proposal; we look forward to hearing your guidance.',
      },
      {
        word: 'feasible',
        ipa: '/ˈfiː.zə.bəl/',
        urdu: 'قابلِ عمل',
        ex: 'Replacing ten leaking courtyard taps is a feasible first step within our term budget.',
      },
      {
        word: 'maintenance',
        ipa: '/ˈmeɪn.tən.əns/',
        urdu: 'دیکھ بھال / مرمت',
        ex: 'Monthly filter maintenance keeps the school drinking coolers clean and dependable.',
      },
      {
        word: 'measurable',
        ipa: '/ˈmeʒ.ər.ə.bəl/',
        urdu: 'قابلِ پیمائش',
        ex: 'Tracking weekly electricity meter readings gives our committee measurable proof of savings.',
      },
      {
        word: 'follow through',
        ipa: '/ˈfɒl.əʊ θruː/',
        urdu: 'منصوبے کو مکمل کرنا',
        ex: 'Volunteer prefects will follow through on every recycling check until the end of term.',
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
        pronunciationWords: ['sincerely', 'concise', 'request'],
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
        pronunciationWords: ['committee', 'budget', 'shade'],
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
        pronunciationWords: ['harvesting', 'equipment', 'implement'],
      },
      {
        id: 'u5-l5',
        unitId: 'u5',
        orderIndex: 5,
        title: 'Diplomatic Register: Turning Campus Complaints Into Formal Proposals',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Register Control & Formal Tone Shift',
        pakistaniContext:
          'Student Council & Facilities Desk — Karachi',
        targetLanguageFocus:
          'Reframing blunt complaints into respectful, solution-first formal proposals using "feasible", "maintenance", "put forward", and polite modal softening.',
        l1TrapsFocus: [
          '"Nobody cares about broken coolers" -> "We would like to put forward a feasible maintenance schedule for the coolers"',
          '"Please revert back urgently" -> "We would appreciate your guidance at your convenience"',
        ],
        pronunciationWords: ['feasible', 'maintenance', 'courteous'],
      },
      {
        id: 'u5-l6',
        unitId: 'u5',
        orderIndex: 6,
        title: 'Role-Play: Negotiating Budget & Timeline With the School Committee',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Principal’s Conference Room — Islamabad',
        targetLanguageFocus:
          'Handling real-time budget questions calmly, pitching a phased pilot with measurable savings, and pledging to follow through with student monitors.',
        l1TrapsFocus: [
          '"We will do follow up of the project" -> "Our committee will follow through on every weekly check"',
          '"This plan has less budget" -> "This phased pilot fits within a modest budget"',
        ],
        pronunciationWords: ['measurable', 'timeline', 'approve'],
      },
      {
        id: 'u5-l7',
        unitId: 'u5',
        orderIndex: 7,
        title: 'Unit 14 Formal Proposals & Problem-Solving Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'School Sustainability Council Pitch Day — Assembly Hall, Peshawar',
        targetLanguageFocus:
          'Delivering a crisp 2-minute spoken proposal and formal follow-up message using sustainable, feasible, maintenance, and polite conditionals.',
        l1TrapsFocus: [
          '"I look forward to hear from you" -> "I look forward to hearing from you"',
          '"We would appreciate if you approve" -> "We would appreciate it if you could approve"',
        ],
        pronunciationWords: ['sustainable', 'feasible', 'maintenance'],
      },
    ],
  },
  {
    id: 'u6',
    orderIndex: 15,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Youth Leadership & Structured Presentations',
    focusSkills: 'Speaking & Presentation Skills',
    summary:
      'Plan and deliver structured 3-minute talks with clear signposting, confident pacing, and calm Q&A responses.',
    whyItMatters:
      'Builds independent speaking confidence for presentations, assemblies, and interviews.',
    speakingTargetMin: 62,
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
      {
        word: 'audience',
        ipa: '/ˈɔː.di.əns/',
        urdu: 'سامعین',
        ex: 'Start with a relatable question so your assembly audience leans in immediately.',
      },
      {
        word: 'signpost',
        ipa: '/ˈsaɪn.pəʊst/',
        urdu: 'واضح رہنما اشارہ دینا',
        ex: 'Use clear phrases like "First" and "Moving to my second point" to signpost your talk.',
      },
      {
        word: 'confident',
        ipa: '/ˈkɒn.fɪ.dənt/',
        urdu: 'پُراعتماد',
        ex: 'Rehearsing key bullet points aloud builds a calm, confident voice on stage.',
      },
      {
        word: 'transition',
        ipa: '/trænˈzɪʃ.ən/',
        urdu: 'ہموار منتقلی',
        ex: 'A smooth transition connects your opening story directly to your first supporting reason.',
      },
      {
        word: 'volunteer',
        ipa: '/ˌvɒl.ənˈtɪər/',
        urdu: 'رضاکار / رضاکارانہ پیشکش کرنا',
        ex: 'Thirty senior students volunteered to mentor younger readers twice a week.',
      },
      {
        word: 'opening hook',
        ipa: '/ˈəʊ.pən.ɪŋ hʊk/',
        urdu: 'توجہ مبذول کرانے والا آغاز',
        ex: 'A crisp opening hook grabs listeners’ curiosity in the first fifteen seconds.',
      },
      {
        word: 'key takeaway',
        ipa: '/kiː ˈteɪk.ə.weɪ/',
        urdu: 'بنیادی پیغام',
        ex: 'End every three-minute presentation with one memorable key takeaway for your peers.',
      },
      {
        word: 'make a decision',
        ipa: '/meɪk ə dɪˈsɪʒ.ən/',
        urdu: 'فیصلہ کرنا',
        ex: 'Clear scheduling facts helped the student council make a decision quickly.',
      },
      {
        word: 'think on your feet',
        ipa: '/θɪŋk ɒn jɔː fiːt/',
        urdu: 'برجستہ جواب دینا',
        ex: 'Using the Thank-Answer-Example frame helps speakers think on their feet during Q&A.',
      },
      {
        word: 'credibility',
        ipa: '/ˌkred.əˈbɪl.ə.ti/',
        urdu: 'ساکھ / معتبر ہونا',
        ex: 'Citing verified campus survey numbers gives your presentation immediate credibility.',
      },
      {
        word: 'concise',
        ipa: '/kənˈsaɪs/',
        urdu: 'جامع اور مختصر',
        ex: 'Keep every slide title concise so listeners focus on your spoken voice.',
      },
      {
        word: 'delegate',
        ipa: '/ˈdel.ɪ.ɡeɪt/',
        urdu: 'ذمہ داری سونپنا',
        ex: 'Calm team leaders delegate timekeeping and slide cues before walking onto the stage.',
      },
      {
        word: 'sum up',
        ipa: '/sʌm ʌp/',
        urdu: 'خلاصہ پیش کرنا',
        ex: 'Before opening the floor for Q&A, sum up your two main takeaways in one clear sentence.',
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
        pronunciationWords: ['volunteer', 'question', 'clarify'],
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
        pronunciationWords: ['schedule', 'collaborate', 'library'],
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
        pronunciationWords: ['transition', 'signpost', 'takeaway'],
      },
      {
        id: 'u6-l5',
        unitId: 'u6',
        orderIndex: 5,
        title: 'Backing Spoken Claims With Concrete Data & Mini-Stories',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Persuasive Evidence & Concise Delivery',
        pakistaniContext:
          'Inter-School Youth Forum — Faisalabad',
        targetLanguageFocus:
          'Pairing one crisp campus statistic with a 20-second real student mini-story to strengthen speaker credibility and audience connection.',
        l1TrapsFocus: [
          '"According to a survey, it shows 80 percent..." -> "According to our campus survey, 80 percent of learners..."',
          '"This data are proving my point" -> "These survey results support my point clearly"',
        ],
        pronunciationWords: ['credibility', 'concise', 'evidence'],
      },
      {
        id: 'u6-l6',
        unitId: 'u6',
        orderIndex: 6,
        title: 'Role-Play: Backstage Leadership Huddle & Delegating Roles',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Auditorium Stage Wing — Peshawar',
        targetLanguageFocus:
          'Delegating speaking cues, slide transitions, and Q&A ownership briskly backstage when a co-presenter arrives late, then summing up the plan calmly.',
        l1TrapsFocus: [
          '"You do handle the slides fast" -> "Could you manage the slide cues while I introduce the opening hook?"',
          '"Let us take a fast decision" -> "Let us make a quick decision and sum up each role"',
        ],
        pronunciationWords: ['delegate', 'confident', 'rehearsal'],
      },
      {
        id: 'u6-l7',
        unitId: 'u6',
        orderIndex: 7,
        title: 'Unit 15 Youth Leadership & Presentation Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Annual Youth Voices Showcase — Main Assembly Hall, Sialkot',
        targetLanguageFocus:
          'Delivering a structured 3-minute presentation plan and calm Q&A answer combining initiative, credibility, delegation, and clear signposting.',
        l1TrapsFocus: [
          '"Every students can join" -> "Every student can join"',
          '"Thank you for listening me" -> "Thank you for listening to me"',
        ],
        pronunciationWords: ['initiative', 'credibility', 'delegate'],
      },
    ],
  },
  {
    id: 'u16',
    orderIndex: 16,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Interview Skills, Career Goals & Self-Introduction',
    focusSkills: 'Speaking, Professional Introductions & Reflection',
    summary:
      'Introduce yourself with poise, describe strengths using real school achievements, and answer scholarship or club interview questions clearly.',
    whyItMatters:
      'Confident self-introductions and structured answers open doors to scholarships, internships, leadership roles, and future careers.',
    speakingTargetMin: 62,
    objectives: [
      'Deliver a concise 60-second self-introduction highlighting strengths, interests, and future learning goals.',
      'Answer behavioural interview questions using the Situation -> Action -> Result framework.',
      'Write a clear, polite personal statement paragraph explaining why you are a strong candidate.',
    ],
    vocab: [
      {
        word: 'aspiration',
        ipa: '/ˌæs.pɪˈreɪ.ʃən/',
        urdu: 'آرزو / بلند مقصد',
        ex: 'Her aspiration is to study renewable engineering and support rural electrification.',
      },
      {
        word: 'strength',
        ipa: '/streŋθ/',
        urdu: 'خوبی / مضبوط پہلو',
        ex: 'One of Bilal’s key strengths is explaining complex math steps patiently.',
      },
      {
        word: 'accomplishment',
        ipa: '/əˈkʌm.plɪʃ.mənt/',
        urdu: 'کامیابی / کارنامہ',
        ex: 'Organizing our school book drive was a proud accomplishment for the whole team.',
      },
      {
        word: 'motivation',
        ipa: '/ˌməʊ.tɪˈveɪ.ʃən/',
        urdu: 'جذبہ / محرک',
        ex: 'Solving local water challenges is his main motivation for joining the STEM society.',
      },
      {
        word: 'adaptable',
        ipa: '/əˈdæp.tə.bəl/',
        urdu: 'حالات کے مطابق ڈھلنے والا',
        ex: 'Being adaptable helped our group move the showcase indoors smoothly during rain.',
      },
      {
        word: 'qualification',
        ipa: '/ˌkwɒl.ɪ.fɪˈkeɪ.ʃən/',
        urdu: 'اہلیت',
        ex: 'Review every qualification listed in the scholarship notice before preparing your folder.',
      },
      {
        word: 'articulate',
        ipa: '/ɑːˈtɪk.jʊ.lət/',
        urdu: 'واضح اور خوش بیان',
        ex: 'Practising aloud makes candidates far more articulate during panel interviews.',
      },
      {
        word: 'stand out',
        ipa: '/stænd aʊt/',
        urdu: 'نمایاں نظر آنا',
        ex: 'Sharing one specific project result helps your interview answer stand out.',
      },
      {
        word: 'take responsibility',
        ipa: '/teɪk rɪˌspɒn.səˈbɪl.ə.ti/',
        urdu: 'ذمہ داری سنبھالنا',
        ex: 'During the seminar, Sana volunteered to take responsibility for welcoming guests.',
      },
      {
        word: 'build experience',
        ipa: '/bɪld ɪkˈspɪə.ri.əns/',
        urdu: 'تجربہ حاصل کرنا',
        ex: 'Volunteering at the community library is a practical way to build experience.',
      },
      {
        word: 'shortlist',
        ipa: '/ˈʃɔːt.lɪst/',
        urdu: 'منتخب امیدواروں کی فہرست',
        ex: 'Six students from our campus made the shortlist for the summer coding camp.',
      },
      {
        word: 'initiative',
        ipa: '/ɪˈnɪʃ.ə.tɪv/',
        urdu: 'پہل کرنے کی صلاحیت',
        ex: 'Interview panels value candidates who show initiative by spotting and solving team gaps.',
      },
      {
        word: 'resilient',
        ipa: '/rɪˈzɪl.i.ənt/',
        urdu: 'باہمت / مشکلات سے ابھرنے والا',
        ex: 'Staying resilient after our first robot test failed helped us redesign a stronger circuit.',
      },
      {
        word: 'constructive',
        ipa: '/kənˈstrʌk.tɪv/',
        urdu: 'تعمیری / بہتری لانے والا',
        ex: 'Listening carefully to constructive mentor feedback sharpened my presentation pacing.',
      },
      {
        word: 'follow up',
        ipa: '/ˈfɒl.əʊ ʌp/',
        urdu: 'شائستگی سے دوبارہ رابطہ کرنا',
        ex: 'Sending a brief thank-you email lets candidates follow up professionally after an interview.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u16-l1',
        unitId: 'u16',
        orderIndex: 1,
        title: 'Crafting a Confident 60-Second Self-Introduction',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Summer Robotics & Youth Coding Camp Selection Briefing — IT Lab, Karachi',
        targetLanguageFocus:
          'Structuring Present Role -> Core Strength with Evidence -> Future Goal in natural, polite English without memorized cliches.',
        l1TrapsFocus: [
          '"Myself Usman, I belong to Karachi" -> "My name is Usman, and I am from Karachi"',
          '"I am having strong interest in science" -> "I have a strong interest in science"',
        ],
        pronunciationWords: ['aspiration', 'articulate', 'motivation'],
      },
      {
        id: 'u16-l2',
        unitId: 'u16',
        orderIndex: 2,
        title: 'Sharing Strengths & Achievements With Present Perfect',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Student Council & Peer-Tutor Selection Prep — Seminar Room, Lahore',
        targetLanguageFocus:
          'Pairing present perfect ("I have led two...") with simple past details ("Last month, our team...") to show real accomplishments accurately.',
        l1TrapsFocus: [
          '"I have joined the club last year" -> "I joined the club last year / I have been in the club since last year"',
          '"I did many achievements in school" -> "I achieved several milestones at school"',
        ],
        pronunciationWords: ['accomplishment', 'adaptable', 'qualification'],
      },
      {
        id: 'u16-l3',
        unitId: 'u16',
        orderIndex: 3,
        title: 'Role-Play: Mock Scholarship & Leadership Interview',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Youth Science Fellowship Panel Interview — Conference Room, Islamabad',
        targetLanguageFocus:
          'Answering "Tell us about a challenge you overcame" calmly with Situation -> Action -> Result and asking one thoughtful closing question.',
        l1TrapsFocus: [
          '"Actually I am very much confident" -> "I feel confident because I have practised..."',
          '"I want to ask one doubt about the schedule" -> "May I ask one question about the schedule?"',
        ],
        pronunciationWords: ['shortlist', 'fellowship', 'confident'],
      },
      {
        id: 'u16-l4',
        unitId: 'u16',
        orderIndex: 4,
        title: 'Writing a Focused Statement of Purpose Paragraph',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Applying for an Inter-School Summer Internship & Mentorship Program — Faisalabad',
        targetLanguageFocus:
          'Explaining career curiosity, one real school contribution, and how the program fits future goals in a crisp 80–120 word statement.',
        l1TrapsFocus: [
          '"I am eager for learning new skills" -> "I am eager to learn new skills"',
          '"This opportunity will help me in growing" -> "This opportunity will help me grow"',
        ],
        pronunciationWords: ['mentorship', 'internship', 'contribution'],
      },
      {
        id: 'u16-l5',
        unitId: 'u16',
        orderIndex: 5,
        title: "Answering 'Tell Me About a Challenge' With the STAR Method",
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Behavioural Reflection & STAR Fluency',
        pakistaniContext:
          'Scholarship Readiness Workshop — Lahore',
        targetLanguageFocus:
          'Turning a real setback into a poised 60-second Situation-Task-Action-Result answer highlighting "resilient", "constructive", "take responsibility", and "accomplishment".',
        l1TrapsFocus: [
          '"I faced many problems so I took tension" -> "When our schedule fell behind, I stayed resilient and took responsibility for reorganizing tasks"',
          '"The mentor gave me negative scolding" -> "The mentor shared constructive feedback that helped me improve"',
        ],
        pronunciationWords: ['resilient', 'constructive', 'responsibility'],
      },
      {
        id: 'u16-l6',
        unitId: 'u16',
        orderIndex: 6,
        title: 'Role-Play: Asking Insightful Closing Questions in an Interview',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'STEM Internship Panel — Islamabad',
        targetLanguageFocus:
          'Closing a panel interview memorably by asking two thoughtful questions about mentorship, projects, and next steps while showing initiative and professional follow-up.',
        l1TrapsFocus: [
          '"No sir, I have no any questions" -> "Thank you — yes, may I ask how interns collaborate with mentors during the first month?"',
          '"When you will inform me selection?" -> "Could you share when shortlisted applicants should expect an update?"',
        ],
        pronunciationWords: ['initiative', 'opportunity', 'panel'],
      },
      {
        id: 'u16-l7',
        unitId: 'u16',
        orderIndex: 7,
        title: 'Unit 16 Interview & Career Readiness Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Career Exploration & Mock Interview Day — School Auditorium, Multan',
        targetLanguageFocus:
          'Delivering a polished 2-minute self-introduction plus a STAR challenge answer and polite closing question with clear word stress and genuine poise.',
        l1TrapsFocus: [
          '"I am working in the lab since two terms" -> "I have worked in the lab for two terms"',
          '"Thank you for giving me this golden chance" -> "Thank you for the opportunity to speak with you today"',
        ],
        pronunciationWords: ['aspiration', 'resilient', 'constructive'],
      },
    ],
  },
  {
    id: 'u23',
    orderIndex: 17,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Interpersonal Empathy, Apologies & Conflict Resolution',
    focusSkills: 'Diplomatic Oracy & Conflict Repair',
    summary:
      'Deliver sincere accountable apologies, replace blaming language with calm "I" statements, set respectful boundaries, and mediate team friction constructively.',
    whyItMatters:
      'Real fluency shines brightest in tense moments — diplomatic English preserves trust, resolves miscommunication calmly, and prepares you for team leadership.',
    speakingTargetMin: 62,
    objectives: [
      'Deliver a three-part accountable apology (acknowledge impact -> own responsibility -> offer concrete amends) without defensive excuses.',
      'Reframe blaming accusations into calm "I" statements and respectful boundary-setting phrases.',
      'Mediate a team disagreement and negotiate fair ground rules during a poised 2-minute diplomatic reflection.',
    ],
    vocab: [
      {
        word: 'miscommunication',
        ipa: '/ˌmɪs.kəˌmjuː.nɪˈkeɪ.ʃən/',
        urdu: 'غلط فہمی / ابلاغ کی کمی',
        ex: 'Our deadline clash began with a simple miscommunication about who would edit the slides.',
      },
      {
        word: 'accountable',
        ipa: '/əˈkaʊn.tə.bəl/',
        urdu: 'ذمہ دار / جواب دہ',
        ex: 'Staying accountable for a missed step earns far more respect than making excuses.',
      },
      {
        word: 'acknowledge',
        ipa: '/əkˈnɒl.ɪdʒ/',
        urdu: 'تسلیم کرنا / اعتراف کرنا',
        ex: 'First acknowledge how the delay affected your partner before proposing a fix.',
      },
      {
        word: 'defensive',
        ipa: '/dɪˈfen.sɪv/',
        urdu: 'دفاعی رویہ اختیار کرنے والا',
        ex: 'Becoming defensive shuts down listening when a teammate raises a valid concern.',
      },
      {
        word: 'de-escalate',
        ipa: '/ˌdiːˈes.kə.leɪt/',
        urdu: 'کشیدگی کم کرنا',
        ex: 'Lowering your voice and summarizing both sides helps de-escalate a tense argument.',
      },
      {
        word: 'intention',
        ipa: '/ɪnˈten.ʃən/',
        urdu: 'نیت / ارادہ',
        ex: 'Even when our intention is positive, we should check how our words actually landed.',
      },
      {
        word: 'boundary',
        ipa: '/ˈbaʊn.dər.i/',
        urdu: 'حد / دائرہ کار',
        ex: 'Setting a polite boundary protects your study focus without sounding unhelpful.',
      },
      {
        word: 'frustration',
        ipa: '/frʌsˈtreɪ.ʃən/',
        urdu: 'جھنجھلاہٹ / مایوسی',
        ex: 'Naming your frustration calmly is much more productive than snapping at classmates.',
      },
      {
        word: 'reconcile',
        ipa: '/ˈrek.ən.saɪl/',
        urdu: 'صلح کرنا / ہم آہنگ کرنا',
        ex: 'A brief honest conversation helped both debate partners reconcile before Friday’s round.',
      },
      {
        word: 'overlook',
        ipa: '/ˌəʊ.vəˈlʊk/',
        urdu: 'نظر انداز ہو جانا / چوک جانا',
        ex: 'I accidentally overlooked your revised spreadsheet when compiling our final notes.',
      },
      {
        word: 'clear the air',
        ipa: '/klɪər ði eər/',
        urdu: 'غلط فہمی دور کرنا',
        ex: 'Let us meet for five minutes after class to clear the air and move forward.',
      },
      {
        word: 'own up to',
        ipa: '/əʊn ʌp tuː/',
        urdu: 'اپنی غلطی تسلیم کرنا',
        ex: 'Strong teammates own up to their mistakes quickly instead of shifting blame.',
      },
      {
        word: "put yourself in someone's shoes",
        ipa: '/pʊt jɔːˈself ɪn ˈsʌm.wʌnz ʃuːz/',
        urdu: 'دوسرے کی جگہ خود کو رکھ کر سوچنا',
        ex: "Try to put yourself in someone's shoes before reacting to a hurried message.",
      },
      {
        word: 'make amends',
        ipa: '/meɪk əˈmendz/',
        urdu: 'تلافی کرنا',
        ex: 'Tariq offered to format the entire handout tonight to make amends for missing rehearsal.',
      },
      {
        word: 'meet halfway',
        ipa: '/miːt ˌhɑːfˈweɪ/',
        urdu: 'درمیانی راستہ نکالنا',
        ex: 'Both committees agreed to meet halfway so every club gets fair stage time.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u23-l1',
        unitId: 'u23',
        orderIndex: 1,
        title: 'Delivering a Sincere Apology Without Defensive Excuses',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext: 'School Magazine Room, Lahore',
        targetLanguageFocus:
          'Using the 3-step apology formula (acknowledge impact -> own up to the mistake -> offer concrete amends) without conditional "if you felt" deflections.',
        l1TrapsFocus: [
          '"Sorry if you felt bad, actually I was busy" -> "I apologize for missing the print deadline — I overlooked the reminder and will proofread tonight."',
          '"I am saying sorry for my mistake to you" -> "I owe you an apology for overlooking your edits"',
        ],
        pronunciationWords: ['accountable', 'acknowledge', 'defensive'],
      },
      {
        id: 'u23-l2',
        unitId: 'u23',
        orderIndex: 2,
        title: "Using Calm 'I' Statements Instead of Blaming Language",
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext: 'Robotics Workshop, Islamabad',
        targetLanguageFocus:
          'Replacing accusatory "You always / You never" phrasing with objective "When [event], I felt [impact], and I would appreciate [next step]".',
        l1TrapsFocus: [
          '"You never listen anyone and always spoil the work" -> "When the wiring changed without a quick check-in, I felt frustrated because we lost test time."',
          '"Why you did not inform me?" -> "Could we check in briefly before changing the circuit layout next time?"',
        ],
        pronunciationWords: ['frustration', 'intention', 'overlook'],
      },
      {
        id: 'u23-l3',
        unitId: 'u23',
        orderIndex: 3,
        title: 'Role-Play: Clearing the Air After a Missed Team Deadline',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext: 'Library Study Pod, Karachi',
        targetLanguageFocus:
          'Acknowledging both intention and impact, listening without interrupting, and agreeing on concrete recovery steps to reconcile cleanly.',
        l1TrapsFocus: [
          '"Forget it now, don’t make big issue" -> "I appreciate you sharing how stressed that made you — let us clear the air and split tonight’s checklist."',
          '"It was only miscommunication, not my fault" -> "Even though my intention was not to delay us, I own up to not confirming the time."',
        ],
        pronunciationWords: ['miscommunication', 'reconcile', 'amends'],
      },
      {
        id: 'u23-l4',
        unitId: 'u23',
        orderIndex: 4,
        title: 'Setting Polite Boundaries & Declining Extra Tasks Gracefully',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext: 'Student Council Desk, Peshawar',
        targetLanguageFocus:
          'Saying no warmly using Appreciate -> Honest Boundary -> Constructive Alternative, and writing a concise diplomatic boundary message.',
        l1TrapsFocus: [
          '"No, I cannot do, ask someone else" -> "Thank you for thinking of me, though I cannot take on poster design this week; I can help review the script tomorrow."',
          '"I am having too much workload right now" -> "My schedule is already at full capacity before Friday’s showcase"',
        ],
        pronunciationWords: ['boundary', 'capacity', 'decline'],
      },
      {
        id: 'u23-l5',
        unitId: 'u23',
        orderIndex: 5,
        title: 'Mediating Calmly Between Two Frustrated Teammates',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Pragmatics, Neutral Paraphrasing & De-Escalation',
        pakistaniContext: 'Debate Prep Room, Faisalabad',
        targetLanguageFocus:
          'Paraphrasing both perspectives fairly, naming shared goals, and guiding peers to de-escalate and meet halfway.',
        l1TrapsFocus: [
          '"Stop fighting both of you right now" -> "Let us pause for a moment so each of you can share your perspective without interruption."',
          '"You both are right and wrong" -> "I hear that both of you care deeply about winning fairly — where can we meet halfway?"',
        ],
        pronunciationWords: ['de-escalate', 'mediate', 'perspective'],
      },
      {
        id: 'u23-l6',
        unitId: 'u23',
        orderIndex: 6,
        title: 'Role-Play: Repairing Trust & Setting Fair Team Ground Rules',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'Science Courtyard, Quetta',
        targetLanguageFocus:
          'Turning resolved conflict into clear written commitments, check-in norms, and mutual accountability under live speaking pace.',
        l1TrapsFocus: [
          '"Next time nobody should do mistake" -> "Let us agree on a twenty-four-hour check-in rule so no update gets overlooked."',
          '"We will manage somehow later" -> "Let us write down each commitment clearly so we can all stay accountable."',
        ],
        pronunciationWords: ['commitment', 'agreement', 'halfway'],
      },
      {
        id: 'u23-l7',
        unitId: 'u23',
        orderIndex: 7,
        title: 'Unit 17 Empathy, Apologies & Conflict-Resolution Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext: 'Inter-Campus Peer Mediation Circle, Lahore',
        targetLanguageFocus:
          'Delivering a poised 2-minute conflict-resolution reflection uniting accountable apologies, calm "I" statements, respectful boundaries, and neutral mediation.',
        l1TrapsFocus: [
          '"I apologize that you misunderstood me" -> "I acknowledge my message was unclear, and I want to make amends cleanly."',
          '"Do not take it personally, please" -> "Putting myself in your shoes, I can see why that felt frustrating."',
        ],
        pronunciationWords: ['miscommunication', 'accountable', 'de-escalate'],
      },
    ],
  },
  {
    id: 'u17',
    orderIndex: 18,
    stageDb: 'intermediate',
    stageLabel: 'Intermediate',
    title: 'Media Literacy, Evaluating Claims & Summarizing News',
    focusSkills: 'Reading, Critical Listening & Spoken Summaries',
    summary:
      'Examine headlines critically, distinguish verified reporting from clickbait or bias, and summarize current stories accurately in your own words.',
    whyItMatters:
      'Evaluating sources carefully and reporting facts objectively prepares you for Advanced academic reading and real-world decision-making.',
    speakingTargetMin: 62,
    objectives: [
      'Spot sensational headlines, missing sources, and emotional bias in everyday digital articles.',
      'Report news facts accurately using neutral reporting verbs ("reports", "notes", "estimates").',
      'Deliver an objective 2-minute spoken summary comparing two perspectives on a public topic.',
    ],
    vocab: [
      {
        word: 'headline',
        ipa: '/ˈhed.laɪn/',
        urdu: 'سرخی',
        ex: 'Read past the headline to check whether the article includes real dates and sources.',
      },
      {
        word: 'bias',
        ipa: '/ˈbaɪ.əs/',
        urdu: 'جانبداری / تعصب',
        ex: 'Balanced journalism avoids bias by interviewing people with different viewpoints.',
      },
      {
        word: 'source',
        ipa: '/sɔːs/',
        urdu: 'ذریعہ / ماخذ',
        ex: 'Before sharing weather alerts, check an official meteorological source.',
      },
      {
        word: 'misleading',
        ipa: '/ˌmɪsˈliː.dɪŋ/',
        urdu: 'گمراہ کن',
        ex: 'A cropped photo without context can create a misleading impression online.',
      },
      {
        word: 'verify',
        ipa: '/ˈver.ɪ.faɪ/',
        urdu: 'تصدیق کرنا',
        ex: 'Student editors verify every statistic before printing the campus bulletin.',
      },
      {
        word: 'eyewitness',
        ipa: '/ˈaɪˌwɪt.nəs/',
        urdu: 'عینی شاہد',
        ex: 'The local reporter quoted an eyewitness who saw the flood-relief camp open.',
      },
      {
        word: 'sensational',
        ipa: '/senˈseɪ.ʃən.əl/',
        urdu: 'سنسنی خیز',
        ex: 'Sensational captions rely on shock value rather than verified facts.',
      },
      {
        word: 'cross-check',
        ipa: '/ˌkrɒsˈtʃek/',
        urdu: 'دوسرے ذریعے سے تصدیق کرنا',
        ex: 'Always cross-check breaking claims across at least two reputable outlets.',
      },
      {
        word: 'in context',
        ipa: '/ɪn ˈkɒn.tekst/',
        urdu: 'سیاق و سباق میں',
        ex: 'A quote makes sense only when listeners hear it in context.',
      },
      {
        word: 'fact-check',
        ipa: '/ˈfækt.tʃek/',
        urdu: 'حقائق کی جانچ کرنا',
        ex: 'Our media club meets every Thursday to fact-check trending school-related posts.',
      },
      {
        word: 'objective',
        ipa: '/əbˈdʒek.tɪv/',
        urdu: 'غیر جانبدار / معروضی',
        ex: 'An objective summary presents key facts without adding personal exaggeration.',
      },
      {
        word: 'credibility',
        ipa: '/ˌkred.əˈbɪl.ə.ti/',
        urdu: 'معتبر ہونے کا معیار',
        ex: 'Checking publication dates and named experts helps readers judge a report’s credibility.',
      },
      {
        word: 'exaggerate',
        ipa: '/ɪɡˈzædʒ.ə.reɪt/',
        urdu: 'مبالغہ آرائی کرنا',
        ex: 'Clickbait posts often exaggerate minor school policy updates to attract rapid shares.',
      },
      {
        word: 'evidence',
        ipa: '/ˈev.ɪ.dəns/',
        urdu: 'ثبوت / شواہد',
        ex: 'Responsible journalists require verifiable evidence before publishing any health claim.',
      },
      {
        word: 'take out of context',
        ipa: '/teɪk aʊt əv ˈkɒn.tekst/',
        urdu: 'سیاق و سباق سے ہٹا کر پیش کرنا',
        ex: 'Short viral clips frequently take a speaker’s remark out of context and distort its meaning.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u17-l1',
        unitId: 'u17',
        orderIndex: 1,
        title: 'Separating Verified Facts From Sensational Headlines',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Student Newspaper Editorial Desk — School Media Room, Lahore',
        targetLanguageFocus:
          'Evaluating a claim aloud with structured checks ("Who published it?", "What evidence supports it?", "Is the language neutral or sensational?").',
        l1TrapsFocus: [
          '"Many fake informations spread fast" -> "A lot of false information spreads fast"',
          '"The article is telling that prices fell" -> "The article reports that prices fell"',
        ],
        pronunciationWords: ['headline', 'sensational', 'misleading'],
      },
      {
        id: 'u17-l2',
        unitId: 'u17',
        orderIndex: 2,
        title: 'Using Reported Speech & Neutral Attribution Accurately',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Summarizing a City Air-Quality & Public-Transport Report — Computer Lab, Rawalpindi',
        targetLanguageFocus:
          'Shifting direct quotes cleanly into reported speech ("Officials stated that...", "Residents noted that...") with accurate tense backshift.',
        l1TrapsFocus: [
          '"He said me that the notice was genuine" -> "He told me that the notice was genuine"',
          '"The report mentions about bus routes" -> "The report mentions bus routes"',
        ],
        pronunciationWords: ['objective', 'source', 'eyewitness'],
      },
      {
        id: 'u17-l3',
        unitId: 'u17',
        orderIndex: 3,
        title: 'Role-Play: Fact-Checking Desk Briefing',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'School Radio & Bulletin Fact-Check Team Reviewing a Trending Campus Health Post — Peshawar',
        targetLanguageFocus:
          'Questioning questionable claims diplomatically ("Could we cross-check that figure?"), citing a reliable source, and agreeing on accurate wording.',
        l1TrapsFocus: [
          '"Why did you believed this post?" -> "Why did you believe this post?"',
          '"It is written on internet so it is true" -> "It appears on the internet, so we still need to verify it"',
        ],
        pronunciationWords: ['bias', 'verify', 'reliable'],
      },
      {
        id: 'u17-l4',
        unitId: 'u17',
        orderIndex: 4,
        title: 'Writing a Crisp Objective News Brief',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Covering a Regional Science & Solar-Water Project for the School Gazette — Sialkot',
        targetLanguageFocus:
          'Summarizing Who, What, Where, When, and Why objectively in a 70–110 word news brief without editorializing.',
        l1TrapsFocus: [
          '"According to the report, it says that..." -> "According to the report, ..."',
          '"A new news arrived today" -> "A new report arrived today / New information arrived today"',
        ],
        pronunciationWords: ['gazette', 'summary', 'attribute'],
      },
      {
        id: 'u17-l5',
        unitId: 'u17',
        orderIndex: 5,
        title: 'Detecting Loaded Language, Exaggeration & Out-of-Context Quotes',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Critical Discourse & Bias Repair',
        pakistaniContext:
          'Campus Journalism Workshop — Multan',
        targetLanguageFocus:
          'Spotting emotional exaggeration and cropped clips that take quotes out of context, and rewriting loaded claims into objective, neutral reporting.',
        l1TrapsFocus: [
          '"The post is making too much exaggeration" -> "The post exaggerates a minor update"',
          '"They took his words from context" -> "They took his words out of context"',
        ],
        pronunciationWords: ['exaggerate', 'context', 'neutral'],
      },
      {
        id: 'u17-l6',
        unitId: 'u17',
        orderIndex: 6,
        title: 'Role-Play: Student Newsroom Editorial Verification Huddle',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'School Newsletter Desk — Karachi',
        targetLanguageFocus:
          'Conducting a brisk 6-turn editorial check on a breaking campus story — verifying eyewitness accounts, weighing evidence and source credibility, and locking a fair headline before print.',
        l1TrapsFocus: [
          '"We have strong evidences for this story" -> "We have strong evidence for this story"',
          '"Can we publish without cross-checking?" -> "Should we hold publication until we cross-check both sources?"',
        ],
        pronunciationWords: ['credibility', 'evidence', 'editorial'],
      },
      {
        id: 'u17-l7',
        unitId: 'u17',
        orderIndex: 7,
        title: 'Unit 18 Intermediate Stage Media Literacy & Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 11,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Inter-School Media Literacy & Student Press Colloquium — Auditorium, Quetta',
        targetLanguageFocus:
          'Delivering a 2-minute spoken media brief that summarizes a real news story objectively, flags bias or out-of-context exaggeration, and recommends a verification step.',
        l1TrapsFocus: [
          '"People should verify about the source" -> "People should verify the source"',
          '"The headline is too much misleading" -> "The headline is very misleading"',
        ],
        pronunciationWords: ['credibility', 'exaggerate', 'objective'],
      },
    ],
  },
  {
    id: 'u7',
    orderIndex: 19,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Analytical Reading & Concise Summaries',
    focusSkills: 'Reading, Writing & Vocabulary',
    summary:
      'Read non-fiction articles critically, spot the author’s main argument, and summarize key points in your own words.',
    whyItMatters:
      'Strengthens deep reading comprehension and concise academic writing.',
    speakingTargetMin: 64,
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
      {
        word: 'claim',
        ipa: '/kleɪm/',
        urdu: 'مرکزی دعویٰ',
        ex: 'Identify the author’s main claim before listing the statistics that support it.',
      },
      {
        word: 'paraphrase',
        ipa: '/ˈpær.ə.freɪz/',
        urdu: 'اپنے الفاظ میں مفہوم بیان کرنا',
        ex: 'Paraphrase the solar micro-grid passage accurately without copying full sentences.',
      },
      {
        word: 'concise',
        ipa: '/kənˈsaɪs/',
        urdu: 'مختصر اور جامع',
        ex: 'A concise newsletter digest captures key evidence in under ninety words.',
      },
      {
        word: 'objective',
        ipa: '/əbˈdʒek.tɪv/',
        urdu: 'غیر جانبدار / معروضی',
        ex: 'Maintain an objective reporting tone when summarizing non-fiction science articles.',
      },
      {
        word: 'analyze',
        ipa: '/ˈæn.ə.laɪz/',
        urdu: 'تجزیہ کرنا',
        ex: 'In our Lahore senior library, learners analyze articles on urban tree canopy.',
      },
      {
        word: 'argument',
        ipa: '/ˈɑː.ɡjʊ.mənt/',
        urdu: 'استدلال / دلیل',
        ex: 'Check whether each paragraph adds concrete data to strengthen the author’s argument.',
      },
      {
        word: 'accurate',
        ipa: '/ˈæk.jʊ.rət/',
        urdu: 'درست / صحیح',
        ex: 'Double-check percentages so your spoken summary stays completely accurate.',
      },
      {
        word: 'significant',
        ipa: '/sɪɡˈnɪf.ɪ.kənt/',
        urdu: 'نمایاں / اہم',
        ex: 'Micro-grids led to a significant drop in evening outages across northern villages.',
      },
      {
        word: 'in your own words',
        ipa: '/ɪn jɔːr əʊn wɜːdz/',
        urdu: 'اپنے الفاظ میں',
        ex: 'Restating main points in your own words proves genuine reading comprehension.',
      },
      {
        word: 'point out',
        ipa: '/pɔɪnt aʊt/',
        urdu: 'نشان دہی کرنا',
        ex: 'The author points out that rainwater harvesting lowers summer irrigation costs.',
      },
      {
        word: 'implication',
        ipa: '/ˌɪm.plɪˈkeɪ.ʃən/',
        urdu: 'مضمرات / نتیجہ خیز اثر',
        ex: 'Our research seminar examined the practical implication of hotter urban summers for school timetables.',
      },
      {
        word: 'distinguish',
        ipa: '/dɪˈstɪŋ.ɡwɪʃ/',
        urdu: 'فرق واضح کرنا',
        ex: 'Strong readers distinguish verified statistical trends from an author’s personal interpretation.',
      },
      {
        word: 'credible',
        ipa: '/ˈkred.ə.bəl/',
        urdu: 'معتبر / قابلِ اعتماد',
        ex: 'Citing peer-reviewed municipal records makes your synthesis far more credible.',
      },
      {
        word: 'boil down to',
        ipa: '/bɔɪl daʊn tuː/',
        urdu: 'اصل نکتے یا خلاصے پر آنا',
        ex: 'Both Lahore energy articles ultimately boil down to balancing upfront cost against long-term savings.',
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
        pronunciationWords: ['paraphrase', 'accurate', 'analysis'],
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
        pronunciationWords: ['summary', 'significant', 'microgrid'],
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
          'Condensing a multi-point passage into a neutral 86–108 word summary using concise linking phrases and objective reporting tone.',
        l1TrapsFocus: [
          '"Despite of high costs, solar grew" -> "Despite high costs, solar grew"',
          '"Recent researches prove that..." -> "Recent research shows that..."',
        ],
        pronunciationWords: ['objective', 'concise', 'research'],
      },
      {
        id: 'u7-l5',
        unitId: 'u7',
        orderIndex: 5,
        title: 'Synthesizing Two Articles When Authors Disagree',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Cross-Source Synthesis & Academic Nuance',
        pakistaniContext:
          'University-Prep Research Seminar — Lahore',
        targetLanguageFocus:
          'Comparing two conflicting energy-policy articles cleanly using "distinguish", "implication", "credible", and "boil down to" without taking a biased side prematurely.',
        l1TrapsFocus: [
          '"Both authors are telling opposite things" -> "While Author A emphasizes upfront cost, Author B highlights long-term savings"',
          '"The implication is depending on budget" -> "The practical implication depends on municipal funding"',
        ],
        pronunciationWords: ['implication', 'distinguish', 'credible'],
      },
      {
        id: 'u7-l6',
        unitId: 'u7',
        orderIndex: 6,
        title: 'Role-Play: Co-Presenting a 2-Minute Research Brief & Defending Sources',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Inter-Collegiate Reading Colloquium — Islamabad',
        targetLanguageFocus:
          'Co-presenting a crisp two-source reading brief and defending source credibility live using "evidence", "claim", "paraphrase", "concise", and "significant".',
        l1TrapsFocus: [
          '"This author has many evidences" -> "This study presents credible, verifiable evidence"',
          '"Let me paraphrase about his claim" -> "Let me paraphrase his central claim concisely"',
        ],
        pronunciationWords: ['colloquium', 'citation', 'clarify'],
      },
      {
        id: 'u7-l7',
        unitId: 'u7',
        orderIndex: 7,
        title: 'Unit 19 Analytical Reading & Synthesis Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Inter-School Academic Reading Colloquium — Main Auditorium, Quetta',
        targetLanguageFocus:
          'Synthesizing two credible claims, concrete evidence, practical implications, and a concise paraphrased spoken + written summary.',
        l1TrapsFocus: [
          '"One of the main reason is..." -> "One of the main reasons is..."',
          '"It is depending on local rainfall" -> "It depends on local rainfall"',
        ],
        pronunciationWords: ['evidence', 'implication', 'distinguish'],
      },
    ],
  },
  {
    id: 'u8',
    orderIndex: 20,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Wellbeing, Expressions & Class Debate',
    focusSkills: 'Speaking, Vocabulary & Critical Thinking',
    summary:
      'Use natural everyday expressions, support peers empathetically, and defend balanced arguments calmly in extended debate.',
    whyItMatters:
      'Helps you move from prepared answers to fluent, independent English conversation.',
    speakingTargetMin: 66,
    objectives: [
      'Use everyday English expressions naturally in conversation.',
      'Respond politely to a counter-argument during a structured debate.',
    ],
    vocab: [
      {
        word: 'wellbeing',
        ipa: '/ˌwelˈbiː.ɪŋ/',
        urdu: 'فلاح و بہبود / تندرستی',
        ex: 'Healthy sleep and screen limits protect student wellbeing during busy exam weeks.',
      },
      {
        word: 'empathetic',
        ipa: '/ˌem.pəˈθet.ɪk/',
        urdu: 'ہمدردانہ',
        ex: 'An empathetic classmate listens calmly before offering gentle advice.',
      },
      {
        word: 'perspective',
        ipa: '/pəˈspek.tɪv/',
        urdu: 'نقطۂ نظر',
        ex: 'Respecting your opponent’s perspective makes a parliamentary debate far stronger.',
      },
      {
        word: 'counterargument',
        ipa: '/ˈkaʊn.tərˌɑː.ɡjʊ.mənt/',
        urdu: 'جوابی دلیل',
        ex: 'Acknowledge a valid point briefly before delivering a focused counterargument.',
      },
      {
        word: 'overwhelmed',
        ipa: '/ˌəʊ.vəˈwelmd/',
        urdu: 'دباؤ کا شکار',
        ex: 'When a friend feels overwhelmed before speeches, break the task into small steps.',
      },
      {
        word: 'reassure',
        ipa: '/ˌriː.əˈʃʊər/',
        urdu: 'تسلی دینا',
        ex: 'Warm peer feedback helps reassure nervous speakers right before going on stage.',
      },
      {
        word: 'nevertheless',
        ipa: '/ˌnev.ə.ðəˈles/',
        urdu: 'اس کے باوجود',
        ex: 'Digital study apps save time; nevertheless, late-night screens can disrupt rest.',
      },
      {
        word: 'consequently',
        ipa: '/ˈkɒn.sɪ.kwənt.li/',
        urdu: 'نتیجتاً',
        ex: 'Many students cut evening screen time; consequently, their morning focus improved.',
      },
      {
        word: 'take a breather',
        ipa: '/teɪk ə ˈbriː.ðər/',
        urdu: 'تھوڑا دم لینا / آرام کرنا',
        ex: 'Let us take a breather in the shaded courtyard before starting our next revision block.',
      },
      {
        word: 'step by step',
        ipa: '/step baɪ step/',
        urdu: 'قدم بہ قدم',
        ex: 'Tackling tough exam topics step by step replaces stress with steady progress.',
      },
      {
        word: 'respectfully disagree',
        ipa: '/rɪˈspekt.fəl.i ˌdɪs.əˈɡriː/',
        urdu: 'ادب سے اختلاف کرنا',
        ex: 'Strong debaters respectfully disagree with an idea without ever attacking a person.',
      },
      {
        word: 'concede',
        ipa: '/kənˈsiːd/',
        urdu: 'جزوی طور پر تسلیم کرنا',
        ex: 'In parliamentary debate, it is wise to concede an opponent’s strongest detail before rebutting.',
      },
      {
        word: 'rebuttal',
        ipa: '/rɪˈbʌt.əl/',
        urdu: 'مدلل جوابی دلیل',
        ex: 'A focused rebuttal addresses the logic of a claim calmly rather than raising your voice.',
      },
      {
        word: 'burnout',
        ipa: '/ˈbɜːn.aʊt/',
        urdu: 'شدید ذہنی و جسمانی تھکن',
        ex: 'Scheduling rest days prevents exam-season burnout and protects sustained academic focus.',
      },
      {
        word: 'find middle ground',
        ipa: '/faɪnd ˈmɪd.əl ɡraʊnd/',
        urdu: 'درمیانی متوازن راستہ نکالنا',
        ex: 'Student debaters in Karachi helped both houses find middle ground on guided tablet use.',
      },
    ],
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
        title: 'Steelmanning Opposing Views & Making Principled Concessions',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Advanced Parliamentary Concession & Rebuttal',
        pakistaniContext:
          'Campus Parliamentary Debate Society — Karachi',
        targetLanguageFocus:
          'Restating an opponent’s strongest case fairly before delivering a measured rebuttal and finding middle ground using "concede", "rebuttal", "perspective", and "find middle ground".',
        l1TrapsFocus: [
          '"Although you have a point, but I reject it" -> "Although I concede that point, the stronger evidence suggests..."',
          '"Your side has zero logic" -> "While I respect that perspective, let us examine the wider trade-off"',
        ],
        pronunciationWords: ['concede', 'rebuttal', 'principled'],
      },
      {
        id: 'u8-l6',
        unitId: 'u8',
        orderIndex: 6,
        title: 'Role-Play: Debate Cross-Examination on Academic Pressure & Burnout',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Youth Wellbeing Forum — Peshawar',
        targetLanguageFocus:
          'Navigating rapid 6-turn debate cross-examination calmly on study hours vs. student burnout using "burnout", "wellbeing", "counterargument", "empathetic", and "respectfully disagree".',
        l1TrapsFocus: [
          '"Long coaching hours are making burnout" -> "Excessive coaching hours contribute to student burnout"',
          '"I am disagreeing completely with your claim" -> "I respectfully disagree with that assumption because..."',
        ],
        pronunciationWords: ['burnout', 'examination', 'pressure'],
      },
      {
        id: 'u8-l7',
        unitId: 'u8',
        orderIndex: 7,
        title: 'Unit 20 Structured Debate & Empathetic Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Capstone Debate & Peer Feedback Showcase — School Auditorium, Lahore',
        targetLanguageFocus:
          'Delivering an independent 2–3 minute balanced argument with principled concessions, calm rebuttal, and empathetic wellbeing reflection.',
        l1TrapsFocus: [
          '"According to my opinion" -> "In my opinion"',
          '"Let us discuss on wellbeing" -> "Let us discuss wellbeing"',
        ],
        pronunciationWords: ['concede', 'rebuttal', 'wellbeing'],
      },
    ],
  },
  {
    id: 'u18',
    orderIndex: 21,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Persuasive Pitching, Community Entrepreneurship & Impact',
    focusSkills: 'Speaking, Persuasive Structure & Social Impact',
    summary:
      'Design and pitch practical community ventures—from solar repair kiosks to textbook exchanges—using persuasive framing, clear impact metrics, and confident Q&A.',
    whyItMatters:
      'Pitching an idea concisely with real social impact prepares you for youth competitions, university showcases, and community leadership.',
    speakingTargetMin: 66,
    objectives: [
      'Pitch a community initiative in 2–3 minutes using Problem -> Solution -> Measurable Impact -> Call to Action.',
      'Defend feasibility, cost, and sustainability calmly during panel Q&A.',
      'Write a persuasive executive pitch summary that inspires partners and mentors.',
    ],
    vocab: [
      {
        word: 'venture',
        ipa: '/ˈven.tʃər/',
        urdu: 'کاروباری یا سماجی اقدام',
        ex: 'Students launched a low-cost recycled-notebook venture for local primary schools.',
      },
      {
        word: 'prototype',
        ipa: '/ˈprəʊ.tə.taɪp/',
        urdu: 'ابتدائی نمونہ',
        ex: 'Our team tested a solar charging prototype before pitching to community mentors.',
      },
      {
        word: 'scalable',
        ipa: '/ˈskeɪ.lə.bəl/',
        urdu: 'وسعت کے قابل',
        ex: 'A peer-led textbook exchange is scalable across every campus in the district.',
      },
      {
        word: 'impact',
        ipa: '/ˈɪm.pækt/',
        urdu: 'اثر / مثبت تبدیلی',
        ex: 'Track measurable impact, such as how many families save electricity each month.',
      },
      {
        word: 'stakeholder',
        ipa: '/ˈsteɪkˌhəʊl.dər/',
        urdu: 'فریقِ کار / متعلقہ فرد',
        ex: 'Teachers, parents, and local artisans are key stakeholders in a school craft fair.',
      },
      {
        word: 'viable',
        ipa: '/ˈvaɪ.ə.bəl/',
        urdu: 'عملی اور پائیدار',
        ex: 'Keeping material costs under five hundred rupees makes the kit financially viable.',
      },
      {
        word: 'revenue',
        ipa: '/ˈrev.ə.njuː/',
        urdu: 'آمدنی',
        ex: 'Modest revenue from campus tote bags funds free stationery for younger learners.',
      },
      {
        word: 'pitch an idea',
        ipa: '/pɪtʃ ən aɪˈdɪə/',
        urdu: 'تجویز مؤثر انداز میں پیش کرنا',
        ex: 'Each finalist had three minutes to pitch an idea to the entrepreneurship jury.',
      },
      {
        word: 'bridge the gap',
        ipa: '/brɪdʒ ðə ɡæp/',
        urdu: 'خلا پُر کرنا',
        ex: 'Weekend digital-literacy circles help bridge the gap for first-time computer users.',
      },
      {
        word: 'break even',
        ipa: '/breɪk ˈiː.vən/',
        urdu: 'لاگت پوری کرنا',
        ex: 'Our student cooperative expects to break even within its first two months.',
      },
      {
        word: 'resourceful',
        ipa: '/rɪˈzɔːs.fəl/',
        urdu: 'ذہین اور وسائل کا بہتر استعمال کرنے والا',
        ex: 'Resourceful founders test simple solutions before asking for large grants.',
      },
      {
        word: 'sustainable',
        ipa: '/səˈsteɪ.nə.bəl/',
        urdu: 'پائیدار / دیرپا',
        ex: 'Training two junior co-leads each term keeps our textbook cooperative sustainable long after seniors graduate.',
      },
      {
        word: 'accountability',
        ipa: '/əˌkaʊn.təˈbɪl.ə.ti/',
        urdu: 'جوابدہی',
        ex: 'Publishing monthly receipts on the school noticeboard ensures transparent financial accountability.',
      },
      {
        word: 'trade-off',
        ipa: '/ˈtreɪd.ɒf/',
        urdu: 'توازن / ایک فائدے کے بدلے دوسری رعایت',
        ex: 'Our mentors praised how honestly we weighed the trade-off between faster growth and strict quality checks.',
      },
      {
        word: 'scale up',
        ipa: '/skeɪl ʌp/',
        urdu: 'دائرہ کار وسیع کرنا',
        ex: 'Once the Faisalabad pilot runs smoothly for one term, we plan to scale up to five neighbouring schools.',
      },
    ],
    requiresCheckpoint: false,
    lessons: [
      {
        id: 'u18-l1',
        unitId: 'u18',
        orderIndex: 1,
        title: 'Framing a Compelling Problem & Value Proposition',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Youth Social Entrepreneurship Incubator Kickoff — Innovation Lab, Karachi',
        targetLanguageFocus:
          'Hooking listeners with a real community pain point and articulating a crisp one-sentence value proposition ("We help X solve Y by...").',
        l1TrapsFocus: [
          '"Our project is basically for helping students" -> "Our project helps students by..."',
          '"We want to do a startup" -> "We want to launch / build a social venture"',
        ],
        pronunciationWords: ['venture', 'prototype', 'scalable'],
      },
      {
        id: 'u18-l2',
        unitId: 'u18',
        orderIndex: 2,
        title: 'Explaining Costs, Feasibility & Measurable Impact',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Budget Review for a Student Eco-Bag & Book-Swap Cooperative — Classroom, Faisalabad',
        targetLanguageFocus:
          'Using precise impact language ("reduces waste by...", "reaches 120 households") and second conditionals ("If we partnered with local shops, we could...").',
        l1TrapsFocus: [
          '"If we would get funding, we will expand" -> "If we received funding, we would expand"',
          '"We will return back the seed grant" -> "We will repay the seed grant"',
        ],
        pronunciationWords: ['viable', 'revenue', 'stakeholder'],
      },
      {
        id: 'u18-l3',
        unitId: 'u18',
        orderIndex: 3,
        title: 'Role-Play: Pitching to a Community Mentor Panel',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'National Youth Impact Pitch Showcase — Auditorium Stage, Islamabad',
        targetLanguageFocus:
          'Delivering a crisp 90-second opening pitch and fielding tough mentor questions about quality control and volunteer retention gracefully.',
        l1TrapsFocus: [
          '"We are having zero competitors" -> "Our approach differs from existing options because..."',
          '"This idea is 100 percent guaranteed success" -> "Our pilot results suggest strong potential"',
        ],
        pronunciationWords: ['impact', 'resourceful', 'potential'],
      },
      {
        id: 'u18-l4',
        unitId: 'u18',
        orderIndex: 4,
        title: 'Writing a Concise Executive Pitch Summary',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Submitting a One-Paragraph Venture Proposal for a School Seed-Grant Fund — Lahore',
        targetLanguageFocus:
          'Blending persuasive precision with realistic evidence in an 86–108 word executive summary suitable for mentors and school leaders.',
        l1TrapsFocus: [
          '"Beside lowering costs, it saves paper" -> "Besides lowering costs, it saves paper"',
          '"Each stakeholders benefit from it" -> "Every stakeholder benefits from it"',
        ],
        pronunciationWords: ['executive', 'cooperative', 'budget'],
      },
      {
        id: 'u18-l5',
        unitId: 'u18',
        orderIndex: 5,
        title: 'Addressing Risks, Trade-Offs & Tough Mentor Objections',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Risk Mitigation & Transparent Trade-Off Framing',
        pakistaniContext:
          'Social Impact Incubator — Lahore',
        targetLanguageFocus:
          'Responding honestly to tough mentor questions about supply risks, succession, and budget trade-offs using "trade-off", "accountability", "sustainable", and "viable".',
        l1TrapsFocus: [
          '"There are no any risks in our model" -> "Every venture carries a practical trade-off; here is how we manage quality and accountability"',
          '"We will keep strict checking on money" -> "We maintain transparent financial accountability through monthly audits"',
        ],
        pronunciationWords: ['sustainable', 'accountability', 'objection'],
      },
      {
        id: 'u18-l6',
        unitId: 'u18',
        orderIndex: 6,
        title: 'Role-Play: Partnering With a Local School for a Pilot Launch',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Community Stakeholder Roundtable — Faisalabad',
        targetLanguageFocus:
          'Negotiating a win-win 6-week pilot launch with a local school head and parent association using "stakeholder", "prototype", "scale up", "bridge the gap", and "impact".',
        l1TrapsFocus: [
          '"We want to do a partnership with your campus" -> "We would love to partner with your campus on a low-risk six-week pilot"',
          '"After pilot we will scale up fastly" -> "Once the pilot proves viable, we plan to scale up responsibly"',
        ],
        pronunciationWords: ['roundtable', 'partnership', 'pilot'],
      },
      {
        id: 'u18-l7',
        unitId: 'u18',
        orderIndex: 7,
        title: 'Unit 21 Persuasive Pitching & Impact Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Community Changemakers Demo Day — Main Hall, Sialkot',
        targetLanguageFocus:
          'Delivering a confident 2–3 minute end-to-end venture pitch with clear impact metrics, transparent accountability, and poised Q&A handling.',
        l1TrapsFocus: [
          '"We aim on scaling this project" -> "We aim to scale this project"',
          '"It gives a big impact to families" -> "It has a meaningful impact on families"',
        ],
        pronunciationWords: ['accountability', 'sustainable', 'scalable'],
      },
    ],
  },
  {
    id: 'u19',
    orderIndex: 22,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Academic Discussion, Interpreting Data & Cause-Effect',
    focusSkills: 'Speaking, Analytical Reasoning & Academic Precision',
    summary:
      'Interpret charts, survey tables, and environmental data aloud, explain cause-and-effect chains carefully, and qualify claims like a young researcher.',
    whyItMatters:
      'Explaining data trends accurately without overclaiming is a hallmark of Advanced academic and professional English.',
    speakingTargetMin: 66,
    objectives: [
      'Describe trends in charts and survey tables accurately using precise verbs ("rose steadily", "declined sharply", "remained stable").',
      'Distinguish correlation from cause-and-effect using careful hedging ("suggests", "contributes to", "is linked to").',
      'Lead a 2–3 minute analytical briefing explaining a multi-factor school or city trend.',
    ],
    vocab: [
      {
        word: 'trend',
        ipa: '/trend/',
        urdu: 'رجحان',
        ex: 'The five-year chart shows a steady upward trend in solar adoption across Punjab.',
      },
      {
        word: 'fluctuate',
        ipa: '/ˈflʌk.tʃu.eɪt/',
        urdu: 'اتار چڑھاؤ آنا',
        ex: 'Monthly rainfall figures fluctuate sharply between dry winters and monsoon peaks.',
      },
      {
        word: 'correlation',
        ipa: '/ˌkɒr.əˈleɪ.ʃən/',
        urdu: 'باہمی تعلق',
        ex: 'Our class survey found a clear correlation between daily reading time and writing clarity.',
      },
      {
        word: 'contributing factor',
        ipa: '/kənˈtrɪb.juː.tɪŋ ˈfæk.tər/',
        urdu: 'معاون عنصر',
        ex: 'Shaded footpaths are one contributing factor behind cooler neighbourhood temperatures.',
      },
      {
        word: 'consequently',
        ipa: '/ˈkɒn.sɪ.kwənt.li/',
        urdu: 'نتیجتاً',
        ex: 'Bus schedules became more reliable; consequently, morning tardiness dropped by half.',
      },
      {
        word: 'significant',
        ipa: '/sɪɡˈnɪf.ɪ.kənt/',
        urdu: 'نمایاں / اہم',
        ex: 'Switching to LED classroom lights led to a significant drop in monthly electricity bills.',
      },
      {
        word: 'steady',
        ipa: '/ˈsted.i/',
        urdu: 'مسلسل / مستحکم',
        ex: 'Library book borrowing showed steady growth across all three terms.',
      },
      {
        word: 'draw a conclusion',
        ipa: '/drɔː ə kənˈkluː.ʒən/',
        urdu: 'نتیجہ اخذ کرنا',
        ex: 'Collect a wider sample before drawing a conclusion from just five interviews.',
      },
      {
        word: 'account for',
        ipa: '/əˈkaʊnt fɔːr/',
        urdu: 'کی وجہ بننا / حصہ ہونا',
        ex: 'Cooling fans and lab computers account for nearly sixty percent of daytime power use.',
      },
      {
        word: 'point to',
        ipa: '/pɔɪnt tuː/',
        urdu: 'کی طرف اشارہ کرنا',
        ex: 'Both water-meter readings point to a leak near the eastern garden tap.',
      },
      {
        word: 'methodology',
        ipa: '/ˌmeθ.əˈdɒl.ə.dʒi/',
        urdu: 'تحقیقی طریقہ کار',
        ex: 'State your survey methodology clearly so classmates know how data was gathered.',
      },
      {
        word: 'limitation',
        ipa: '/ˌlɪm.ɪˈteɪ.ʃən/',
        urdu: 'تحقیق کی حدود یا کمی',
        ex: 'Acknowledging one sample limitation openly makes an academic presentation far more credible.',
      },
      {
        word: 'plausible',
        ipa: '/ˈplɔː.zə.bəl/',
        urdu: 'معقول / قرینِ قیاس',
        ex: 'Seasonal exam schedules offer a plausible explanation for the brief dip in library visits.',
      },
      {
        word: 'discrepancy',
        ipa: '/dɪˈskrep.ən.si/',
        urdu: 'اعداد و شمار میں فرق یا تضاد',
        ex: 'Our science team spotted a clear discrepancy between morning and afternoon thermometer logs.',
      },
      {
        word: 'rule out',
        ipa: '/ruːl aʊt/',
        urdu: 'امکان خارج کرنا',
        ex: 'Testing sensor calibration let researchers rule out faulty wiring as the cause of the outlier.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u19-l1',
        unitId: 'u19',
        orderIndex: 1,
        title: 'Describing Charts, Surveys & Key Trends Aloud',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Presenting a Campus Reading-Hours & Electricity-Use Survey — Computer Lab, Lahore',
        targetLanguageFocus:
          'Describing visual data cleanly with Overview -> Key High/Low -> Notable Comparison using accurate trend verbs and adverbs.',
        l1TrapsFocus: [
          '"The graph is showing that usage increased" -> "The graph shows that usage increased"',
          '"The data are proving my guess" -> "The data suggests / indicates a clear pattern"',
        ],
        pronunciationWords: ['fluctuate', 'significant', 'trend'],
      },
      {
        id: 'u19-l2',
        unitId: 'u19',
        orderIndex: 2,
        title: 'Explaining Cause-Effect Chains With Careful Hedging',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'Environmental Science Seminar on Urban Heat & Tree Canopy — Science Wing, Multan',
        targetLanguageFocus:
          'Linking causes and effects precisely ("leads to", "stems from", "consequently") while avoiding rigid overstatements with hedging ("tends to", "may contribute to").',
        l1TrapsFocus: [
          '"Due to temperatures rose, water demand grew" -> "Because temperatures rose, water demand grew / Due to rising temperatures..."',
          '"This results into higher costs" -> "This results in higher costs"',
        ],
        pronunciationWords: ['consequently', 'correlation', 'methodology'],
      },
      {
        id: 'u19-l3',
        unitId: 'u19',
        orderIndex: 3,
        title: 'Role-Play: Academic Research Seminar & Peer Critique',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Inter-School Student Research Symposium on Clean Water & Transit — Seminar Hall, Islamabad',
        targetLanguageFocus:
          'Asking constructive analytical questions ("Could another factor explain that drop?") and refining conclusions collaboratively.',
        l1TrapsFocus: [
          '"Your survey is having small sample" -> "Your survey has a small sample size"',
          '"I want to ask what does this number mean?" -> "Could you clarify what this figure represents?"',
        ],
        pronunciationWords: ['symposium', 'clarify', 'sample'],
      },
      {
        id: 'u19-l4',
        unitId: 'u19',
        orderIndex: 4,
        title: 'Writing an Evidence-Backed Cause-and-Effect Analysis',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Preparing an Analytical Brief on Student Commute & Study Focus — Library, Hyderabad',
        targetLanguageFocus:
          'Synthesizing two data points, one primary cause-effect mechanism, and a measured conclusion in an 86–108 word analytical paragraph.',
        l1TrapsFocus: [
          '"Moreover, it also affects on focus" -> "Moreover, it affects focus"',
          '"In conclusion, we can say that definitely..." -> "In conclusion, the evidence suggests that..."',
        ],
        pronunciationWords: ['steady', 'conclusion', 'analytical'],
      },
      {
        id: 'u19-l5',
        unitId: 'u19',
        orderIndex: 5,
        title: 'Acknowledging Sample Limitations & Avoiding Overgeneralization',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Methodological Rigour & Measured Academic Hedging',
        pakistaniContext:
          'Environmental Data Seminar — Islamabad',
        targetLanguageFocus:
          'Qualifying findings transparently by stating sample limitations, testing plausible alternative explanations, and spotting discrepancies using "limitation", "plausible", "discrepancy", and "rule out".',
        l1TrapsFocus: [
          '"This proves 100 percent for every city" -> "While these results suggest a clear local trend, one limitation is our single-campus sample"',
          '"We cannot rule off weather factors" -> "We cannot rule out seasonal weather as a plausible contributing factor"',
        ],
        pronunciationWords: ['limitation', 'plausible', 'discrepancy'],
      },
      {
        id: 'u19-l6',
        unitId: 'u19',
        orderIndex: 6,
        title: 'Role-Play: Defending Survey Methodology & Explaining Outliers',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Science & Economics Poster Defense — Multan',
        targetLanguageFocus:
          'Defending a research poster calmly under live judge questioning — explaining an anomalous outlier, distinguishing correlation from causation, and qualifying conclusions using "methodology", "correlation", "contributing factor", "account for", and "draw a conclusion".',
        l1TrapsFocus: [
          '"That strange dot is just a mistake" -> "That outlier likely reflects a plausible contributing factor during exam week"',
          '"Correlation means direct cause" -> "Correlation highlights a link, though we must verify methodology before drawing a causal conclusion"',
        ],
        pronunciationWords: ['outlier', 'contributing', 'defense'],
      },
      {
        id: 'u19-l7',
        unitId: 'u19',
        orderIndex: 7,
        title: 'Unit 22 Academic Data & Cause-Effect Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'Young Researchers Analytical Briefing — Conference Room, Karachi',
        targetLanguageFocus:
          'Delivering a structured 2–3 minute data interpretation and cause-effect synthesis with accurate hedging, sample limitations, and clear signposting.',
        l1TrapsFocus: [
          '"There is a rapid increase of solar use" -> "There has been a rapid increase in solar use"',
          '"Because of lack of shade, so streets heat up" -> "Because of limited shade, streets heat up"',
        ],
        pronunciationWords: ['methodology', 'limitation', 'discrepancy'],
      },
    ],
  },
  {
    id: 'u24',
    orderIndex: 23,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Modern Workplace, University & Digital Professional Oracy',
    focusSkills: 'Professional Standups, Feedback & Leadership',
    summary:
      'Lead crisp 90-second standups, exchange constructive peer feedback, flag timeline risks transparently, write executive action-item recaps, and chair focused hybrid meetings.',
    whyItMatters:
      'University labs, internships, and modern Pakistani tech and global workplaces reward speakers who stay concise, transparent, and solution-oriented on live and hybrid calls.',
    speakingTargetMin: 68,
    objectives: [
      'Deliver concise 90-second progress standups naming deliverables, milestones, and blockers without rambling.',
      'Give and receive constructive feedback, escalate timeline risks early, and navigate hybrid call audio lag gracefully.',
      'Chair a timed decision meeting and write an executive recap with clear owners, action items, and alignment.',
    ],
    vocab: [
      {
        word: 'agenda',
        ipa: '/əˈdʒen.də/',
        urdu: 'ایجنڈا / کارروائی کی فہرست',
        ex: 'Sharing a three-point agenda before the call keeps every speaker focused.',
      },
      {
        word: 'blocker',
        ipa: '/ˈblɒk.ər/',
        urdu: 'رکاوٹ / کام روکنے والا مسئلہ',
        ex: 'Our main blocker today is waiting for sensor calibration data from the lab.',
      },
      {
        word: 'deliverable',
        ipa: '/dɪˈlɪv.ər.ə.bəl/',
        urdu: 'طے شدہ حتمی کام',
        ex: 'Each intern owns one measurable deliverable before Friday’s demo review.',
      },
      {
        word: 'milestone',
        ipa: '/ˈmaɪl.stəʊn/',
        urdu: 'اہم سنگِ میل',
        ex: 'Completing user testing in Islamabad marked our second major project milestone.',
      },
      {
        word: 'constructive',
        ipa: '/kənˈstrʌk.tɪv/',
        urdu: 'تعمیری',
        ex: 'Constructive feedback focuses on specific evidence and clear next steps rather than personal criticism.',
      },
      {
        word: 'transparent',
        ipa: '/trænˈspær.ənt/',
        urdu: 'شفاف / کھلا اور واضح',
        ex: 'Being transparent about a schedule risk early gives mentors time to adjust scope.',
      },
      {
        word: 'concise',
        ipa: '/kənˈsaɪs/',
        urdu: 'مختصر اور جامع',
        ex: 'A concise ninety-second briefing respects everyone’s time while highlighting key risks.',
      },
      {
        word: 'escalate',
        ipa: '/ˈes.kə.leɪt/',
        urdu: 'بالا سطح پر آگاہ کرنا',
        ex: 'If the server outage continues past noon, we will escalate the issue to the lead engineer.',
      },
      {
        word: 'align',
        ipa: '/əˈlaɪn/',
        urdu: 'ہم آہنگ ہونا / متفق ہونا',
        ex: 'Let us align on top priorities before assigning individual research tasks.',
      },
      {
        word: 'bandwidth',
        ipa: '/ˈbænd.wɪdθ/',
        urdu: 'کام کی گنجائش / دستیاب وقت',
        ex: 'Right now our design team does not have the bandwidth to add two extra screens before launch.',
      },
      {
        word: 'action item',
        ipa: '/ˈæk.ʃən ˌaɪ.təm/',
        urdu: 'عملی ذمہ داری / طے شدہ قدم',
        ex: 'Every action item in our recap includes one clear owner and a firm due date.',
      },
      {
        word: 'circle back',
        ipa: '/ˈsɜː.kəl bæk/',
        urdu: 'دوبارہ رابطہ یا رجوع کرنا',
        ex: 'Let me check the budget figures and circle back to you by four o’clock.',
      },
      {
        word: 'walk through',
        ipa: '/wɔːk θruː/',
        urdu: 'مرحلہ وار وضاحت کرنا',
        ex: 'Zain will walk through the prototype dashboard in three minutes before we vote.',
      },
      {
        word: 'keep in the loop',
        ipa: '/kiːp ɪn ðə luːp/',
        urdu: 'باخبر رکھنا',
        ex: 'Please keep our Karachi coordinator in the loop whenever delivery dates shift.',
      },
      {
        word: 'wrap up',
        ipa: '/ræp ʌp/',
        urdu: 'مختصر خلاصے کے ساتھ ختم کرنا',
        ex: 'To wrap up on schedule, let us confirm all three owners and next Tuesday’s checkpoint.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u24-l1',
        unitId: 'u24',
        orderIndex: 1,
        title: 'Running a Crisp 90-Second Standup: Progress, Plans & Blockers',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext: 'University Innovation Lab, Islamabad',
        targetLanguageFocus:
          'Structuring concise standup updates (Completed -> Next Deliverable -> Blocker & Ask) with crisp tense shifts and zero rambling.',
        l1TrapsFocus: [
          '"Yesterday I was doing work on slides and today also I am doing same" -> "Yesterday I finalized the survey slides; today I am testing the prototype, and my one blocker is lab Wi-Fi access."',
          '"Kindly do the needful for our data" -> "Could you share the verified CSV file by two o’clock so we stay on track?"',
        ],
        pronunciationWords: ['blocker', 'deliverable', 'concise'],
      },
      {
        id: 'u24-l2',
        unitId: 'u24',
        orderIndex: 2,
        title: 'Giving & Receiving Constructive Peer Feedback Without Ego',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext: 'Research & Design Seminar, Lahore',
        targetLanguageFocus:
          'Delivering observation-based feedback (Strength -> Specific Evidence -> Concrete Suggestion) and receiving critique with curiosity rather than defensiveness.',
        l1TrapsFocus: [
          '"Your chart is totally confusing and weak" -> "Your headline insight is clear, and simplifying the color legend would make the chart faster to scan."',
          '"Actually you didn’t understand my concept" -> "Thank you for flagging that — let me walk through how we can make that chart clearer."',
        ],
        pronunciationWords: ['constructive', 'transparent', 'feedback'],
      },
      {
        id: 'u24-l3',
        unitId: 'u24',
        orderIndex: 3,
        title: 'Role-Play: Flagging a Timeline Risk Early & Negotiating Scope',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext: 'Hybrid Internship Video Call, Karachi',
        targetLanguageFocus:
          'Escalating a milestone risk transparently with options (Protect Core Deliverable vs. Defer Stretch Feature) rather than hiding delays until the deadline.',
        l1TrapsFocus: [
          '"Everything is fine, we will try somehow" -> "To be transparent, our current bandwidth puts the bonus dashboard at risk — I recommend shipping the core deliverable Friday and moving analytics to Tuesday."',
          '"We are stuck since three days" -> "We have been blocked on API access for three days, so I want to escalate this early."',
        ],
        pronunciationWords: ['milestone', 'escalate', 'bandwidth'],
      },
      {
        id: 'u24-l4',
        unitId: 'u24',
        orderIndex: 4,
        title: 'Writing & Presenting Executive Meeting Recaps With Action Items',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext: 'Symposium Committee, Multan',
        targetLanguageFocus:
          'Summarizing decisions, named owners, and due dates in concise executive prose and delivering a 60-second wrap-up aloud.',
        l1TrapsFocus: [
          '"Please find attached herewith the minutes of meeting for your kind perusal" -> "Here is a concise recap of today’s decisions and action items with owners and due dates."',
          '"Someone should confirm the venue soon" -> "Action item: Hina will confirm the auditorium booking by Wednesday at 3 PM and keep the committee in the loop."',
        ],
        pronunciationWords: ['agenda', 'align', 'summary'],
      },
      {
        id: 'u24-l5',
        unitId: 'u24',
        orderIndex: 5,
        title: 'Remote & Hybrid Call Etiquette: Audio-Lag Recovery & Clarity',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Pragmatics, Digital Turn-Taking & Audio Recovery',
        pakistaniContext: 'Cross-City University Project Call, Peshawar',
        targetLanguageFocus:
          'Handling frozen audio, overlapping speakers, and screen-share transitions smoothly using polite verbal signposts.',
        l1TrapsFocus: [
          '"Hello? Hello? Am I audible or not? Voice is cutting!" -> "Apologies — your audio broke up for a moment on that last milestone; could you repeat the timeline?"',
          '"Wait, let me speak first!" -> "Go ahead, Bilal — I will jump in right after you finish your point."',
        ],
        pronunciationWords: ['microphone', 'connection', 'clarify'],
      },
      {
        id: 'u24-l6',
        unitId: 'u24',
        orderIndex: 6,
        title: 'Role-Play: Chairing a 5-Minute Decision Meeting Under Pressure',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext: 'National Hackathon Briefing Room, Lahore',
        targetLanguageFocus:
          'Opening with a crisp agenda, parking tangents politely ("circle back"), aligning teammates on one decision, and wrapping up with verified action items.',
        l1TrapsFocus: [
          '"Stop talking off-topic, time is finishing" -> "Great point — let us park that for after the demo and circle back so we align on today’s core priority."',
          '"Okay meeting is over, bye" -> "To wrap up, we are aligned on option two; every owner has their action item, and I will keep our mentor in the loop."',
        ],
        pronunciationWords: ['decision', 'priority', 'consensus'],
      },
      {
        id: 'u24-l7',
        unitId: 'u24',
        orderIndex: 7,
        title: 'Unit 23 Professional, University & Digital Oracy Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 18,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext: 'National University & Internship Readiness Forum, Islamabad',
        targetLanguageFocus:
          'Delivering a poised 3-minute executive briefing combining concise standup progress, transparent risk escalation, constructive feedback, and verified action items.',
        l1TrapsFocus: [
          '"We have discussed about the deliverables and will revert back soon" -> "We aligned on all three deliverables and will circle back with verified test metrics by Thursday."',
          '"Kindly do the needful before deadline" -> "Please review the attached draft by noon so we stay aligned for our Friday milestone."',
        ],
        pronunciationWords: ['deliverable', 'constructive', 'transparent'],
      },
    ],
  },
  {
    id: 'u20',
    orderIndex: 24,
    stageDb: 'advanced',
    stageLabel: 'Advanced',
    title: 'Capstone Fluency: Panel Discussion & Real-World Synthesis',
    focusSkills: 'Speaking, Moderation, Synthesis & Independent Fluency',
    summary:
      'Bring every SpeakUp by Mualim skill together—moderating panel discussions, synthesizing diverse viewpoints, responding spontaneously, and communicating with calm authority.',
    whyItMatters:
      'Completing this capstone proves you can lead discussions, synthesize complex ideas, and speak fluent, independent English in any real-world setting.',
    speakingTargetMin: 68,
    objectives: [
      'Moderate or contribute to a multi-speaker panel by bridging viewpoints and keeping discussion focused.',
      'Synthesize evidence, counter-arguments, and real-world constraints spontaneously without memorized scripts.',
      'Deliver a poised 3-minute capstone reflection and policy takeaway with natural rhythm and precision.',
    ],
    vocab: [
      {
        word: 'synthesize',
        ipa: '/ˈsɪn.θə.saɪz/',
        urdu: 'مختلف نکات کو یکجا کرنا',
        ex: 'At the end of the panel, Ayesha helped synthesize three distinct student proposals.',
      },
      {
        word: 'consensus',
        ipa: '/kənˈsen.səs/',
        urdu: 'اتفاقِ رائے',
        ex: 'After an hour of respectful debate, the council reached consensus on library hours.',
      },
      {
        word: 'nuance',
        ipa: '/ˈnjuː.ɑːns/',
        urdu: 'باریک نکتہ / لطیف فرق',
        ex: 'Recognizing nuance helps speakers avoid overly simple yes-or-no answers.',
      },
      {
        word: 'moderate',
        ipa: '/ˈmɒd.ər.eɪt/',
        urdu: 'نظامِ گفتگو چلانا',
        ex: 'To moderate a panel well, invite quieter voices and summarize transitions clearly.',
      },
      {
        word: 'coherent',
        ipa: '/kəʊˈhɪə.rənt/',
        urdu: 'مربوط اور واضح',
        ex: 'A coherent closing statement ties together every speaker’s strongest insight.',
      },
      {
        word: 'diplomatic',
        ipa: '/ˌdɪp.ləˈmæt.ɪk/',
        urdu: 'مصلحت آمیز / شائستہ',
        ex: 'Using diplomatic phrasing keeps intense policy debates productive and respectful.',
      },
      {
        word: 'spontaneous',
        ipa: '/spɒnˈteɪ.ni.əs/',
        urdu: 'برجستہ / فی البدیہہ',
        ex: 'Months of daily speaking practice build confidence for spontaneous Q&A.',
      },
      {
        word: 'long-term',
        ipa: '/ˌlɒŋˈtɜːm/',
        urdu: 'طویل مدتی',
        ex: 'Effective city planning balances immediate needs with long-term resilience.',
      },
      {
        word: 'common ground',
        ipa: '/ˌkɒm.ən ˈɡraʊnd/',
        urdu: 'مشترکہ بنیاد',
        ex: 'Even opposing panellists found common ground on expanding public parks.',
      },
      {
        word: 'build on',
        ipa: '/bɪld ɒn/',
        urdu: 'آگے بڑھانا / اضافہ کرنا',
        ex: 'I would like to build on Tariq’s point by sharing our school’s survey results.',
      },
      {
        word: 'takeaway',
        ipa: '/ˈteɪk.ə.weɪ/',
        urdu: 'بنیادی نتیجہ / حاصل کلام',
        ex: 'Our main takeaway is that practical local habits drive lasting community change.',
      },
      {
        word: 'perspective',
        ipa: '/pəˈspek.tɪv/',
        urdu: 'نقطۂ نظر',
        ex: 'Hearing a rural student’s perspective enriched the entire education panel.',
      },
      {
        word: 'actionable',
        ipa: '/ˈæk.ʃən.ə.bəl/',
        urdu: 'قابلِ عمل اقدامات پر مبنی',
        ex: 'Every Islamabad youth roundtable concludes with three actionable steps schools can pilot Monday.',
      },
      {
        word: 'facilitate',
        ipa: '/fəˈsɪl.ɪ.teɪt/',
        urdu: 'گفتگو یا عمل کو سہل بنانا',
        ex: 'Skilled student moderators facilitate balanced turns so every region’s perspective is heard.',
      },
      {
        word: 'follow through',
        ipa: '/ˈfɒl.əʊ θruː/',
        urdu: 'عملی تکمیل تک پہنچانا',
        ex: 'Great policy panels assign clear timelines so committees follow through on every recommendation.',
      },
    ],
    requiresCheckpoint: true,
    lessons: [
      {
        id: 'u20-l1',
        unitId: 'u20',
        orderIndex: 1,
        title: 'Building on Others & Bridging Divergent Viewpoints',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Core Pattern & Everyday Speaking',
        pakistaniContext:
          'Inter-School Youth Policy Roundtable on Future Skills — Auditorium, Islamabad',
        targetLanguageFocus:
          'Using panel-bridging expressions ("Building on Fatima’s point...", "Where our two views intersect is...") to connect speakers seamlessly.',
        l1TrapsFocus: [
          '"I want to add one more thing on what he told" -> "I would like to build on what he said"',
          '"Both sides are having same goal" -> "Both perspectives share the same underlying goal"',
        ],
        pronunciationWords: ['synthesize', 'consensus', 'perspective'],
      },
      {
        id: 'u20-l2',
        unitId: 'u20',
        orderIndex: 2,
        title: 'Nuanced Language, Diplomatic Disagreement & Precision',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Accuracy & Common Urdu-to-English Mistake Repair',
        pakistaniContext:
          'City Youth Forum on Balancing Technology, Reading & Outdoor Play — Lahore',
        targetLanguageFocus:
          'Expressing nuanced trade-offs ("While that holds true in the short term, over time...") and repairing subtle register slips under pressure.',
        l1TrapsFocus: [
          '"This point is totally wrong" -> "I see the concern, though the evidence points in a different direction"',
          '"In actual reality, schools need both" -> "In practice, schools need both"',
        ],
        pronunciationWords: ['nuance', 'diplomatic', 'coherent'],
      },
      {
        id: 'u20-l3',
        unitId: 'u20',
        orderIndex: 3,
        title: 'Role-Play: Moderating a Live Student Panel Discussion',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Real-World Pakistani School / Community Roleplay',
        pakistaniContext:
          'Annual Regional Youth Summit Panel on Climate Resilience & Education — Quetta',
        targetLanguageFocus:
          'Opening a panel cleanly, guiding turns diplomatically, handling an unexpected audience follow-up spontaneously, and summarizing common ground.',
        l1TrapsFocus: [
          '"Please give your views regarding about water" -> "Could you share your perspective on water resilience?"',
          '"We are running short of time, so finish fast" -> "Mindful of our time, could you share one closing takeaway?"',
        ],
        pronunciationWords: ['moderate', 'spontaneous', 'resilience'],
      },
      {
        id: 'u20-l4',
        unitId: 'u20',
        orderIndex: 4,
        title: 'Writing a Capstone Synthesis & Policy Takeaway',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 9,
        arcRole: 'Extended Speaking & Structured Paragraph Writing',
        pakistaniContext:
          'Publishing the Student Summit Closing Communique — Media Centre, Peshawar',
        targetLanguageFocus:
          'Distilling multiple stakeholder viewpoints, shared evidence, and one realistic long-term action into a cohesive 86–108 word synthesis.',
        l1TrapsFocus: [
          '"Not only it saves energy, but also reduces cost" -> "Not only does it save energy, but it also reduces costs"',
          '"All panellists were agreed on this" -> "All panellists agreed on this"',
        ],
        pronunciationWords: ['communique', 'takeaway', 'policy'],
      },
      {
        id: 'u20-l5',
        unitId: 'u20',
        orderIndex: 5,
        title: 'Turning Multi-Stakeholder Debate Into Actionable Recommendations',
        lessonType: 'standard',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Consensus Facilitation & Actionable Policy Synthesis',
        pakistaniContext:
          'Youth Policy Roundtable — Islamabad',
        targetLanguageFocus:
          'Distilling diverse student, parent, and teacher debates into concise, actionable recommendations with clear owners using "actionable", "facilitate", "consensus", and "follow through".',
        l1TrapsFocus: [
          '"Everyone gave good speeches, so we are done" -> "To facilitate real follow-through, let us translate our consensus into two actionable recommendations"',
          '"We reached on a consensus" -> "We reached consensus on a feasible three-month roadmap"',
        ],
        pronunciationWords: ['actionable', 'facilitate', 'recommendation'],
      },
      {
        id: 'u20-l6',
        unitId: 'u20',
        orderIndex: 6,
        title: 'Role-Play: Handling Live Audience Q&A & Redirecting Tangents Diplomatically',
        lessonType: 'roleplay',
        totalMin: 16,
        speakingMin: 10,
        arcRole: 'Strand-4 Fluency Sprint Roleplay',
        pakistaniContext:
          'Annual SpeakUp Town-Hall Stage — Lahore',
        targetLanguageFocus:
          'Moderating live town-hall Q&A with poised spontaneity — thanking an off-topic questioner graciously, redirecting tangents back to the panel theme, and synthesizing common ground using "moderate", "diplomatic", "spontaneous", "common ground", and "synthesize".',
        l1TrapsFocus: [
          '"Your question is off topic, sit down please" -> "Thank you for raising that point — to keep our panel focused on student speaking fluency, let us connect it back to..."',
          '"Let us finish fast because time is over" -> "Mindful of our schedule, let me synthesize the common ground we heard tonight"',
        ],
        pronunciationWords: ['tangent', 'redirect', 'audience'],
      },
      {
        id: 'u20-l7',
        unitId: 'u20',
        orderIndex: 7,
        title: 'Unit 24 SpeakUp by Mualim Capstone Fluency Showcase',
        lessonType: 'checkpoint',
        totalMin: 19,
        speakingMin: 12,
        arcRole: 'Unit Speaking & Mastery Checkpoint',
        pakistaniContext:
          'National SpeakUp by Mualim Student Fluency Showcase — Grand Hall, Karachi & Lahore Live Link',
        targetLanguageFocus:
          'Delivering an independent 3-minute capstone synthesis weaving personal reflection, balanced evidence, spontaneous Q&A poise, and actionable follow-through.',
        l1TrapsFocus: [
          '"Despite of facing challenges, we succeeded" -> "Despite facing challenges, we succeeded"',
          '"Looking forward for using English confidently" -> "I look forward to using English confidently"',
        ],
        pronunciationWords: ['synthesize', 'actionable', 'facilitate'],
      },
    ],
  },
];

export const ALL_BLUEPRINT_LESSONS: LessonBlueprint[] =
  CURRICULUM_BLUEPRINT.flatMap((unit) => unit.lessons);
