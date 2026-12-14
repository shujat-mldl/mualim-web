import type {
  CurriculumUnit,
  ExtraPracticeContent,
  LessonProgressRecord,
  VocabProgressItem,
} from '@/types/domain';

export const FALLBACK_CURRICULUM_UNITS: CurriculumUnit[] = [
  {
    id: 'u1',
    orderIndex: 1,
    stage: 'Foundation',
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
        content: {
          whatToDo:
            'Practice polite turn-taking and paraphrasing a classmate’s idea before adding your own suggestion.',
          whyMatters:
            'Repeating back what someone said proves you listened and keeps group work calm and productive.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ گروپ ورک کے دوران شائستہ انداز میں اپنی باری کیسے لیں اور ساتھی کی بات مختصراً کیسے دہرائیں۔',
          scenario: {
            setting: 'School Science Exhibition Planning — Computer Lab, Lahore',
            role: 'Team Member planning a clean-energy exhibit with two classmates',
            goal: 'Listen closely to a partner’s suggestion, paraphrase their key idea politely, and add one helpful improvement.',
          },
          spotTheSlip: {
            prompt:
              'Spot what sounds too blunt or unnatural during group work, then reveal the natural English version:',
            slipSentence:
              'No, your idea is wrong. We will do my idea and discuss about solar panels.',
            correctedSentence:
              'So you want to start with a model first — could we also discuss solar panels on a short poster?',
            why: 'Acknowledge your partner’s idea before adding yours, and say "discuss solar panels" (never "discuss about").',
          },
          conceptTitle: 'Paraphrase First, Then Add Your Idea',
          conceptLead:
            'Instead of interrupting with a brand-new point, acknowledge your partner’s idea in one short phrase first:',
          urduConcept:
            'براہِ راست بات کاٹنے کے بجائے پہلے ساتھی کا خیال مختصراً دہرائیں اور پھر اپنی رائے شامل کریں۔',
          keyRules: [
            {
              title: 'Paraphrase Before You Add',
              rule: 'Start with a short summary phrase so your partner knows you heard them clearly.',
              example: 'So you suggest starting with the solar diagram first.',
            },
            {
              title: 'Bridge With Polite Modals',
              rule: 'Use "could we" or "may I" to add your suggestion without dismissing others.',
              example:
                'That sounds helpful — could we also include two real measurements?',
            },
            {
              title: 'Ask to Clarify Calmly',
              rule: 'Ask about the exact step that feels unclear instead of shutting the discussion down.',
              example:
                'Could you clarify how we will test the solar water heater?',
            },
          ],
          badExample:
            '"No, my idea is better. Let us make a poster instead."',
          goodExample:
            '"So you suggest building a model first — could we also add a short poster to explain how it works?"',
          examples: [
            {
              sentence:
                'If I understood correctly, you want to divide the research into three parts.',
              tip: 'Gentle opening phrase that confirms understanding.',
            },
            {
              sentence:
                'That is a helpful point. May I contribute one more idea for the introduction?',
              tip: 'Uses the unit word "contribute" politely.',
            },
            {
              sentence:
                'Could you clarify how we will test the solar water heater?',
              tip: 'Asks for detail without sounding critical.',
            },
          ],
          l1Traps: [
            {
              commonSlip: 'Let us discuss about the solar project together.',
              naturalEnglish: 'Let us discuss the solar project together.',
              urduHint:
                'اردو میں ہم "کے بارے میں بات کرنا" کہتے ہیں، لیکن انگریزی میں discuss کے ساتھ about نہیں لگتا۔',
              explanation:
                'In English, "discuss" already means "talk about", so place the topic directly after the verb.',
            },
            {
              commonSlip: 'Please repeat again what you just said.',
              naturalEnglish: 'Could you repeat what you just said?',
              urduHint:
                'اردو کے "دوبارہ دہرائیں" کا لفظی ترجمہ repeat again بن جاتا ہے، حالانکہ repeat کا مطلب ہی دوبارہ کہنا ہے۔',
              explanation:
                '"Repeat" already includes the meaning of "again", so drop "again" and soften the request with "Could you...".',
            },
          ],
          modelDialogue: [
            {
              speaker: 'Ayesha',
              line: 'For our science exhibition booth, I think we should build a small model of a solar water heater.',
              highlight: 'solar water heater',
              urduGloss:
                'سائنس نمائش کے لیے میرا خیال ہے کہ ہمیں سولر واٹر ہیٹر کا ایک چھوٹا ماڈل بنانا چاہیے۔',
            },
            {
              speaker: 'Bilal',
              line: 'So you suggest building a working model first — that sounds very practical for visitors.',
              highlight: 'So you suggest',
              urduGloss:
                'یعنی آپ کا مشورہ ہے کہ پہلے کام کرنے والا ماڈل بنائیں — یہ دیکھنے والوں کے لیے بہت عملی ہوگا۔',
            },
            {
              speaker: 'Ayesha',
              line: 'Yes, and we can measure how quickly the water warms up in the school courtyard.',
              highlight: 'measure how quickly',
              urduGloss:
                'جی ہاں، اور ہم اسکول کے صحن میں ناپ سکتے ہیں کہ پانی کتنی جلدی گرم ہوتا ہے۔',
            },
            {
              speaker: 'Bilal',
              line: 'Building on your idea, could we also contribute a clear poster showing the three main steps?',
              highlight: 'Building on your idea',
              urduGloss:
                'آپ کے خیال کو آگے بڑھاتے ہوئے، کیا ہم تین اہم مراحل دکھانے والا ایک واضح پوسٹر بھی شامل کر سکتے ہیں؟',
            },
            {
              speaker: 'Ayesha',
              line: 'Great idea! Could you clarify who will bring the thermometer before we collaborate on the poster tomorrow?',
              highlight: 'Could you clarify',
              urduGloss:
                'بہت عمدہ خیال ہے! کیا آپ واضح کر سکتے ہیں کہ کل پوسٹر پر مل کر کام کرنے سے پہلے تھرمامیٹر کون لائے گا؟',
            },
          ],
          pronunciationFocus: [
            {
              word: 'collaborate',
              stressGuide: 'col-LAB-o-rate',
              ipa: '/kəˈlæb.ə.reɪt/',
              tip: 'Lift your voice clearly on LAB and keep the final syllable light.',
            },
            {
              word: 'contribute',
              stressGuide: 'con-TRIB-ute',
              ipa: '/kənˈtrɪb.juːt/',
              tip: 'Stress the middle syllable TRIB rather than the opening syllable.',
            },
            {
              word: 'clarify',
              stressGuide: 'CLAR-i-fy',
              ipa: '/ˈklær.ɪ.faɪ/',
              tip: 'Place strong stress on CLAR and finish with a crisp "fy" sound.',
            },
          ],
          shadowLines: [
            'If I understood correctly, you want to divide the research into three clear parts.',
            'Building on your idea, could we also add a simple diagram to clarify the steps?',
          ],
          speakPrompt:
            'Imagine your partner suggested doing a presentation on clean energy. Paraphrase their idea and add one suggestion of your own.',
          speakStarter:
            '"So you think we should present on ______. That sounds great — could we also include ______?"',
          speakingFrame: [
            '1. Acknowledge & paraphrase: "So you suggest presenting on ______, starting with ______."',
            '2. Add your suggestion: "Building on your idea, could we also contribute ______?"',
            '3. Ask one clarifying question: "Could you clarify how our group will ______?"',
          ],
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which phrase politely asks a partner to explain a step again?',
              opts: [
                'What are you saying?',
                'Stop talking now.',
                'Could you clarify that second step?',
              ],
              ans: 'Could you clarify that second step?',
              category: 'structure',
              explanation:
                'Using "Could you clarify..." asks for detail politely while keeping group teamwork calm and respectful.',
            },
            {
              id: 'q2',
              prompt:
                '2. Yesterday our lab team ______ well together to finish on time.',
              opts: ['collaborating', 'collaborate', 'collaborated'],
              ans: 'collaborated',
              category: 'tense',
              explanation:
                'Use the past simple verb "collaborated" because the teamwork finished in the past ("Yesterday").',
            },
            {
              id: 'q3',
              prompt:
                '3. Choose the best way to add a new idea during teamwork:',
              opts: [
                'Building on your idea, we could add a chart.',
                'Your idea is wrong, use mine.',
                'I do not care, let us do a chart.',
              ],
              ans: 'Building on your idea, we could add a chart.',
              category: 'connector',
              explanation:
                '"Building on your idea" connects your new suggestion smoothly to your partner’s point.',
            },
            {
              id: 'q4',
              prompt: '4. Which sentence avoids a common preposition slip?',
              opts: [
                'Let us discuss about our clean-energy poster.',
                'Let us discuss our clean-energy poster.',
                'Let us discussing about our clean-energy poster.',
              ],
              ans: 'Let us discuss our clean-energy poster.',
              category: 'error_spot',
              explanation:
                'Never add "about" after "discuss" — the verb "discuss" already means "talk about".',
            },
            {
              id: 'q5',
              prompt:
                '5. Which request sounds natural when you missed a teammate’s point?',
              opts: [
                'Could you repeat your second step, please?',
                'You repeat again the second step now.',
                'Please repeat again your second step.',
              ],
              ans: 'Could you repeat your second step, please?',
              category: 'error_spot',
              explanation:
                '"Repeat" already means "say again", so drop "again" and use a polite modal ("Could you...").',
            },
          ],
          writingPrompt:
            'Write 3–4 sentences summarizing a group project you worked on and how each teammate contributed.',
          writingPlaceholder:
            'Example: Last week our group collaborated on a science poster. Ali gathered the facts, and I contributed the diagram...',
          writingSample:
            'Last week our school group collaborated on a clean-energy project for the Lahore science exhibition. My partner Ayesha explained the main solar diagram, and I contributed two real measurements from our courtyard test. Whenever a teammate looked unsure, we paused politely to clarify each step together. Listening closely helped our whole team stay calm, organized, and proud of our presentation.',
          rubricKeywords: [
            'collaborat',
            'contribut',
            'clarif',
            'team',
            'group',
            'partner',
          ],
          writingChecklist: [
            'Open with a clear time and teamwork setting (who you worked with and on what project).',
            'Use at least 2 Unit 1 words (collaborate, contribute, clarify) with consistent verb tenses.',
            'Check that you wrote "discuss [topic]" (not "discuss about") and close with one takeaway.',
          ],
        },
      },
      {
        id: 'u1-l2',
        unitId: 'u1',
        orderIndex: 2,
        title: 'Taking Turns in Group Work',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        content: {
          whatToDo:
            'Use polite invitation phrases so every classmate gets a fair chance to speak during lab tasks.',
          whyMatters:
            'Balanced turn-taking helps quieter learners share strong ideas and makes group presentations smoother.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ گروپ میں ہر ساتھی کو بولنے کا موقع دینے کے لیے شائستہ جملے کیسے استعمال کیے جائیں۔',
          conceptTitle: 'Invite Quiet Voices & Hand Off Smoothly',
          conceptLead:
            'Keep discussions moving smoothly by summarizing your point and inviting the next teammate:',
          urduConcept:
            'اپنی بات مختصر رکھ کر اگلے ساتھی کو شائستہ انداز میں بولنے کی دعوت دیں۔',
          badExample: '"I finished talking. Someone else talk now."',
          goodExample:
            '"That covers our design step. Would you like to share how we can test the model next?"',
          examples: [
            {
              sentence:
                'Would you like to share your thoughts on the second step?',
              tip: 'Warm, open question that invites participation.',
            },
            {
              sentence:
                'Let us hear from everyone before we choose our final topic.',
              tip: 'Encourages balanced teamwork.',
            },
            {
              sentence:
                'Building on your point, we could collaborate on the final checklist.',
              tip: 'Connects ideas across speakers.',
            },
          ],
          speakPrompt:
            'Role-play leading a 3-student group planning a school poster. Invite a quiet teammate to share an idea.',
          speakStarter:
            '"So far we have planned ______. Would you like to contribute an idea for ______?"',
          grammarQs: [
            {
              id: 'q1',
              prompt: '1. Which question politely invites a teammate to speak?',
              opts: [
                'Speak up now!',
                'Would you like to share your view on this step?',
                'Why are you quiet?',
              ],
              ans: 'Would you like to share your view on this step?',
            },
            {
              id: 'q2',
              prompt:
                '2. Every member ______ one helpful point during the discussion.',
              opts: ['contributed', 'contributing', 'contribute'],
              ans: 'contributed',
            },
            {
              id: 'q3',
              prompt:
                '3. Choose the clearest way to hand off to the next speaker:',
              opts: [
                'Next, Sara will clarify how we measured the results.',
                'I am done, whatever.',
                'Sara talk now.',
              ],
              ans: 'Next, Sara will clarify how we measured the results.',
            },
          ],
          writingPrompt:
            'Write 40–100 words describing two habits that make group work respectful and productive in your classroom.',
          writingPlaceholder:
            'Example: Respectful group work begins when everyone listens carefully...',
          writingSample:
            'Respectful group work begins when every student listens carefully and takes turns without interrupting. In our cohort, we paraphrase a partner’s idea before adding a suggestion, and we always invite quieter teammates to contribute. When anything feels unclear, we pause politely to clarify each step together.',
          rubricKeywords: [
            'turn',
            'collaborat',
            'contribut',
            'clarif',
            'listen',
            'teammate',
          ],
        },
      },
      {
        id: 'u1-l3',
        unitId: 'u1',
        orderIndex: 3,
        title: 'Role-Play: Planning a Science Fair',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 11,
        content: {
          whatToDo:
            'Rehearse a realistic science fair planning conversation using turn-taking and clarifying questions.',
          whyMatters:
            'Practicing real classroom conversations aloud builds natural speaking fluency under time pressure.',
          urduIntro:
            'اس رول پلے میں آپ سائنس فیئر کی تیاری کے لیے اپنے ساتھیوں کے ساتھ انگریزی میں منصوبہ بندی کی مشق کریں گے۔',
          conceptTitle: 'Plan Roles Clearly in Conversation',
          conceptLead:
            'State the goal, confirm who owns each part, and ask one clarifying question:',
          urduConcept:
            'ہدف واضح کریں، ہر فرد کی ذمہ داری طے کریں، اور وضاحت کے لیے ایک مختصر سوال پوچھیں۔',
          badExample: '"We do science project. You make chart."',
          goodExample:
            '"For the science fair, let us collaborate on a water filter model. Could you clarify which materials we should bring tomorrow?"',
          examples: [
            {
              sentence:
                'Let us collaborate on testing two filter layers before Friday.',
              tip: 'Sets a clear teamwork goal.',
            },
            {
              sentence:
                'I can contribute the labeled diagram if you explain the test results.',
              tip: 'Divides responsibilities fairly.',
            },
          ],
          speakPrompt:
            'Explain your role and ask one polite clarifying question while planning a science fair booth.',
          speakStarter:
            '"For our science fair booth, I can contribute ______. Could you clarify how we will ______?"',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Let us ______ on the water filter experiment tomorrow.',
              opts: ['collaborate', 'collaborating', 'collaborated'],
              ans: 'collaborate',
            },
            {
              id: 'q2',
              prompt: '2. Could you ______ which chart goes first?',
              opts: ['clarify', 'clarified', 'clarifying'],
              ans: 'clarify',
            },
            {
              id: 'q3',
              prompt: '3. Choose the most polite planning sentence:',
              opts: [
                'Do the chart by tomorrow.',
                'If you design the diagram, I can prepare the spoken demo.',
                'You must finish everything.',
              ],
              ans: 'If you design the diagram, I can prepare the spoken demo.',
            },
          ],
          writingPrompt:
            'Write 40–100 words outlining how your team will prepare and present a school science fair exhibit.',
          writingPlaceholder:
            'Example: Our team will collaborate on a solar cooker for the school science fair...',
          writingSample:
            'Our team will collaborate on a compact solar cooker for the school science fair. First, my partner will gather cardboard and foil while I contribute the temperature log chart. Before the exhibition starts, we will clarify each speaking turn so every visitor gets a clear two-minute demonstration.',
          rubricKeywords: [
            'collaborat',
            'contribut',
            'clarif',
            'science',
            'fair',
            'team',
          ],
        },
      },
    ],
  },
  {
    id: 'u2',
    orderIndex: 2,
    stage: 'Developing',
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
        content: {
          whatToDo:
            'Explain how you check whether an online post is trustworthy, using two clear reasons.',
          whyMatters:
            'Giving structured reasons makes your spoken and written opinions far more persuasive.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ کسی آن لائن خبر کی تصدیق کیسے بیان کریں اور دو مضبوط دلائل کیسے دیں۔',
          conceptTitle: 'State Your View + Give Two Clear Reasons',
          conceptLead:
            'Use simple signposts ("First...", "Second...") so listeners can follow your reasoning easily:',
          urduConcept:
            'اپنی رائے کے ساتھ "First" اور "Second" استعمال کریں تاکہ سننے والے کو آپ کے دلائل آسانی سے سمجھ آئیں۔',
          badExample: '"This post is fake. Do not share it."',
          goodExample:
            '"I would not share this post yet. First, it has no credible source. Second, we should verify the date before forwarding it."',
          examples: [
            {
              sentence:
                'Before sharing a message, we should verify who originally wrote it.',
              tip: 'Clear action verb "verify" strengthens your point.',
            },
            {
              sentence:
                'First, check whether the article comes from a credible news organization.',
              tip: 'Stress the first syllable: CRED-i-ble.',
            },
            {
              sentence:
                'Good digital etiquette means pausing before replying when you disagree.',
              tip: 'Calm, respectful framing for discussions.',
            },
          ],
          speakPrompt:
            'A friend forwards a dramatic rumour in your study group. Explain in 2–3 sentences why everyone should check it first.',
          speakStarter:
            '"I think we should pause before sharing this. First, we need to verify ______. Second, a credible source would ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Before forwarding a headline, you should always ______ the source.',
              opts: ['verify', 'verified', 'verifying'],
              ans: 'verify',
            },
            {
              id: 'q2',
              prompt:
                '2. Which word describes a trustworthy educational website?',
              opts: ['credible', 'rumour', 'impulsive'],
              ans: 'credible',
            },
            {
              id: 'q3',
              prompt: '3. Choose the clearest polite disagreement:',
              opts: [
                'That is totally false!',
                'I see your point, however we should check a second source.',
                'You never read properly.',
              ],
              ans: 'I see your point, however we should check a second source.',
            },
          ],
          writingPrompt:
            'Write 3–4 sentences advising younger students on two rules of responsible digital etiquette.',
          writingPlaceholder:
            'Example: Good digital etiquette keeps our study groups helpful. First, always verify news before sharing...',
          writingSample:
            'Good digital etiquette makes online study groups welcoming for everyone. First, we should always verify news from a credible source before forwarding it. Second, if we disagree with someone, we can reply politely with clear reasons.',
          rubricKeywords: [
            'verify',
            'credible',
            'etiquette',
            'first',
            'second',
            'source',
          ],
        },
      },
      {
        id: 'u2-l2',
        unitId: 'u2',
        orderIndex: 2,
        title: 'Disagreeing Politely in Discussion',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 10,
        content: {
          whatToDo:
            'Practice respecting another viewpoint before presenting your counter-reason calmly.',
          whyMatters:
            'Respectful disagreement keeps classroom debates thoughtful and helps listeners take your argument seriously.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ بحث کے دوران کسی سے شائستہ اور مؤثر انداز میں اختلاف کیسے کریں۔',
          conceptTitle: 'Acknowledge First, Then Offer Another View',
          conceptLead:
            'Pair a calm acknowledgement with "however" or "on the other hand" to keep the tone respectful:',
          urduConcept:
            'پہلے دوسرے کی بات کو تسلیم کریں اور پھر "however" کے ساتھ اپنا نقطہ نظر پیش کریں۔',
          badExample: '"Your opinion makes no sense at all."',
          goodExample:
            '"I understand why you prefer studying alone; however, a small study group helps us verify difficult concepts faster."',
          examples: [
            {
              sentence:
                'That is an interesting point; however, we should also verify the evidence.',
              tip: 'Balances respect with critical thinking.',
            },
            {
              sentence:
                'Good etiquette allows two classmates to disagree while staying friendly.',
              tip: 'Clear summary of respectful debate.',
            },
          ],
          speakPrompt:
            'A classmate argues that social media posts are always faster and better than textbooks. Disagree politely with two reasons.',
          speakStarter:
            '"I see why you say that; however, ______. First, ______. Second, ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt: '1. Which phrase introduces a polite disagreement?',
              opts: [
                'You are completely wrong.',
                'I see your point, however I think we should check the facts.',
                'Stop talking about this.',
              ],
              ans: 'I see your point, however I think we should check the facts.',
            },
            {
              id: 'q2',
              prompt:
                '2. Good digital ______ means avoiding harsh replies in study chats.',
              opts: ['etiquette', 'credible', 'verify'],
              ans: 'etiquette',
            },
            {
              id: 'q3',
              prompt:
                '3. Textbooks are usually more ______ than unverified forwarded messages.',
              opts: ['credible', 'rumour', 'hasty'],
              ans: 'credible',
            },
          ],
          writingPrompt:
            'Write 40–100 words explaining why polite disagreement matters in school discussions and online study groups.',
          writingPlaceholder:
            'Example: Polite disagreement is essential in every school discussion...',
          writingSample:
            'Polite disagreement is essential in every classroom and online study group. First, good digital etiquette helps classmates listen calmly instead of arguing loudly. Second, when we acknowledge another view and verify facts from credible sources, the whole class learns stronger reasoning together.',
          rubricKeywords: [
            'etiquette',
            'however',
            'credible',
            'verify',
            'respect',
            'reason',
          ],
        },
      },
    ],
  },
  {
    id: 'u3',
    orderIndex: 3,
    stage: 'Developing',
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
        speakingMin: 9,
        content: {
          whatToDo:
            'Keep present habits and finished past events clearly separated when explaining school routines or stories.',
          whyMatters:
            'Switching tenses accidentally confuses your listener about whether something happens daily or already happened.',
          urduIntro:
            'اس سبق میں آپ بول چال کے دوران حال (Present) اور ماضی (Past) کے افعال میں درست فرق رکھنا سیکھیں گے۔',
          conceptTitle: 'Match Your Verb Tense to the Time Signal',
          conceptLead:
            'Use present tense for daily routines ("Every morning...") and past tense for finished events ("Yesterday..."):',
          urduConcept:
            'روزمرہ معمول کے لیے حال اور مکمل ہو چکے واقعات کے لیے ماضی کے افعال کا مستقل استعمال کریں۔',
          badExample:
            '"Every day we practice in the lab, and yesterday we practice a new dialogue."',
          goodExample:
            '"Every day we practice in the lab, and yesterday we practiced a new dialogue."',
          examples: [
            {
              sentence:
                'Usually we follow the steps in sequence, and yesterday we tested the circuit twice.',
              tip: 'Present for habit, past for yesterday.',
            },
            {
              sentence:
                'Our group noticed a clear contrast between the first and second measurements.',
              tip: 'Consistent past-tense narration.',
            },
          ],
          speakPrompt:
            'Describe one thing your class does every week and one specific thing you did in school yesterday.',
          speakStarter:
            '"Every week our class ______. Yesterday, however, we ______ and ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Yesterday our group ______ the science experiment in the correct sequence.',
              opts: ['followed', 'follow', 'following'],
              ans: 'followed',
            },
            {
              id: 'q2',
              prompt:
                '2. Every morning, students ______ five minutes practicing English aloud.',
              opts: ['spend', 'spent', 'spending'],
              ans: 'spend',
            },
            {
              id: 'q3',
              prompt: '3. Which sentence keeps its verb tenses consistent?',
              opts: [
                'Yesterday I walk to school and met my friend.',
                'Yesterday I walked to school and met my friend.',
                'Yesterday I walked to school and meet my friend.',
              ],
              ans: 'Yesterday I walked to school and met my friend.',
            },
          ],
          writingPrompt:
            'Write 40–100 words comparing your regular weekday study routine with one specific learning activity you completed yesterday.',
          writingPlaceholder:
            'Example: Every afternoon I review my English notes in sequence. Yesterday I practiced...',
          writingSample:
            'Every afternoon I review my English notes in sequence and practice speaking for twenty minutes. Yesterday, however, our cohort worked on a special lab dialogue. Although the topic felt unfamiliar at first, I stayed calm and completed every turn clearly because I checked my past-tense verbs carefully.',
          rubricKeywords: [
            'yesterday',
            'every',
            'sequence',
            'because',
            'although',
            'contrast',
          ],
        },
      },
      {
        id: 'u3-l2',
        unitId: 'u3',
        orderIndex: 2,
        title: 'Linking Words for Reasons & Contrasts',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        content: {
          whatToDo:
            'Join short sentences smoothly using "because" for reasons and "although" for contrasts.',
          whyMatters:
            'Connecting your ideas turns choppy sentences into fluent, mature English.',
          urduIntro:
            'اس سبق میں آپ "because" اور "although" کے ذریعے چھوٹے جملوں کو روانی سے جوڑنا سیکھیں گے۔',
          conceptTitle: 'Link Reasons (because) and Contrasts (although)',
          conceptLead:
            'Combine two short ideas into one smooth sentence so your explanation flows naturally:',
          urduConcept:
            'وجہ بتانے کے لیے "because" اور فرق یا تضاد دکھانے کے لیے "although" استعمال کریں۔',
          badExample:
            '"It was raining. We walked to the library. We needed books."',
          goodExample:
            '"Although it was raining, we walked to the library because we needed books for our project."',
          examples: [
            {
              sentence:
                'Although the experiment looked difficult, we followed the sequence carefully.',
              tip: 'Shows contrast between difficulty and success.',
            },
            {
              sentence:
                'Our result improved because we measured the water temperature twice.',
              tip: 'Clearly explains the reason.',
            },
          ],
          speakPrompt:
            'Explain a challenge you faced while learning something new, using "although" and "because".',
          speakStarter:
            '"Although ______ was challenging at first, I improved because ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. ______ it was very hot outside, the team finished the practice.',
              opts: ['Because', 'Although', 'So'],
              ans: 'Although',
            },
            {
              id: 'q2',
              prompt:
                '2. She spoke slowly ______ everyone could understand the instructions.',
              opts: ['although', 'so that', 'but'],
              ans: 'so that',
            },
            {
              id: 'q3',
              prompt:
                '3. Which word means putting steps in the right order?',
              opts: ['sequence', 'contrast', 'rumour'],
              ans: 'sequence',
            },
          ],
          writingPrompt:
            'Write 3–4 sentences explaining how you solved a tricky homework or lab problem using "because" and "although".',
          writingPlaceholder:
            'Example: Although the math problem looked hard at first, I solved it because I checked each step in sequence...',
          writingSample:
            'Although our circuit did not light up at first, we stayed calm because we wanted to find the real mistake. We checked every wire in sequence and discovered a loose battery connection.',
          rubricKeywords: [
            'although',
            'because',
            'sequence',
            'contrast',
            'however',
          ],
        },
      },
    ],
  },
  {
    id: 'u4',
    orderIndex: 4,
    stage: 'Intermediate',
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
        content: {
          whatToDo:
            'Practice pronouncing key heritage words with clear syllable stress so listeners understand your descriptions immediately.',
          whyMatters:
            'Putting stress on the right syllable makes longer English words like "architectural" and "magnificent" sound natural and confident.',
          urduIntro:
            'اس سبق میں آپ تاریخی عمارتوں اور ثقافتی ورثے کے اہم الفاظ کا درست تلفظ اور دباؤ (word stress) سیکھیں گے۔',
          conceptTitle: 'Hear & Place Word Stress on Longer Descriptive Words',
          conceptLead:
            'In multi-syllable English words, one syllable is spoken slightly louder and longer than the others:',
          urduConcept:
            'لمبے انگریزی الفاظ میں کسی ایک حصے (syllable) پر ہلکا سا زیادہ زور دیا جاتا ہے تاکہ تلفظ واضح ہو۔',
          badExample:
            '"Flat stress: mag-ni-fi-cent / ar-chi-tec-tur-al (harder to catch in fast speech)."',
          goodExample:
            '"Clear stress: mag-NIF-i-cent / ar-chi-TEC-tur-al / COURT-yard / HER-i-tage."',
          examples: [
            {
              sentence:
                'Lahore Fort is a proud symbol of Pakistan’s cultural heritage.',
              tip: 'Stress the first syllable: HER-i-tage.',
            },
            {
              sentence:
                'The Mughal architectural details on the arches are carefully preserved.',
              tip: 'Stress TEC in architectural and SERVED in preserved.',
            },
            {
              sentence:
                'From the upper terrace, we saw a magnificent view of the courtyard.',
              tip: 'Stress NIF in magnificent.',
            },
          ],
          speakPrompt:
            'Say 2 sentences aloud describing a famous building in your city using at least two Unit 4 words (heritage, courtyard, magnificent, preserved).',
          speakStarter:
            '"One famous place in my city is ______. Its ______ courtyard and ______ details are well preserved."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which syllable carries the main stress in "magnificent"?',
              opts: [
                'MAG-ni-fi-cent',
                'mag-NIF-i-cent',
                'mag-ni-fi-CENT',
              ],
              ans: 'mag-NIF-i-cent',
            },
            {
              id: 'q2',
              prompt:
                '2. Which word means an open space surrounded by walls or arches inside a fort?',
              opts: ['courtyard', 'inscription', 'etiquette'],
              ans: 'courtyard',
            },
            {
              id: 'q3',
              prompt:
                '3. The historic paintings on the Picture Wall are carefully ______.',
              opts: ['preserved', 'preserving', 'preserve'],
              ans: 'preserved',
            },
          ],
          writingPrompt:
            'Write a short 40–100 word postcard description of a historic landmark using at least 3 Unit 4 vocabulary words (heritage, courtyard, preserved, architectural, magnificent).',
          writingPlaceholder:
            'Example: Dear friend, today I admired the magnificent architectural arches and peaceful courtyard...',
          writingSample:
            'Dear friend, visiting a historic landmark is the best way to experience our cultural heritage. The peaceful courtyard and carved marble inscription looked magnificent in the morning light, and the Mughal architectural details remain carefully preserved for future generations.',
          rubricKeywords: [
            'heritage',
            'courtyard',
            'preserved',
            'architectural',
            'magnificent',
            'inscription',
          ],
        },
      },
      {
        id: 'u4-l2',
        unitId: 'u4',
        orderIndex: 2,
        title: 'Telling a Story About a Place You Visited',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 9,
        content: {
          whatToDo:
            'Describe a visit you made to an interesting place using past-tense verbs, check your grammar in 3 quick questions, write a short paragraph, and then practice speaking aloud.',
          whyMatters:
            'Storytelling in the past tense is one of the most useful skills for class discussions, presentations, and everyday English conversations.',
          urduIntro:
            'آج کے سبق میں آپ سیکھیں گے کہ ماضی کے صحیح افعال (went, saw, built) کے ساتھ کسی یادگار جگہ کی سیر کیسے بیان کی جائے۔',
          conceptTitle: 'Keeping Past-Tense Verbs Consistent',
          conceptLead:
            'Start with a past time phrase ("Yesterday", "Last winter") and keep every action verb in the past tense — compare these two sentences:',
          urduConcept:
            'جب جملے میں "Yesterday" یا "Last winter" ہو تو تمام مکمل کاموں کے لیے فعل کی دوسری فارم (went, saw, built) استعمال کریں۔',
          badExample:
            '"Last winter we go to Lahore Fort and see the Sheesh Mahal."',
          goodExample:
            '"Last winter we went to Lahore Fort and saw the Sheesh Mahal."',
          examples: [
            {
              sentence:
                'Last Friday, our cohort visited Lahore Fort and walked across the main courtyard.',
              tip: 'Stress the first syllable of COURT-yard; both verbs end in -ed.',
            },
            {
              sentence:
                'We saw a magnificent view of Badshahi Mosque from the upper terrace.',
              tip: 'Stress the second syllable: mag-NIF-i-cent. Past of "see" is "saw".',
            },
            {
              sentence:
                'Yesterday I went to the science lab and built a solar model with my friend.',
              tip: 'Irregular past verbs: go -> went, build -> built.',
            },
          ],
          speakPrompt:
            'Say 2–3 sentences aloud about a place you visited or a school trip you enjoyed. Use at least two past-tense verbs.',
          speakStarter:
            '"Last ______, I visited ______. Inside the courtyard, we saw ______. What I liked most was ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Yesterday our group ______ (visit) the Lahore Fort museum.',
              opts: ['visit', 'visited', 'visiting'],
              ans: 'visited',
            },
            {
              id: 'q2',
              prompt:
                '2. We ______ (go) to the science lab and ______ (build) a solar model.',
              opts: ['went / built', 'go / build', 'went / builded'],
              ans: 'went / built',
            },
            {
              id: 'q3',
              prompt: '3. Choose the clearest sentence with "a" and "the":',
              opts: [
                'Lahore Fort is very old building in center of city.',
                'Lahore Fort is a very old building in the center of the city.',
                'Lahore Fort is the very old building in a center of city.',
              ],
              ans: 'Lahore Fort is a very old building in the center of the city.',
            },
          ],
          writingPrompt:
            'Write 3–4 sentences (40–120 words) describing a place you visited, or a short formal note to your principal. Use at least two past-tense verbs.',
          writingPlaceholder:
            'Example: Last winter, our cohort visited Lahore Fort. We walked through the main courtyard and admired the magnificent Mughal arches...',
          writingSample:
            'Last winter, our cohort visited Lahore Fort with our English teacher. We walked through the Alamgiri Gate and explored the main courtyard. What impressed me most was the magnificent architectural beauty of Sheesh Mahal.',
          rubricKeywords: [
            'visited',
            'walked',
            'went',
            'built',
            'saw',
            'heritage',
            'courtyard',
            'architectural',
            'magnificent',
          ],
        },
      },
      {
        id: 'u4-l3',
        unitId: 'u4',
        orderIndex: 3,
        title: 'Describing How Things Were Built (Active & Passive)',
        lessonType: 'standard',
        totalMin: 14,
        speakingMin: 8,
        content: {
          whatToDo:
            'Learn when to use Passive Voice ("was built", "were designed") to describe historical landmarks and how they were made.',
          whyMatters:
            'When describing history, the building or monument is often more important than naming every single builder — Passive Voice puts the landmark first.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ تاریخی عمارتوں کے بارے میں Passive Voice (مثلاً was built, were carved) کیسے استعمال کیا جاتا ہے۔',
          conceptTitle: 'Active vs. Passive Voice for Historical Facts',
          conceptLead:
            'Use "was / were + past participle" when you want to keep the spotlight on the historical place:',
          urduConcept:
            'جب توجہ عمارت یا تاریخی جگہ پر رکھنی ہو تو "was/were + فعل کی تیسری فارم" استعمال کریں۔',
          badExample:
            '"People built Lahore Fort in the 16th century. Artists carved the marble arches."',
          goodExample:
            '"Lahore Fort was built in the 16th century, and the marble arches were carved by skilled artisans."',
          examples: [
            {
              sentence:
                'The Alamgiri Gate was constructed in 1673 facing Badshahi Mosque.',
              tip: 'Singular subject (gate) -> was + past participle.',
            },
            {
              sentence:
                'Hundreds of tiny mirrors were placed inside Sheesh Mahal.',
              tip: 'Plural subject (mirrors) -> were + past participle.',
            },
            {
              sentence:
                'Today, the Picture Wall is preserved by heritage conservation teams.',
              tip: 'Present passive (is preserved) for ongoing care.',
            },
          ],
          speakPrompt:
            'Describe a famous building or monument using at least two passive verbs (was built, was designed, were carved, is visited).',
          speakStarter:
            '"______ was built in ______. Its walls were decorated with ______, and today it is visited by ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. The Alamgiri Gate ______ (construct) in the 17th century.',
              opts: ['was constructed', 'were constructed', 'constructed'],
              ans: 'was constructed',
            },
            {
              id: 'q2',
              prompt:
                '2. Thousands of tiny glass mirrors ______ (set) into the ceiling of Sheesh Mahal.',
              opts: ['was set', 'were set', 'is set'],
              ans: 'were set',
            },
            {
              id: 'q3',
              prompt:
                '3. Choose the clearest passive sentence for a museum plaque:',
              opts: [
                'Someone painted this wall 400 years ago.',
                'This tiled wall was painted over 400 years ago.',
                'This tiled wall was paint 400 years ago.',
              ],
              ans: 'This tiled wall was painted over 400 years ago.',
            },
          ],
          writingPrompt:
            'Write a 40–100 word museum plaque describing how a historic site in Pakistan was built and how it is preserved today. Include at least 2 passive verbs.',
          writingPlaceholder:
            'Example: Lahore Fort was built during the Mughal era. Its courtyards were designed for royal gatherings...',
          writingSample:
            'Lahore Fort was built and expanded over several centuries during the Mughal era. Its famous Alamgiri Gate was constructed in 1673, and the halls of Sheesh Mahal were decorated with intricate mirrors. Today, the monument is preserved as a proud national heritage site.',
          rubricKeywords: [
            'was built',
            'were',
            'was constructed',
            'is preserved',
            'decorated',
            'heritage',
          ],
        },
      },
      {
        id: 'u4-l4',
        unitId: 'u4',
        orderIndex: 4,
        title: 'Guided Tour Role-Play with AI Visitor',
        lessonType: 'roleplay',
        totalMin: 15,
        speakingMin: 11,
        content: {
          whatToDo:
            'Welcome an international visitor to a Pakistani heritage site, describe two highlights in order, and answer one follow-up question.',
          whyMatters:
            'Acting as a tour guide lets you combine storytelling, descriptive vocabulary, and natural pronunciation in one live conversation.',
          urduIntro:
            'اس رول پلے میں آپ گائیڈ بن کر کسی تاریخی مقام کی دو نمایاں خصوصیات بیان کریں گے اور مہمان کے سوال کا جواب دیں گے۔',
          conceptTitle: 'Guide Your Listener With Clear Landmarks',
          conceptLead:
            'Use location cues ("On your right...", "Inside the courtyard...") so your visitor can picture the site:',
          urduConcept:
            'سامعین کو منظر سمجھانے کے لیے سمت اور جگہ کے واضح الفاظ استعمال کریں۔',
          badExample: '"This is old gate. Many people come here."',
          goodExample:
            '"Welcome to the main courtyard! On your left, the Alamgiri Gate was constructed in 1673, and above it you can notice a preserved marble inscription."',
          examples: [
            {
              sentence:
                'Welcome to our heritage walk! On your right stands the magnificent Alamgiri Gate.',
              tip: 'Warm, clear opening for a guided tour.',
            },
            {
              sentence:
                'Notice how the carved inscription above the archway has been carefully preserved.',
              tip: 'Combines unit vocabulary with passive voice.',
            },
          ],
          speakPrompt:
            'Welcome a visitor to Lahore Fort or another landmark in Pakistan and highlight two details they should notice.',
          speakStarter:
            '"Welcome to ______. On your left, you can see ______, which was built to ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which opening sounds most welcoming for a guided tour?',
              opts: [
                'Look here quickly.',
                'Welcome to Lahore Fort — let us begin in the main courtyard.',
                'This building is old.',
              ],
              ans: 'Welcome to Lahore Fort — let us begin in the main courtyard.',
            },
            {
              id: 'q2',
              prompt:
                '2. A carved ______ above the archway shows the year it was completed.',
              opts: ['inscription', 'etiquette', 'proposal'],
              ans: 'inscription',
            },
            {
              id: 'q3',
              prompt:
                '3. The terracotta tiles ______ carefully preserved over the years.',
              opts: ['were', 'was', 'is'],
              ans: 'were',
            },
          ],
          writingPrompt:
            'Write 40–100 words for a short welcome script that a student tour guide could read at a historic site in Pakistan.',
          writingPlaceholder:
            'Example: Welcome to our cultural heritage tour. Today we will walk through the main courtyard...',
          writingSample:
            'Welcome to our cultural heritage walk at Lahore Fort! Today we will explore the main courtyard and admire the magnificent Mughal architectural arches. Look closely above the gate, where a marble inscription was carved centuries ago and remains carefully preserved for visitors from across Pakistan.',
          rubricKeywords: [
            'heritage',
            'courtyard',
            'preserved',
            'inscription',
            'magnificent',
            'architectural',
          ],
        },
      },
      {
        id: 'u4-l5',
        unitId: 'u4',
        orderIndex: 5,
        title: 'Unit 4 Speaking Checkpoint',
        lessonType: 'checkpoint',
        totalMin: 12,
        speakingMin: 9,
        content: {
          whatToDo:
            'Deliver a calm 2-minute spoken summary combining past-tense storytelling, passive voice, and Unit 4 vocabulary.',
          whyMatters:
            'Passing this checkpoint confirms your descriptive speaking fluency before moving to formal proposals in Unit 5.',
          urduIntro:
            'یہ چیک پوائنٹ اس بات کی تصدیق کرتا ہے کہ آپ ماضی کے افعال اور تاریخی الفاظ کے ساتھ روانی سے بات کر سکتے ہیں۔',
          conceptTitle: 'Bring Storytelling, Stress & Passive Voice Together',
          conceptLead:
            'Aim for three connected parts: when you visited, how the site was built, and why preserving it matters:',
          urduConcept:
            'اپنے خلاصے کو تین حصوں میں ترتیب دیں: سیر کا وقت، عمارت کی تاریخ، اور ورثے کی حفاظت کی اہمیت۔',
          badExample: '"I go to fort. It old. Good place."',
          goodExample:
            '"Last winter our cohort visited Lahore Fort. Its magnificent arches were carved during the Mughal era, and preserving this heritage helps students connect with history."',
          examples: [
            {
              sentence:
                'Last year I visited Mohenjo-daro and saw how its brick streets were planned in sequence.',
              tip: 'Combines past active and past passive smoothly.',
            },
            {
              sentence:
                'Protecting our architectural heritage ensures future generations can learn outside textbooks.',
              tip: 'Strong closing takeaway.',
            },
          ],
          speakPrompt:
            'Give a 30-second rehearsal summary about a place of cultural heritage: when you visited, one architectural detail, and why it should be preserved.',
          speakStarter:
            '"Last ______, I visited ______. It was built ______, and preserving this heritage matters because ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Yesterday our class ______ (visit) the museum and saw a carved inscription.',
              opts: ['visited', 'visit', 'visiting'],
              ans: 'visited',
            },
            {
              id: 'q2',
              prompt:
                '2. The royal courtyard ______ (design) for large gatherings.',
              opts: ['was designed', 'were designed', 'designing'],
              ans: 'was designed',
            },
            {
              id: 'q3',
              prompt:
                '3. Protecting cultural ______ helps students understand national history.',
              opts: ['heritage', 'rumour', 'etiquette'],
              ans: 'heritage',
            },
          ],
          writingPrompt:
            'Write a 40–120 word reflection summarizing a heritage place you visited and why preserving historical landmarks matters.',
          writingPlaceholder:
            'Example: Last winter I visited a historic landmark that helped me appreciate our heritage...',
          writingSample:
            'Last winter our class visited Lahore Fort, and the trip made history feel real. We walked across the courtyard and learned how the magnificent arches were constructed by Mughal artisans. Protecting our architectural heritage matters because preserved landmarks help every student connect with Pakistan’s story.',
          rubricKeywords: [
            'visited',
            'heritage',
            'preserved',
            'courtyard',
            'architectural',
            'magnificent',
          ],
        },
      },
    ],
  },
  {
    id: 'u5',
    orderIndex: 5,
    stage: 'Intermediate',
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
        content: {
          whatToDo:
            'Propose one practical solution to save water or electricity at school using polite modal verbs ("could", "should", "would").',
          whyMatters:
            'Polite, solution-focused language helps teachers and school leaders take your ideas seriously.',
          urduIntro:
            'اس سبق میں آپ سیکھیں گے کہ اسکول میں پانی یا بجلی بچانے کے لیے ایک مؤثر اور شائستہ تجویز کیسے پیش کریں۔',
          conceptTitle: 'Use Problem -> Practical Solution -> Benefit',
          conceptLead:
            'Structure every formal suggestion in three crisp parts so it is easy to read and approve:',
          urduConcept:
            'اپنی تجویز کو تین حصوں میں بیان کریں: مسئلہ، عملی حل، اور اس کا فائدہ۔',
          badExample:
            '"The taps are always leaking and wasting water. Someone must fix them right now."',
          goodExample:
            '"Several water taps near the courtyard leak daily. We could form a student conservation team to report leaks early, which would save hundreds of litres each week."',
          examples: [
            {
              sentence:
                'Installing shade trees near the classrooms is a sustainable way to cool the courtyard.',
              tip: 'Clear benefit linked to a practical action.',
            },
            {
              sentence:
                'I am writing to share a short proposal for a weekly water conservation check.',
              tip: 'Ideal opening sentence for a formal school email.',
            },
          ],
          speakPrompt:
            'Propose one practical improvement for your school campus in 3 sentences: state the problem, suggest a solution, and explain the benefit.',
          speakStarter:
            '"One challenge on our campus is ______. A sustainable solution would be to ______. This would help because ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which modal verb sounds most polite in a formal email to a principal?',
              opts: [
                'You must do this',
                'We would like to propose',
                'Do this soon',
              ],
              ans: 'We would like to propose',
            },
            {
              id: 'q2',
              prompt: '2. Fixing leaking taps supports daily water ______.',
              opts: ['conservation', 'conserving', 'conserved'],
              ans: 'conservation',
            },
            {
              id: 'q3',
              prompt: '3. Choose the best closing for a formal school email:',
              opts: [
                'See ya later!',
                'Sincerely, Student Representative',
                'Bye for now',
              ],
              ans: 'Sincerely, Student Representative',
            },
          ],
          writingPrompt:
            'Draft a short formal email (40–120 words) to your principal proposing a water or energy conservation club.',
          writingPlaceholder:
            'Dear Principal, I am writing to share a short proposal for a sustainable water conservation club...',
          writingSample:
            'Dear Principal, I am writing to share a short proposal for a student water conservation club. Several taps near the main courtyard drip after break time. Our cohort could run a weekly check and report leaks quickly, which is a sustainable way to save water across campus. Sincerely, Student Representative.',
          rubricKeywords: [
            'proposal',
            'sustainable',
            'conservation',
            'would',
            'could',
            'sincerely',
            'principal',
          ],
        },
      },
      {
        id: 'u5-l2',
        unitId: 'u5',
        orderIndex: 2,
        title: 'Writing a Clear Formal Email',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 8,
        content: {
          whatToDo:
            'Combine a clear subject line, respectful greeting, concise solution, and formal sign-off in an 80–120 word school email.',
          whyMatters:
            'Writing crisp, respectful formal emails is a vital skill for school clubs, scholarships, and future workplaces.',
          urduIntro:
            'اس سبق میں آپ پرنسپل یا استاد کو مختصر، واضح اور شائستہ رسمی ای میل لکھنے کا طریقہ سیکھیں گے۔',
          conceptTitle: 'Four Parts of a Respectful School Email',
          conceptLead:
            'Keep every formal email concise: clear subject, purpose sentence, practical benefit, and polite closing:',
          urduConcept:
            'رسمی ای میل کے چار حصے واضح رکھیں: عنوان، مقصد، عملی فائدہ، اور شائستہ اختتام۔',
          badExample:
            '"Hi, we need bins in the lab because paper is everywhere. Thanks."',
          goodExample:
            '"Dear Principal, I would like to submit a brief proposal for placing a paper recycling bin in our computer lab to support sustainable conservation habits."',
          examples: [
            {
              sentence:
                'Subject: Proposal for Weekly Energy Conservation Checks in Lab B.',
              tip: 'Specific subject lines get faster replies.',
            },
            {
              sentence:
                'Thank you for considering our proposal; we would gladly share a short schedule.',
              tip: 'Polite, action-ready closing.',
            },
          ],
          speakPrompt:
            'Read your formal email plan aloud in 3 sentences: state who you are writing to, your main proposal, and one benefit for the school.',
          speakStarter:
            '"I am writing to our principal to propose ______. This sustainable step would help our school by ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Choose the most appropriate subject line for a formal email:',
              opts: [
                'READ FAST!!!',
                'Proposal: Student Energy Conservation Club',
                'Hey Principal',
              ],
              ans: 'Proposal: Student Energy Conservation Club',
            },
            {
              id: 'q2',
              prompt:
                '2. We ______ appreciate your guidance on starting a reading corner.',
              opts: ['would', 'must', 'did'],
              ans: 'would',
            },
            {
              id: 'q3',
              prompt:
                '3. Planting trees around school grounds is a ______ improvement.',
              opts: ['sustainable', 'sustained', 'sustain'],
              ans: 'sustainable',
            },
          ],
          writingPrompt:
            'Write an 80–120 word formal email to your principal suggesting a practical energy-saving or recycling initiative for your school lab.',
          writingPlaceholder:
            'Dear Principal, I am writing to share a proposal for improving energy conservation in our computer lab...',
          writingSample:
            'Dear Principal, I am writing to submit a brief proposal for an energy conservation habit in our school computer lab. Currently, several monitors remain powered on during break periods. Our cohort would gladly create a polite checklist so students switch off unused screens before leaving. This sustainable step would lower electricity costs and extend equipment life. Thank you for considering our suggestion. Sincerely, Student Representative.',
          rubricKeywords: [
            'dear',
            'proposal',
            'conservation',
            'sustainable',
            'would',
            'sincerely',
          ],
        },
      },
    ],
  },
  {
    id: 'u6',
    orderIndex: 6,
    stage: 'Intermediate',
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
        content: {
          whatToDo:
            'Practice opening a short presentation with a clear hook and two signposted points.',
          whyMatters:
            'Signposting helps your audience remember your message without getting lost.',
          urduIntro:
            'اس سبق میں آپ مختصر تقریر یا پریزنٹیشن کو واضح ترتیب کے ساتھ شروع کرنا سیکھیں گے۔',
          conceptTitle: 'Hook -> Two Clear Points -> Memorable Closing',
          conceptLead:
            'Tell your listeners where your talk is going in the first 15 seconds:',
          urduConcept:
            'پہلے پندرہ سیکنڈ میں سامعین کو بتائیں کہ آپ کن دو اہم نکات پر بات کرنے والے ہیں۔',
          badExample:
            '"Today I will talk about reading. Reading is good. Also libraries are nice."',
          goodExample:
            '"How many books did you finish this year? Today I will share two persuasive reasons why a 15-minute daily reading initiative transforms our vocabulary."',
          examples: [
            {
              sentence:
                'First, let us look at how a peer-tutoring initiative helps quieter students speak up.',
              tip: 'Clear transition into Point 1.',
            },
            {
              sentence:
                'To make your talk persuasive, always follow a claim with one concrete example.',
              tip: 'Practical rule for any presentation.',
            },
          ],
          speakPrompt:
            'Deliver a 30-second opening for a talk about a student initiative you would like to start at school.',
          speakStarter:
            '"Have you ever noticed ______? Today I want to share two reasons why our ______ initiative matters..."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which sentence is the strongest presentation signpost?',
              opts: [
                'Anyway, next thing...',
                'Second, let us look at how this saves time.',
                'Wait, I forgot.',
              ],
              ans: 'Second, let us look at how this saves time.',
            },
            {
              id: 'q2',
              prompt: '2. Clear examples make a presentation more ______.',
              opts: ['persuasive', 'persuade', 'persuading'],
              ans: 'persuasive',
            },
            {
              id: 'q3',
              prompt:
                '3. Starting a peer-reading club is an example of student ______.',
              opts: ['initiative', 'inscription', 'etiquette'],
              ans: 'initiative',
            },
          ],
          writingPrompt:
            'Write a 40–100 word outline (hook + 2 key points + closing) for a 3-minute talk on a topic you care about.',
          writingPlaceholder:
            'Hook: Have you ever wondered...? Point 1: ... Point 2: ... Closing: ...',
          writingSample:
            'Have you ever noticed how quickly our confidence grows when we speak English every day? Today I will share two persuasive benefits of a 10-minute speaking initiative. First, daily practice removes fear of mistakes. Second, peers help each other learn new words naturally.',
          rubricKeywords: [
            'initiative',
            'persuasive',
            'first',
            'second',
            'today',
          ],
        },
      },
      {
        id: 'u6-l2',
        unitId: 'u6',
        orderIndex: 2,
        title: 'Handling Follow-Up Questions Calmly',
        lessonType: 'standard',
        totalMin: 15,
        speakingMin: 11,
        content: {
          whatToDo:
            'Practice pausing calmly, acknowledging an audience question, and answering in two clear sentences without memorizing a script.',
          whyMatters:
            'Confident Q&A responses show real mastery in classroom presentations, assemblies, and future interviews.',
          urduIntro:
            'اس سبق میں آپ پریزنٹیشن کے بعد پوچھے جانے والے سوالات کا پراعتماد اور مختصر جواب دینا سیکھیں گے۔',
          conceptTitle: 'Thank -> Answer Directly -> Add One Example',
          conceptLead:
            'Buy yourself two calm seconds to think by thanking the questioner before answering directly:',
          urduConcept:
            'سوال پوچھنے والے کا شکریہ ادا کریں، براہِ راست جواب دیں، اور ایک مختصر مثال شامل کریں۔',
          badExample: '"Uh, I did not write that down so I do not know."',
          goodExample:
            '"Thank you for that thoughtful question. Our peer-tutoring initiative would start with just ten minutes after assembly, using volunteers from our cohort."',
          examples: [
            {
              sentence:
                'That is a great question — let me share one practical example from our lab.',
              tip: 'Calm bridge phrase before answering.',
            },
            {
              sentence:
                'If we test this persuasive idea for one month, teachers can review our results.',
              tip: 'Constructive response to a tough question.',
            },
          ],
          speakPrompt:
            'Imagine a teacher asks how your student club will stay active during busy weeks. Answer calmly in 2–3 sentences.',
          speakStarter:
            '"Thank you for asking. To keep our ______ initiative steady, we could ______. For example, ______."',
          grammarQs: [
            {
              id: 'q1',
              prompt:
                '1. Which phrase gives you a calm moment before answering a follow-up question?',
              opts: [
                'Don’t ask hard questions.',
                'Thank you for that thoughtful question.',
                'I have no idea.',
              ],
              ans: 'Thank you for that thoughtful question.',
            },
            {
              id: 'q2',
              prompt:
                '2. Backing up your answer with a real example makes it more ______.',
              opts: ['persuasive', 'persuading', 'persuade'],
              ans: 'persuasive',
            },
            {
              id: 'q3',
              prompt:
                '3. Our cohort designed a ten-minute speaking ______ after assembly.',
              opts: ['initiative', 'contrast', 'courtyard'],
              ans: 'initiative',
            },
          ],
          writingPrompt:
            'Write 40–100 words preparing calm answers to two possible audience questions about a school presentation.',
          writingPlaceholder:
            'Example: Thank you for that question. Our student initiative stays manageable because...',
          writingSample:
            'Thank you for that thoughtful question about student schedules. Our peer-speaking initiative stays manageable because each session lasts only ten minutes during lab warm-ups. Second, rotating group leaders ensures no single student carries all the work, which makes the plan persuasive and practical all year.',
          rubricKeywords: [
            'question',
            'initiative',
            'persuasive',
            'example',
            'thank',
          ],
        },
      },
    ],
  },
  {
    id: 'u7',
    orderIndex: 7,
    stage: 'Advanced',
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
    lessons: [],
  },
  {
    id: 'u8',
    orderIndex: 8,
    stage: 'Advanced',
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
    lessons: [],
  },
];

