import { matchSpokenVocabularyWord } from '../speaking/helpers.ts';
import type { ProficiencyStage, VocabItem } from '../../types/domain.ts';

export type MinimalPairFamilyId =
  | 'v-vs-w'
  | 'p-vs-f'
  | 'past-ed'
  | 'clusters-th';

export interface MinimalPairFamilyMeta {
  id: MinimalPairFamilyId;
  label: string;
  shortBadge: string;
  summary: string;
}

export interface MinimalPairDrill {
  id: string;
  familyId: MinimalPairFamilyId;
  familyLabel: string;
  wordA: string;
  ipaA: string;
  cueA: string;
  wordB: string;
  ipaB: string;
  cueB: string;
  mouthTip: string;
  urduTip: string;
  contrastSentence: string;
}

export const MINIMAL_PAIR_FAMILIES: readonly MinimalPairFamilyMeta[] = [
  {
    id: 'v-vs-w',
    label: '/v/ vs. /w/',
    shortBadge: 'V / W',
    summary: 'Light upper-teeth lip touch for /v/ vs. rounded lips for /w/.',
  },
  {
    id: 'p-vs-f',
    label: '/p/ vs. /f/',
    shortBadge: 'P / F',
    summary: 'Crisp two-lip puff for /p/ vs. steady tooth-on-lip air for /f/.',
  },
  {
    id: 'past-ed',
    label: 'Past -ed (/t/ · /d/ · /ɪd/)',
    shortBadge: 'Past -ed',
    summary: 'Add an extra /ɪd/ beat only after /t/ or /d/ sounds.',
  },
  {
    id: 'clusters-th',
    label: 'Clusters & /θ/ vs. /t/',
    shortBadge: 'TH & SP',
    summary: 'Soft tongue-tip air for /θ/ and clean /s/-clusters without "is-".',
  },
];

