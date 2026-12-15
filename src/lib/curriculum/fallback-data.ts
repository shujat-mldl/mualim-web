import type {
  CurriculumUnit,
  ExtraPracticeContent,
  LessonProgressRecord,
  VocabProgressItem,
} from '@/types/domain';
import { GENERATED_CURRICULUM_UNITS } from './generated-units.ts';

export const FALLBACK_CURRICULUM_UNITS: CurriculumUnit[] =
  GENERATED_CURRICULUM_UNITS;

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
    keywords: ['team', 'cohort', 'clarify', 'contribute', 'collaborate'],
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

    const pushUniqueQuestion = (
      q: ExtraPracticeContent['grammarQs'][number]
    ) => {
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
  const completedIds = ['u1-l1', 'u1-l2', 'u1-l3', 'u1-l4', 'u1-l5'];

  const map: Record<string, LessonProgressRecord> = {};

  for (const lessonId of completedIds) {
    map[lessonId] = {
      lessonId,
      completedSteps: [0, 1, 2, 3, 4],
      warmupDone: true,
      guidedSpeakingDone: true,
      grammarAnswers: {},
      grammarChecked: true,
      grammarScore: 5,
      writingDraft: '',
      writingEvaluated: true,
      writingFeedback: null,
      milestoneAwarded: true,
    };
  }

  map['u9-l1'] = {
    lessonId: 'u9-l1',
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