const EXTRA_PRACTICE_BY_UNIT_ID: Record<string, ExtraPracticeContent> = {
  u1: {
    grammarLead:
      'Extra reinforcement: practice polite group-work requests and teamwork verbs.',
    grammarQs: [
      {
        id: 'xq1',
        prompt:
          '1. Before presenting, let us ______ who will explain the final diagram.',
        opts: ['agree on', 'agrees on', 'agreed on'],
        ans: 'agree on',
      },
      {
        id: 'xq2',
        prompt:
          '2. Which sentence best encourages a quiet teammate to speak?',
        opts: [
          'Why are you silent?',
          'Would you like to share your thoughts on step two?',
          'You never help.',
        ],
        ans: 'Would you like to share your thoughts on step two?',
      },
      {
        id: 'xq3',
        prompt: '3. Paraphrasing your partner’s idea shows ______.',
        opts: ['active listening', 'rushing', 'interrupting'],
        ans: 'active listening',
      },
      {
        id: 'xq4',
        prompt:
          '4. Could we ______ the main points together before the bell rings?',
        opts: ['review', 'reviewing', 'reviewed'],
        ans: 'review',
      },
      {
        id: 'xq5',
        prompt:
          '5. When two classmates disagree politely, they say: "I see your point, ______ could we test both ideas?"',
        opts: ['however', 'because of', 'unless'],
        ans: 'however',
      },
    ],
    writingPrompt:
      'Extra Practice: Write 40–100 words describing one teamwork habit that helps your cohort finish lab projects smoothly.',
    writingPlaceholder:
      'Example: One teamwork habit that helps our cohort is checking each step together before we start...',
    writingSample:
      'One teamwork habit that helps our cohort finish projects smoothly is dividing roles clearly at the start. Whenever a partner feels unsure about a diagram, we pause to clarify the steps politely so everyone can contribute with confidence.',
    keywords: ['team', 'cohort', 'clarify', 'contribute', 'collaborat'],
  },
  u4: {
    grammarLead:
      'Extra reinforcement: master irregular past-tense verbs and descriptive articles in new sentences.',
    grammarQs: [
      {
        id: 'xq1',
        prompt:
          '1. Last month our family ______ (take) photographs near Badshahi Mosque.',
        opts: ['take', 'took', 'taken'],
        ans: 'took',
      },
      {
        id: 'xq2',
        prompt:
          '2. The guide ______ (tell) us a fascinating story about the old courtyard.',
        opts: ['told', 'telled', 'telling'],
        ans: 'told',
      },
      {
        id: 'xq3',
        prompt: '3. Choose the sentence with natural articles:',
        opts: [
          'We entered an old gate and saw the carved inscription.',
          'We entered old gate and saw carved inscription.',
          'We entered the old gate and saw a carved inscription of whole city.',
        ],
        ans: 'We entered an old gate and saw the carved inscription.',
      },
      {
        id: 'xq4',
        prompt:
          '4. While we were walking across the marble courtyard, our teacher ______ (point) to the mosaic wall.',
        opts: ['pointed', 'point', 'pointing'],
        ans: 'pointed',
      },
      {
        id: 'xq5',
        prompt:
          '5. By the end of the afternoon, everyone ______ (write) down three vivid details.',
        opts: ['had written', 'writing', 'write'],
        ans: 'had written',
      },
    ],
    writingPrompt:
      'Extra Practice: Write 40–120 words describing a memorable weekend outing or family trip using irregular past verbs (went, saw, took, told).',
    writingPlaceholder:
      'Example: Last Sunday my family went to Shalimar Gardens. We walked beside the marble pools and took photographs...',
    writingSample:
      'Last Sunday my family went to Shalimar Gardens in Lahore. We walked past the terraced courtyard and took photographs beside the preserved marble arches. Our guide told us how the Mughal builders designed the water channels, and we saw a magnificent sunset.',
    keywords: [
      'went',
      'saw',
      'took',
      'told',
      'courtyard',
      'preserved',
      'magnificent',
    ],
  },
  u5: {
    grammarLead:
      'Extra reinforcement: practice respectful formal requests and solution-focused wording.',
    grammarQs: [
      {
        id: 'xq1',
        prompt: '1. ______ we place recycling bins outside the computer lab?',
        opts: ['Could', 'Musting', 'Did'],
        ans: 'Could',
      },
      {
        id: 'xq2',
        prompt:
          '2. Choose the clearest subject line for an email to your principal:',
        opts: [
          'Hey read this',
          'Proposal: Student Water Conservation Club',
          'Water problem!!!',
        ],
        ans: 'Proposal: Student Water Conservation Club',
      },
      {
        id: 'xq3',
        prompt: '3. Turning off idle lab monitors is a ______ habit.',
        opts: ['sustainable', 'sustain', 'sustained'],
        ans: 'sustainable',
      },
      {
        id: 'xq4',
        prompt:
          '4. Our student committee ______ be grateful if you could review this short proposal.',
        opts: ['would', 'did', 'having'],
        ans: 'would',
      },
      {
        id: 'xq5',
        prompt:
          '5. Choose the most respectful closing line for a formal school message:',
        opts: [
          'Thank you for your time and guidance. Sincerely, Cohort A.',
          'Reply fast please. Bye.',
          'You must accept this today.',
        ],
        ans: 'Thank you for your time and guidance. Sincerely, Cohort A.',
      },
    ],
    writingPrompt:
      'Extra Practice: Draft a 40–120 word formal message to your school coordinator proposing a quiet reading corner or computer lab recycling bin.',
    writingPlaceholder:
      'Dear Coordinator, I am writing to suggest a practical improvement for our school lab...',
    writingSample:
      'Dear Coordinator, I am writing to share a brief proposal for placing a paper recycling bin inside our computer lab. Students often print draft sheets that could be reused or recycled cleanly. Our cohort would gladly organize a weekly check to keep the habit sustainable. Sincerely, Student Representative.',
    keywords: ['proposal', 'sustainable', 'would', 'could', 'sincerely'],
  },
};