export const PAKISTANI_MINIMAL_PAIR_DRILLS: readonly MinimalPairDrill[] = [
  // Family 1: /v/ vs. /w/
  {
    id: 'mp-vw-1',
    familyId: 'v-vs-w',
    familyLabel: '/v/ vs. /w/',
    wordA: 'vest',
    ipaA: '/vest/',
    cueA: 'safety vest',
    wordB: 'west',
    ipaB: '/west/',
    cueB: 'west gate',
    mouthTip:
      'For /v/ in "vest", touch your upper front teeth lightly to your lower lip and buzz. For /w/ in "west", round both lips forward like saying "oo" with zero teeth contact.',
    urduTip:
      '"vest" کے /v/ کے لیے اوپر کے دانت نچلے ہونٹ پر ہلکے سے رکھیں اور آواز نکالیں، جبکہ "west" کے /w/ میں دونوں ہونٹ گول کریں اور دانت نہ لگائیں۔',
    contrastSentence:
      'Wear a bright vest while walking toward the west gate.',
  },
  {
    id: 'mp-vw-2',
    familyId: 'v-vs-w',
    familyLabel: '/v/ vs. /w/',
    wordA: 'vet',
    ipaA: '/vet/',
    cueA: 'animal doctor',
    wordB: 'wet',
    ipaB: '/wet/',
    cueB: 'rain-soaked',
    mouthTip:
      'Feel a gentle lip vibration against your upper teeth at the start of "vet". Start "wet" with small, rounded lips gliding smoothly into "eh".',
    urduTip:
      '"vet" بولتے وقت اوپر کے دانت نچلے ہونٹ کو چھو کر ہلکی سی تھرتھراہٹ پیدا کریں؛ "wet" میں صرف ہونٹ گول کر کے آواز آگے بڑھائیں۔',
    contrastSentence: 'The local vet walked across the wet courtyard.',
  },
  {
    id: 'mp-vw-3',
    familyId: 'v-vs-w',
    familyLabel: '/v/ vs. /w/',
    wordA: 'verse',
    ipaA: '/vɜːrs/',
    cueA: 'poetry stanza',
    wordB: 'worse',
    ipaB: '/wɜːrs/',
    cueB: 'more difficult',
    mouthTip:
      'Anchor your upper teeth gently on your lower lip for "verse", then keep your teeth completely away from your lips when rounding for "worse".',
    urduTip:
      '"verse" کے آغاز میں اوپر کے دانت ہلکے سے نچلے ہونٹ پر رکھیں، لیکن "worse" بولتے وقت دانتوں کو ہونٹ سے دور رکھ کر ہونٹ گول کریں۔',
    contrastSentence:
      'Rehearsing our poetry verse prevented a worse mistake.',
  },

  // Family 2: /p/ vs. /f/
  {
    id: 'mp-pf-1',
    familyId: 'p-vs-f',
    familyLabel: '/p/ vs. /f/',
    wordA: 'pair',
    ipaA: '/peər/',
    cueA: 'two partners',
    wordB: 'fair',
    ipaB: '/feər/',
    cueB: 'science exhibition',
    mouthTip:
      'Close both lips briefly and release a crisp puff of air for /p/ in "pair". For /f/ in "fair", rest your upper teeth lightly on your lower lip and let air flow continuously.',
    urduTip:
      '"pair" کے /p/ کے لیے دونوں ہونٹ بند کر کے ہوا کے ہلکے جھٹکے سے کھولیں، جبکہ "fair" کے /f/ میں اوپر کے دانت نچلے ہونٹ پر رکھ کر مسلسل ہوا نکالیں۔',
    contrastSentence:
      'Each classmate pair presented at the school science fair.',
  },
  {
    id: 'mp-pf-2',
    familyId: 'p-vs-f',
    familyLabel: '/p/ vs. /f/',
    wordA: 'past',
    ipaA: '/pɑːst/',
    cueA: 'beyond / earlier',
    wordB: 'fast',
    ipaB: '/fɑːst/',
    cueB: 'quick pace',
    mouthTip:
      'Give "past" a clean two-lip release with a tiny puff of breath, then let air hiss softly between teeth and lower lip for "fast".',
    urduTip:
      '"past" میں دونوں ہونٹ ملا کر صاف /p/ ادا کریں، اور "fast" میں اوپر کے دانت نچلے ہونٹ پر رکھ کر نرم /f/ کی آواز نکالیں۔',
    contrastSentence: 'Walk past the computer lab without rushing too fast.',
  },
  {
    id: 'mp-pf-3',
    familyId: 'p-vs-f',
    familyLabel: '/p/ vs. /f/',
    wordA: 'depend',
    ipaA: '/dɪˈpend/',
    cueA: 'rely on',
    wordB: 'defend',
    ipaB: '/dɪˈfend/',
    cueB: 'support with proof',
    mouthTip:
      'Both words stress the second syllable: close both lips cleanly on "-PEND" in "depend", and let steady breath flow through upper teeth and lower lip on "-FEND" in "defend".',
    urduTip:
      'دونوں الفاظ میں دوسرے حصے پر زور دیں: "depend" میں ہونٹ بند کر کے /p/ اور "defend" میں دانت نچلے ہونٹ پر رکھ کر /f/ صاف ادا کریں۔',
    contrastSentence:
      'Strong speakers depend on clear evidence to defend their view.',
  },

  // Family 3: Past -ed (/t/ · /d/ · /ɪd/)
  {
    id: 'mp-ed-1',
    familyId: 'past-ed',
    familyLabel: 'Past -ed (/t/ · /d/ · /ɪd/)',
    wordA: 'helped',
    ipaA: '/helpt/',
    cueA: '1 beat · crisp /t/',
    wordB: 'needed',
    ipaB: '/ˈniːdɪd/',
    cueB: '2 beats · /ɪd/ after d',
    mouthTip:
      'Keep "helped" to 1 crisp beat ending in /t/ ("helpt", never "help-id"). Add the extra /ɪd/ beat in "needed" only because "need" already ends in /d/.',
    urduTip:
      '"helped" کو صرف ایک جھٹکے میں "ہیلپٹ" بولیں ("ہیلپ اِڈ" نہیں)؛ "-ed" کا اضافی /ɪd/ حصہ صرف /t/ یا /d/ پر ختم ہونے والے الفاظ جیسے "needed" میں آتا ہے۔',
    contrastSentence:
      'Fatima helped every classmate who needed extra notes.',
  },
  {
    id: 'mp-ed-2',
    familyId: 'past-ed',
    familyLabel: 'Past -ed (/t/ · /d/ · /ɪd/)',
    wordA: 'worked',
    ipaA: '/wɜːrkt/',
    cueA: '1 beat · crisp /t/',
    wordB: 'waited',
    ipaB: '/ˈweɪtɪd/',
    cueB: '2 beats · /ɪd/ after t',
    mouthTip:
      'Say "worked" in 1 smooth beat ("workt") with no extra vowel before the /t/. Say "waited" in 2 clear beats ("WAIT-id") because "wait" ends in /t/.',
    urduTip:
      '"worked" ایک ہی تال میں "ورکٹ" ادا ہوتا ہے، جبکہ "waited" کے آخر میں /t/ ہونے کی وجہ سے دو واضح تال ("ویٹ اِڈ") بنتے ہیں۔',
    contrastSentence: 'Our group worked calmly while we waited for feedback.',
  },
  {
    id: 'mp-ed-3',
    familyId: 'past-ed',
    familyLabel: 'Past -ed (/t/ · /d/ · /ɪd/)',
    wordA: 'explained',
    ipaA: '/ɪkˈspleɪnd/',
    cueA: '2 beats · smooth /d/',
    wordB: 'invited',
    ipaB: '/ɪnˈvaɪtɪd/',
    cueB: '3 beats · /ɪd/ after t',
    mouthTip:
      'Glide smoothly from /n/ to /d/ in "explained" (2 beats, never "explain-id"). Keep all 3 beats in "invited" ("in-VI-tid") because "invite" ends in /t/.',
    urduTip:
      '"explained" میں /n/ کے فوراً بعد /d/ ملا کر دو تال میں بولیں، اور "invited" میں /t/ کی وجہ سے تین صاف تال ("اِن وائی ٹِڈ") ادا کریں۔',
    contrastSentence:
      'Bilal explained the chart and invited thoughtful questions.',
  },

  // Family 4: Clusters & /θ/ vs. /t/
  {
    id: 'mp-ct-1',
    familyId: 'clusters-th',
    familyLabel: 'Clusters & /θ/ vs. /t/',
    wordA: 'three',
    ipaA: '/θriː/',
    cueA: 'soft tongue-tip air',
    wordB: 'tree',
    ipaB: '/triː/',
    cueB: 'crisp /t/ tap',
    mouthTip:
      'Place the tip of your tongue lightly between your front teeth and blow soft air for /θ/ in "three". Tap your tongue firmly behind your upper teeth for /t/ in "tree".',
    urduTip:
      '"three" کے /θ/ کے لیے زبان کی نوک دانتوں کے درمیان ہلکے سے رکھ کر نرم ہوا نکالیں، جبکہ "tree" میں زبان تالو کے اگلے حصے سے ٹکرا کر صاف /t/ بولیں۔',
    contrastSentence:
      'Three students planted a shade tree beside the library.',
  },
  {
    id: 'mp-ct-2',
    familyId: 'clusters-th',
    familyLabel: 'Clusters & /θ/ vs. /t/',
    wordA: 'thought',
    ipaA: '/θɔːt/',
    cueA: 'soft /θ/ air',
    wordB: 'taught',
    ipaB: '/tɔːt/',
    cueB: 'crisp /t/ tap',
    mouthTip:
      'Keep the start of "thought" airy with your tongue tip lightly between your teeth, and begin "taught" with a quick, crisp /t/ tap behind the upper teeth.',
    urduTip:
      '"thought" کی شروعات دانتوں کے درمیان نرم ہوا کے ساتھ کریں، اور "taught" کا آغاز تیز اور واضح /t/ کی آواز سے کریں۔',
    contrastSentence:
      'We thought carefully about the strategy our teacher taught.',
  },
  {
    id: 'mp-ct-3',
    familyId: 'clusters-th',
    familyLabel: 'Clusters & /θ/ vs. /t/',
    wordA: 'speak',
    ipaA: '/spiːk/',
    cueA: 'start right on /s/',
    wordB: 'seek',
    ipaB: '/siːk/',
    cueB: 'smooth /s/ + /iː/',
    mouthTip:
      'Start "speak" directly on a quiet /s/ hiss into /p/ ("sss-peak" — never "is-peak"), then contrast it with the smooth open /s/ glide in "seek".',
    urduTip:
      '"speak" کو براہِ راست ہلکی /s/ کی آواز سے شروع کریں ("اِس پیک" ہرگز نہ کہیں) اور پھر /p/ ملائیں، جبکہ "seek" میں /s/ کے بعد سیدھا لمبا /iː/ بولیں۔',
    contrastSentence:
      'Speak clearly when you seek helpful guidance in class.',
  },
];