export function getExtraPracticeContentForUnit(
  unit: CurriculumUnit
): ExtraPracticeContent {
  const custom = EXTRA_PRACTICE_BY_UNIT_ID[unit.id];
  if (custom) return custom;

  const firstLesson = unit.lessons[0];
  if (firstLesson) {
    const pooled: ExtraPracticeContent['grammarQs'] = [];
    const seenPrompts = new Set<string>();

    const pushUniqueQuestion = (q: ExtraPracticeContent['grammarQs'][number]) => {
      if (pooled.length >= 5) return;
      const stripped = q.prompt.replace(/^\s*\d+\.\s*/, '').trim();
      const key = stripped.toLowerCase();
      if (!stripped || seenPrompts.has(key)) return;
      seenPrompts.add(key);
      const nextIndex = pooled.length + 1;
      pooled.push({
        ...q,
        id: `xq${nextIndex}`,
        prompt: `${nextIndex}. ${stripped}`,
      });
    };

    for (const lesson of unit.lessons) {
      for (const q of lesson.content.grammarQs) {
        pushUniqueQuestion(q);
      }
      if (pooled.length >= 5) break;
    }

    if (pooled.length < 5) {
      for (const fallbackQ of EXTRA_PRACTICE_BY_UNIT_ID.u4!.grammarQs) {
        pushUniqueQuestion(fallbackQ);
      }
    }

    return {
      grammarLead: `Extra reinforcement for Unit ${unit.orderIndex}: ${firstLesson.content.conceptLead}`,
      grammarQs: pooled,
      writingPrompt: `Extra Practice (Unit ${unit.orderIndex}): ${firstLesson.content.writingPrompt}`,
      writingPlaceholder: firstLesson.content.writingPlaceholder,
      writingSample: firstLesson.content.writingSample,
      keywords: firstLesson.content.rubricKeywords,
    };
  }

  return EXTRA_PRACTICE_BY_UNIT_ID.u4!;
}

/**
 * Local development preview progress ONLY used when Supabase env vars are not
 * configured and NODE_ENV !== 'production'.
 */
export function buildDevPreviewLessonProgressMap(): Record<
  string,
  LessonProgressRecord
> {
  const completedIds = [
    'u1-l1',
    'u1-l2',
    'u1-l3',
    'u2-l1',
    'u2-l2',
    'u3-l1',
    'u3-l2',
    'u4-l1',
  ];

  const map: Record<string, LessonProgressRecord> = {};

  for (const lessonId of completedIds) {
    map[lessonId] = {
      lessonId,
      completedSteps: [0, 1, 2, 3, 4],
      warmupDone: true,
      guidedSpeakingDone: true,
      grammarAnswers: {},
      grammarChecked: true,
      grammarScore: 3,
      writingDraft: '',
      writingEvaluated: true,
      writingFeedback: null,
      milestoneAwarded: true,
    };
  }

  map['u4-l2'] = {
    lessonId: 'u4-l2',
    completedSteps: [0, 1],
    warmupDone: true,
    guidedSpeakingDone: false,
    grammarAnswers: {},
    grammarChecked: false,
    grammarScore: null,
    writingDraft: '',
    writingEvaluated: false,
    writingFeedback: null,
    milestoneAwarded: false,
  };

  return map;
}

export function buildDevPreviewVocabProgress(): VocabProgressItem[] {
  return [
    {
      unitId: 'u1',
      word: 'collaborate',
      practiced: true,
      pronunciationVerified: true,
    },
    {
      unitId: 'u2',
      word: 'verify',
      practiced: true,
      pronunciationVerified: false,
    },
  ];
}