export function verifyMinimalPairTranscript(
  drill: MinimalPairDrill,
  transcript: string
): { bothMatched: boolean; matchedA: boolean; matchedB: boolean } {
  const matchedA = matchSpokenVocabularyWord(drill.wordA, transcript).matched;
  const matchedB = matchSpokenVocabularyWord(drill.wordB, transcript).matched;
  return {
    bothMatched: matchedA && matchedB,
    matchedA,
    matchedB,
  };
}

export interface SyllableStressInput extends VocabItem {
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  stage: ProficiencyStage;
}

export interface SyllableStressChallenge {
  key: string;
  word: string;
  ipa: string;
  urdu: string;
  ex: string;
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  stage: ProficiencyStage;
  ipaSyllables: string[];
  orthographicSyllables: string[];
  stressedIndex: number;
  stressPatternLabel: string;
}

const ONSET_DIGRAPHS = new Set([
  'ch',
  'sh',
  'th',
  'ph',
  'wh',
  'tr',
  'dr',
  'pr',
  'br',
  'cr',
  'gr',
  'pl',
  'bl',
  'cl',
  'gl',
  'fl',
  'sl',
  'st',
  'sp',
]);

function sliceWordProportionally(word: string, targetCount: number): string[] {
  const len = word.length;
  const count = Math.max(1, Math.min(targetCount, len));
  const slices: string[] = [];
  let prev = 0;
  for (let i = 1; i <= count; i += 1) {
    let next = Math.round((i * len) / count);
    const remaining = count - i;
    next = Math.max(prev + 1, Math.min(next, len - remaining));
    slices.push(word.slice(prev, next));
    prev = next;
  }
  return slices;
}

function splitWordIntoOrthographicSyllables(
  word: string,
  targetCount: number
): string[] {
  if (targetCount <= 1 || word.length <= targetCount) {
    return sliceWordProportionally(word, targetCount);
  }

  const spans: Array<{ start: number; end: number }> = [];
  const vowelRegex = /[aeiouy]+/gi;
  let match: RegExpExecArray | null;
  while ((match = vowelRegex.exec(word)) !== null) {
    spans.push({ start: match.index, end: match.index + match[0].length });
  }

  // Merge trailing silent 'e' when vowel groups exceed IPA syllable count
  if (spans.length > targetCount) {
    const last = spans[spans.length - 1]!;
    const isTrailingSingleE =
      last.end === word.length &&
      last.end - last.start === 1 &&
      word[last.start]?.toLowerCase() === 'e';
    const isConsonantLe =
      isTrailingSingleE &&
      last.start >= 2 &&
      word[last.start - 1]?.toLowerCase() === 'l' &&
      !/[aeiouy]/i.test(word[last.start - 2] ?? '');

    if (isTrailingSingleE && !isConsonantLe) {
      spans.pop();
    }
  }

  // Merge excess rightmost adjacent vowel groups if still above targetCount
  while (spans.length > targetCount && spans.length >= 2) {
    const rightmost = spans.pop()!;
    const prev = spans[spans.length - 1]!;
    prev.end = rightmost.end;
  }

  if (spans.length !== targetCount) {
    return sliceWordProportionally(word, targetCount);
  }

  const boundaries: number[] = [0];
  for (let i = 0; i < targetCount - 1; i += 1) {
    const leftSpan = spans[i]!;
    const rightSpan = spans[i + 1]!;
    const gapStart = leftSpan.end;
    const gapEnd = rightSpan.start;
    const gapLen = gapEnd - gapStart;

    let splitAt: number;
    if (gapLen <= 1) {
      splitAt = gapStart;
    } else {
      const lastTwo = word.slice(gapEnd - 2, gapEnd).toLowerCase();
      if (ONSET_DIGRAPHS.has(lastTwo)) {
        splitAt = gapEnd - 2;
      } else {
        splitAt = gapStart + Math.floor(gapLen / 2);
      }
    }

    const prevBoundary = boundaries[boundaries.length - 1]!;
    const remainingSlices = targetCount - 1 - i;
    const maxAllowed = word.length - remainingSlices;
    splitAt = Math.max(prevBoundary + 1, Math.min(splitAt, maxAllowed));
    boundaries.push(splitAt);
  }
  boundaries.push(word.length);

  const slices: string[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    slices.push(word.slice(boundaries[i]!, boundaries[i + 1]!));
  }

  if (
    slices.length !== targetCount ||
    slices.some((s) => s.length === 0) ||
    slices.join('') !== word
  ) {
    return sliceWordProportionally(word, targetCount);
  }

  return slices;
}

/**
 * Turns any multi-syllable single curriculum vocabulary word with a primary
 * IPA stress mark (`ˈ`) into an interactive tap-the-stressed-syllable workout.
 */
export function deriveSyllableStressChallenge(
  item: SyllableStressInput
): SyllableStressChallenge | null {
  const trimmedWord = item.word.trim();
  if (!trimmedWord || /\s/.test(trimmedWord) || !item.ipa.includes('ˈ')) {
    return null;
  }

  const cleanIpa = item.ipa.trim().replace(/^\/+|\/+$/g, '');
  const ipaSyllables = cleanIpa.split(/\.|(?<=.)(?=ˈ|ˌ)/).filter(Boolean);
  if (ipaSyllables.length < 2) {
    return null;
  }

  const stressedIndex = ipaSyllables.findIndex((seg) => seg.startsWith('ˈ'));
  if (stressedIndex < 0) {
    return null;
  }

  const orthographicSyllables = splitWordIntoOrthographicSyllables(
    trimmedWord,
    ipaSyllables.length
  );

  const stressPatternLabel = orthographicSyllables
    .map((syl, idx) =>
      idx === stressedIndex ? syl.toUpperCase() : syl.toLowerCase()
    )
    .join(' · ');

  return {
    key: `${item.unitId}::${item.word}`,
    word: trimmedWord,
    ipa: item.ipa,
    urdu: item.urdu,
    ex: item.ex,
    unitId: item.unitId,
    unitNumber: item.unitNumber,
    unitTitle: item.unitTitle,
    stage: item.stage,
    ipaSyllables,
    orthographicSyllables,
    stressedIndex,
    stressPatternLabel,
  };
}
