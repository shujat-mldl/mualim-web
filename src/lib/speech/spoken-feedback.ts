import { matchSpokenVocabularyWord } from '../speaking/helpers.ts';
import { deriveSyllableStressChallenge } from './pronunciation-workout.ts';

export type SpokenEvaluationMode = 'sentence' | 'word_or_chunk';
export type SpokenTokenStatus = 'matched' | 'close_pronunciation' | 'missed';
export type SpokenVerdict =
  | 'good'
  | 'empty_speech'
  | 'incomplete_sentence'
  | 'missing_key_phrase'
  | 'pronunciation_slips'
  | 'off_target';

export interface SpokenPronunciationHint {
  word: string;
  ipa?: string;
  stress?: string;
  tip?: string;
}

export interface SpokenTokenDiff {
  surfaceWord: string;
  normalizedWord: string;
  status: SpokenTokenStatus;
  spokenMatch?: string;
  note?: string;
}

export interface SpokenStressAndSoundTip {
  word: string;
  cue: string;
  tip: string;
}

export interface SpokenAttemptInput {
  targetText: string;
  transcript: string;
  mode?: SpokenEvaluationMode;
  requiredPhrase?: string;
  pronunciationHints?: readonly SpokenPronunciationHint[];
}

export interface SpokenAttemptEvaluation {
  isGood: boolean;
  mode: SpokenEvaluationMode;
  verdict: SpokenVerdict;
  targetText: string;
  transcript: string;
  matchedWordCount: number;
  closeWordCount: number;
  totalTargetWords: number;
  spokenWordCount: number;
  coverageRatio: number;
  missingRequiredPhrase: boolean;
  tokenDiffs: SpokenTokenDiff[];
  coachingHeadline: string;
  coachingSubtext: string;
  stressAndSoundTips: SpokenStressAndSoundTip[];
}

const CONTRACTION_EXPANSIONS: Record<string, readonly string[]> = {
  "i'm": ['i', 'am'],
  "can't": ['can', 'not'],
  cannot: ['can', 'not'],
  "don't": ['do', 'not'],
  "doesn't": ['does', 'not'],
  "didn't": ['did', 'not'],
  "won't": ['will', 'not'],
  "couldn't": ['could', 'not'],
  "wouldn't": ['would', 'not'],
  "shouldn't": ['should', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
  "wasn't": ['was', 'not'],
  "weren't": ['were', 'not'],
  "haven't": ['have', 'not'],
  "hasn't": ['has', 'not'],
  "it's": ['it', 'is'],
  "that's": ['that', 'is'],
  "there's": ['there', 'is'],
  "let's": ['let', 'us'],
  "we're": ['we', 'are'],
  "you're": ['you', 'are'],
  "they're": ['they', 'are'],
  "i'll": ['i', 'will'],
  "we'll": ['we', 'will'],
  "i've": ['i', 'have'],
  "we've": ['we', 'have'],
};

const DIGIT_TO_WORD: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '13': 'thirteen',
  '14': 'fourteen',
  '15': 'fifteen',
  '16': 'sixteen',
  '17': 'seventeen',
  '18': 'eighteen',
  '19': 'nineteen',
  '20': 'twenty',
  '30': 'thirty',
  '40': 'forty',
  '50': 'fifty',
  '60': 'sixty',
  '100': 'hundred',
};

interface SurfaceToken {
  surfaceWord: string;
  normalizedWord: string;
  canonicalParts: string[];
}

interface CanonicalTargetToken {
  text: string;
  surfaceIndex: number;
}

interface CanonicalSpokenToken {
  text: string;
  rawDisplay: string;
}

function cleanSingleWordToken(raw: string): string {
  return raw
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
}

function expandCanonicalParts(cleaned: string): string[] {
  if (!cleaned) return [];

  const directExpansion = CONTRACTION_EXPANSIONS[cleaned];
  if (directExpansion) {
    return [...directExpansion];
  }

  if (DIGIT_TO_WORD[cleaned]) {
    return [DIGIT_TO_WORD[cleaned]!];
  }

  // Split hyphenated compounds (e.g. "role-play" -> ["role", "play"])
  if (cleaned.includes('-')) {
    const parts = cleaned
      .split('-')
      .map((part) => cleanSingleWordToken(part))
      .filter(Boolean)
      .flatMap((part) => expandCanonicalParts(part));
    if (parts.length > 0) return parts;
  }

  // Strip internal apostrophe for possessives or residual forms (e.g. "partner's" -> "partners")
  const alphaNum = cleaned.replace(/'/g, '');
  if (!alphaNum) return [];

  if (DIGIT_TO_WORD[alphaNum]) {
    return [DIGIT_TO_WORD[alphaNum]!];
  }

  return [alphaNum];
}

function tokenizeTargetSurface(targetText: string): SurfaceToken[] {
  const rawParts = targetText
    .replace(/\u202f/g, ' ')
    .replace(/[—–]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const tokens: SurfaceToken[] = [];
  for (const raw of rawParts) {
    const cleaned = cleanSingleWordToken(raw);
    if (!cleaned) continue;
    const canonicalParts = expandCanonicalParts(cleaned);
    if (canonicalParts.length === 0) continue;
    tokens.push({
      surfaceWord: raw,
      normalizedWord: cleaned.replace(/'/g, ''),
      canonicalParts,
    });
  }
  return tokens;
}

function tokenizeSpokenCanonical(transcript: string): {
  rawWordCount: number;
  canonical: CanonicalSpokenToken[];
} {
  const rawParts = transcript
    .replace(/\u202f/g, ' ')
    .replace(/[—–]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  let rawWordCount = 0;
  const canonical: CanonicalSpokenToken[] = [];

  for (const raw of rawParts) {
    const cleaned = cleanSingleWordToken(raw);
    if (!cleaned) continue;
    const parts = expandCanonicalParts(cleaned);
    if (parts.length === 0) continue;
    rawWordCount += 1;
    for (const part of parts) {
      canonical.push({ text: part, rawDisplay: cleaned });
    }
  }

  return { rawWordCount, canonical };
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const aChar = a[i - 1];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = aChar === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (curr[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + cost
      );
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[b.length] ?? Math.max(a.length, b.length);
}

function isDroppedPastEd(target: string, spoken: string): boolean {
  if (!target.endsWith('ed') || target.length < 5) return false;
  if (spoken === target.slice(0, -2)) return true; // walked -> walk, visited -> visit
  if (spoken === target.slice(0, -1)) return true; // preserved -> preserve, agreed -> agree
  if (target.endsWith('ied') && spoken === `${target.slice(0, -3)}y`) {
    return true; // verified -> verify
  }
  const stemNoEd = target.slice(0, -2);
  if (
    stemNoEd.length >= 4 &&
    stemNoEd[stemNoEd.length - 1] === stemNoEd[stemNoEd.length - 2] &&
    spoken === stemNoEd.slice(0, -1)
  ) {
    return true; // planned -> plan, stopped -> stop
  }
  return false;
}

function isDroppedFinalS(target: string, spoken: string): boolean {
  if (!target.endsWith('s') || target.endsWith('ss') || target.length < 4) {
    return false;
  }
  if (spoken === target.slice(0, -1)) return true; // keeps -> keep, facts -> fact
  if (target.endsWith('es') && spoken === target.slice(0, -2)) return true;
  if (target.endsWith('ies') && spoken === `${target.slice(0, -3)}y`) {
    return true;
  }
  return false;
}

function isVwSwap(target: string, spoken: string): boolean {
  if (target === spoken) return false;
  const hasVwTarget = target.includes('v') || target.includes('w');
  const hasVwSpoken = spoken.includes('v') || spoken.includes('w');
  if (!hasVwTarget || !hasVwSpoken) return false;
  if (target.replace(/v/g, 'w') === spoken.replace(/v/g, 'w')) return true;
  if (
    ((target.startsWith('v') && spoken.startsWith('w')) ||
      (target.startsWith('w') && spoken.startsWith('v'))) &&
    levenshteinDistance(target.slice(1), spoken.slice(1)) <= 1
  ) {
    return true;
  }
  return false;
}

function isPfSwap(target: string, spoken: string): boolean {
  if (target === spoken) return false;
  const hasPfTarget = target.includes('p') || target.includes('f');
  const hasPfSpoken = spoken.includes('p') || spoken.includes('f');
  if (!hasPfTarget || !hasPfSpoken) return false;
  if (target.replace(/p/g, 'f') === spoken.replace(/p/g, 'f')) return true;
  if (
    ((target.startsWith('p') && spoken.startsWith('f')) ||
      (target.startsWith('f') && spoken.startsWith('p'))) &&
    levenshteinDistance(target.slice(1), spoken.slice(1)) <= 1
  ) {
    return true;
  }
  return false;
}

function isThTdSwap(target: string, spoken: string): boolean {
  if (target === spoken) return false;
  if (target.startsWith('th') && (spoken.startsWith('t') || spoken.startsWith('d'))) {
    if (levenshteinDistance(target.slice(2), spoken.slice(1)) <= 1) {
      return true;
    }
  }
  if (spoken.startsWith('th') && (target.startsWith('t') || target.startsWith('d'))) {
    if (levenshteinDistance(spoken.slice(2), target.slice(1)) <= 1) {
      return true;
    }
  }
  if (target.includes('th') && !spoken.includes('th')) {
    if (
      target.replace(/th/g, 't') === spoken ||
      target.replace(/th/g, 'd') === spoken
    ) {
      return true;
    }
  }
  return false;
}

function isEpentheticSCluster(target: string, spoken: string): boolean {
  if (!/^s[ptkclmnw]/.test(target)) return false;
  if (spoken === `i${target}` || spoken === `e${target}`) return true;
  if (
    (spoken.startsWith('is') || spoken.startsWith('es')) &&
    levenshteinDistance(target, spoken.slice(1)) <= 1
  ) {
    return true;
  }
  return false;
}

type PairClassification =
  | { kind: 'matched'; note?: string }
  | { kind: 'close_pronunciation'; note?: string }
  | { kind: 'none' };

function classifyTokenPair(
  target: string,
  spoken: string
): PairClassification {
  if (target === spoken) {
    return { kind: 'matched' };
  }

  // 1. Explicit Pakistani EFL & grammatical ending slips (never silently marked 'matched')
  if (isDroppedPastEd(target, spoken)) {
    return { kind: 'close_pronunciation', note: 'Dropped -ed ending' };
  }
  if (isDroppedFinalS(target, spoken)) {
    return { kind: 'close_pronunciation', note: 'Dropped -s / -es ending' };
  }
  if (isVwSwap(target, spoken)) {
    return { kind: 'close_pronunciation', note: '/v/ vs. /w/ sound swap' };
  }
  if (isPfSwap(target, spoken)) {
    return { kind: 'close_pronunciation', note: '/p/ vs. /f/ sound swap' };
  }
  if (isThTdSwap(target, spoken)) {
    return { kind: 'close_pronunciation', note: '/θ/ vs. /t/ sound swap' };
  }
  if (isEpentheticSCluster(target, spoken)) {
    return {
      kind: 'close_pronunciation',
      note: 'Extra vowel before s-cluster',
    };
  }

  const dist = levenshteinDistance(target, spoken);

  // 2. Minor Whisper spelling/homophone tolerance on long words (>= 6 chars)
  if (target.length >= 6 && dist <= 1) {
    return { kind: 'matched' };
  }

  // 3. Stem/inflection or close phonetic proximity
  if (
    target.length >= 4 &&
    spoken.length >= 4 &&
    matchSpokenVocabularyWord(target, spoken).matched
  ) {
    return { kind: 'close_pronunciation', note: 'Polish word ending' };
  }

  if (
    target.length >= 5 &&
    Math.abs(target.length - spoken.length) <= 2 &&
    dist <= 2
  ) {
    return { kind: 'close_pronunciation', note: 'Polish sound & syllable stress' };
  }

  if (
    target.length === 4 &&
    spoken.length >= 3 &&
    spoken.length <= 5 &&
    dist <= 1 &&
    target[0] === spoken[0]
  ) {
    return { kind: 'close_pronunciation', note: 'Polish sound clarity' };
  }

  return { kind: 'none' };
}

interface CanonicalAlignmentCell {
  status: SpokenTokenStatus;
  spokenMatch?: string;
  note?: string;
}

function alignCanonicalSequences(
  targets: readonly CanonicalTargetToken[],
  spoken: readonly CanonicalSpokenToken[]
): CanonicalAlignmentCell[] {
  const m = targets.length;
  const n = spoken.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  // 0 = skip target (up), 1 = skip spoken (left), 2 = pair (diag)
  const trace: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  const pairCache: PairClassification[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) =>
      classifyTokenPair(targets[i]!.text, spoken[j]!.text)
    )
  );

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      let bestScore = dp[i - 1]![j]!;
      let bestDir = 0;

      const leftScore = dp[i]![j - 1]!;
      if (leftScore > bestScore) {
        bestScore = leftScore;
        bestDir = 1;
      }

      const cls = pairCache[i - 1]![j - 1]!;
      if (cls.kind !== 'none') {
        const weight = cls.kind === 'matched' ? 3 : 1.8;
        const diagScore = dp[i - 1]![j - 1]! + weight;
        if (diagScore > bestScore) {
          bestScore = diagScore;
          bestDir = 2;
        }
      }

      dp[i]![j] = bestScore;
      trace[i]![j] = bestDir;
    }
  }

  const aligned: CanonicalAlignmentCell[] = Array.from({ length: m }, () => ({
    status: 'missed',
  }));

  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    const dir = trace[i]![j]!;
    if (dir === 2) {
      const cls = pairCache[i - 1]![j - 1]!;
      if (cls.kind === 'matched' || cls.kind === 'close_pronunciation') {
        aligned[i - 1] = {
          status: cls.kind,
          spokenMatch: spoken[j - 1]!.rawDisplay,
          ...(cls.note ? { note: cls.note } : {}),
        };
      }
      i -= 1;
      j -= 1;
    } else if (dir === 1) {
      j -= 1;
    } else {
      i -= 1;
    }
  }

  return aligned;
}

function buildReadableStressCue(word: string): string | null {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length < 6) return null;

  const vowelSpans: Array<{ start: number; end: number }> = [];
  const regex = /[aeiouy]+/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(clean)) !== null) {
    vowelSpans.push({ start: match.index, end: match.index + match[0].length });
  }

  if (
    vowelSpans.length >= 3 &&
    clean.endsWith('e') &&
    vowelSpans[vowelSpans.length - 1]!.start === clean.length - 1
  ) {
    vowelSpans.pop();
  }

  if (vowelSpans.length < 3) return null;

  const boundaries: number[] = [0];
  for (let i = 0; i < vowelSpans.length - 1; i += 1) {
    const leftEnd = vowelSpans[i]!.end;
    const rightStart = vowelSpans[i + 1]!.start;
    const gap = rightStart - leftEnd;
    const splitAt = gap <= 1 ? leftEnd : leftEnd + Math.floor(gap / 2);
    boundaries.push(
      Math.max(boundaries[boundaries.length - 1]! + 1, Math.min(splitAt, clean.length - 1))
    );
  }
  boundaries.push(clean.length);

  const syllables: string[] = [];
  for (let i = 0; i < boundaries.length - 1; i += 1) {
    syllables.push(clean.slice(boundaries[i]!, boundaries[i + 1]!));
  }

  // Choose primary stressed syllable via common English phonological endings/prefixes
  let stressedIdx = 0;
  if (/(?:tion|sion|ic|ical|ial|ian|ious|ity)$/.test(clean) && syllables.length >= 2) {
    stressedIdx = syllables.length - 2;
  } else if (/^(?:con|com|de|re|pre|pro|sus|in|ex|im|ad|ap)/.test(clean) && syllables.length >= 2) {
    stressedIdx = 1;
  }

  return syllables
    .map((syl, idx) => (idx === stressedIdx ? syl.toUpperCase() : syl))
    .join(' · ');
}

function buildTipForToken(
  token: SpokenTokenDiff,
  hint: SpokenPronunciationHint | undefined
): SpokenStressAndSoundTip | null {
  const displayWord = token.surfaceWord.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '') || token.normalizedWord;
  const word = token.normalizedWord;

  if (hint) {
    let cue = hint.stress?.trim() || '';
    if (!cue && hint.ipa?.includes('ˈ')) {
      const derived = deriveSyllableStressChallenge({
        word: displayWord,
        ipa: hint.ipa,
        urdu: '',
        ex: '',
        unitId: 'hint',
        unitNumber: 1,
        unitTitle: '',
        stage: 'Foundation',
      });
      if (derived) {
        cue = derived.stressPatternLabel;
      }
    }
    if (!cue) {
      cue = hint.ipa?.trim() || buildReadableStressCue(word) || displayWord;
    }
    return {
      word: displayWord,
      cue,
      tip:
        hint.tip?.trim() ||
        'Tap the capitalized syllable beat slightly louder and clearer, then glide smoothly through the rest of the word.',
    };
  }

  if (token.note === 'Dropped -ed ending' || (token.status !== 'matched' && word.endsWith('ed') && word.length >= 5)) {
    const isIdEnding = word.endsWith('ted') || word.endsWith('ded');
    const isTEnding =
      /(?:ked|ped|sed|shed|ched|fed|xed)$/.test(word);
    return {
      word: displayWord,
      cue: isIdEnding
        ? 'Past -ed (/ɪd/ beat)'
        : isTEnding
          ? 'Past -ed (crisp /t/)'
          : 'Past -ed (smooth /d/)',
      tip: isIdEnding
        ? `Sound the final /ɪd/ beat clearly in "${displayWord}" because the base verb ends in /t/ or /d/.`
        : isTEnding
          ? `Finish "${displayWord}" with a crisp /t/ tap at the end — never drop the past-tense ending.`
          : `Close "${displayWord}" with a smooth /d/ sound so the listener hears the past tense clearly.`,
    };
  }

  if (token.note === 'Dropped -s / -es ending') {
    return {
      word: displayWord,
      cue: 'Final -s / -es',
      tip: `Hold a light final /s/ or /z/ breath at the end of "${displayWord}" so plural and verb endings stay crisp.`,
    };
  }

  if (token.note === '/v/ vs. /w/ sound swap' || (token.status !== 'matched' && (word.startsWith('v') || word.startsWith('w')) && word.length >= 3)) {
    return {
      word: displayWord,
      cue: '/v/ vs. /w/',
      tip: word.startsWith('v')
        ? `Touch your upper front teeth lightly to your lower lip and buzz for /v/ in "${displayWord}" (avoid rounding into /w/).`
        : `Round both lips forward with zero teeth contact for /w/ in "${displayWord}".`,
    };
  }

  if (token.note === '/p/ vs. /f/ sound swap') {
    return {
      word: displayWord,
      cue: '/p/ vs. /f/',
      tip: word.includes('p')
        ? `Close both lips briefly for a crisp /p/ puff in "${displayWord}".`
        : `Rest your upper teeth lightly on your lower lip for steady /f/ air in "${displayWord}".`,
    };
  }

  if (token.note === 'Extra vowel before s-cluster' || (token.status !== 'matched' && /^s[ptkclmnw]/.test(word))) {
    return {
      word: displayWord,
      cue: 'Clean s-cluster',
      tip: `Start "${displayWord}" directly on a quiet /s/ hiss without adding "is-" in front.`,
    };
  }

  if (token.note === '/θ/ vs. /t/ sound swap' || (token.status !== 'matched' && word.startsWith('th') && word.length >= 4)) {
    return {
      word: displayWord,
      cue: 'Soft /θ/ vs. /t/',
      tip: `Place your tongue tip lightly between your front teeth and blow soft air for "th" in "${displayWord}".`,
    };
  }

  const stressCue = buildReadableStressCue(word);
  if (stressCue) {
    return {
      word: displayWord,
      cue: stressCue,
      tip: 'Tap the stressed beat slightly louder and longer, then glide smoothly through the unstressed syllables.',
    };
  }

  return null;
}

/**
 * Evaluates a student's Whisper transcript against a target sentence, phrase,
 * or vocabulary item using order-preserving sequence alignment, contraction
 * & number normalization, strict whole-sentence gates, and Pakistani EFL
 * pronunciation/stress diagnostics.
 */
export function evaluateSpokenAttempt(
  input: SpokenAttemptInput
): SpokenAttemptEvaluation {
  const mode: SpokenEvaluationMode = input.mode ?? 'sentence';
  const targetText = input.targetText.trim();
  const transcript = input.transcript.trim();

  const surfaceTokens = tokenizeTargetSurface(targetText);
  const totalTargetWords = surfaceTokens.length;
  const { rawWordCount: spokenWordCount, canonical: spokenCanonical } =
    tokenizeSpokenCanonical(transcript);

  const hintByWord = new Map<string, SpokenPronunciationHint>();
  for (const hint of input.pronunciationHints ?? []) {
    const key = cleanSingleWordToken(hint.word).replace(/'/g, '');
    if (key) hintByWord.set(key, hint);
  }

  if (totalTargetWords === 0 || spokenWordCount === 0 || spokenCanonical.length === 0) {
    const emptyDiffs: SpokenTokenDiff[] = surfaceTokens.map((tok) => ({
      surfaceWord: tok.surfaceWord,
      normalizedWord: tok.normalizedWord,
      status: 'missed',
    }));

    return {
      isGood: false,
      mode,
      verdict: 'empty_speech',
      targetText,
      transcript,
      matchedWordCount: 0,
      closeWordCount: 0,
      totalTargetWords,
      spokenWordCount: 0,
      coverageRatio: 0,
      missingRequiredPhrase: Boolean(input.requiredPhrase?.trim()),
      tokenDiffs: emptyDiffs,
      coachingHeadline: "We didn't catch clear speech yet",
      coachingSubtext:
        'Check your headset microphone position, tap 0.85x Slow once, and repeat the line clearly at a steady pace.',
      stressAndSoundTips: [],
    };
  }

  // Expand target surface tokens into canonical tokens with surfaceIndex pointers
  const targetCanonical: CanonicalTargetToken[] = [];
  surfaceTokens.forEach((tok, surfaceIndex) => {
    for (const part of tok.canonicalParts) {
      targetCanonical.push({ text: part, surfaceIndex });
    }
  });

  const alignedCanonical = alignCanonicalSequences(
    targetCanonical,
    spokenCanonical
  );

  // Aggregate canonical alignment results back onto each surface word
  const tokenDiffs: SpokenTokenDiff[] = surfaceTokens.map((tok, surfaceIndex) => {
    const parts: CanonicalAlignmentCell[] = [];
    for (let k = 0; k < targetCanonical.length; k += 1) {
      if (targetCanonical[k]!.surfaceIndex === surfaceIndex) {
        parts.push(alignedCanonical[k]!);
      }
    }

    const allMatched = parts.length > 0 && parts.every((p) => p.status === 'matched');
    const anyHit = parts.some(
      (p) => p.status === 'matched' || p.status === 'close_pronunciation'
    );
    const spokenMatches = parts
      .map((p) => p.spokenMatch)
      .filter((v): v is string => Boolean(v));
    const uniqueSpoken = Array.from(new Set(spokenMatches)).join(' ');
    const firstNote = parts.find((p) => p.note)?.note;

    const status: SpokenTokenStatus = allMatched
      ? 'matched'
      : anyHit
        ? 'close_pronunciation'
        : 'missed';

    return {
      surfaceWord: tok.surfaceWord,
      normalizedWord: tok.normalizedWord,
      status,
      ...(uniqueSpoken ? { spokenMatch: uniqueSpoken } : {}),
      ...(firstNote ? { note: firstNote } : {}),
    };
  });

  const matchedWordCount = tokenDiffs.filter((d) => d.status === 'matched').length;
  const closeWordCount = tokenDiffs.filter(
    (d) => d.status === 'close_pronunciation'
  ).length;

  const exactRatio = matchedWordCount / totalTargetWords;
  const coveredRatio = (matchedWordCount + closeWordCount) / totalTargetWords;
  const weightedRatio =
    (matchedWordCount + 0.65 * closeWordCount) / totalTargetWords;
  const lengthRatio =
    spokenCanonical.length / Math.max(1, targetCanonical.length);
  const coverageRatio = Number(Math.min(1, coveredRatio).toFixed(3));

  // Required phrase verification
  let missingRequiredPhrase = false;
  const reqClean = input.requiredPhrase?.trim();
  if (reqClean) {
    const phraseMatchedDirectly = matchSpokenVocabularyWord(
      reqClean,
      transcript
    ).matched;
    if (!phraseMatchedDirectly) {
      const reqTokens = tokenizeTargetSurface(reqClean).map(
        (t) => t.normalizedWord
      );
      const allReqInDiffs =
        reqTokens.length > 0 &&
        reqTokens.every((reqWord) =>
          tokenDiffs.some(
            (d) =>
              d.normalizedWord === reqWord &&
              (d.status === 'matched' || d.status === 'close_pronunciation')
          )
        );
      missingRequiredPhrase = !allReqInDiffs;
    }
  }

  let isGood = false;
  let verdict: SpokenVerdict = 'off_target';
  let coachingHeadline = '';
  let coachingSubtext = '';

  const slipWords = tokenDiffs
    .filter((d) => d.status !== 'matched')
    .map((d) => d.surfaceWord.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''))
    .filter(Boolean)
    .slice(0, 3);

  if (mode === 'word_or_chunk') {
    if (matchedWordCount === totalTargetWords && !missingRequiredPhrase) {
      isGood = true;
      verdict = 'good';
      coachingHeadline = 'Crisp pronunciation verified!';
      coachingSubtext = 'Your sound clarity and word rhythm matched the model.';
    } else if (missingRequiredPhrase && matchedWordCount + closeWordCount > 0) {
      isGood = false;
      verdict = 'missing_key_phrase';
      coachingHeadline = `Include "${reqClean}" clearly when you repeat`;
      coachingSubtext =
        'Listen at 0.85x Slow once, then say the full phrase aloud clearly.';
    } else if (
      closeWordCount > 0 &&
      matchedWordCount + closeWordCount >= Math.ceil(totalTargetWords * 0.66)
    ) {
      isGood = false;
      verdict = 'pronunciation_slips';
      coachingHeadline = 'Very close — polish the highlighted sound and beat';
      coachingSubtext =
        slipWords.length > 0
          ? `Listen at 0.85x Slow and focus clearly on ${slipWords.map((w) => `"${w}"`).join(', ')}.`
          : 'Listen at 0.85x Slow and try saying the phrase clearly once more.';
    } else {
      isGood = false;
      verdict = 'off_target';
      coachingHeadline = 'Let’s try that word or phrase once more';
      coachingSubtext =
        'Tap 0.85x Slow to hear the model voice, then repeat the exact target phrase into your headset.';
    }
  } else if (totalTargetWords >= 4) {
    // Strict Whole-Sentence Gate
    if (lengthRatio < 0.72 || coveredRatio < 0.75) {
      isGood = false;
      verdict = 'incomplete_sentence';
      coachingHeadline =
        'Almost there — repeat the whole sentence from start to finish';
      coachingSubtext = `We heard ${matchedWordCount + closeWordCount} of ${totalTargetWords} words. Read the complete sentence aloud so your grammar and rhythm connect smoothly.`;
    } else if (missingRequiredPhrase) {
      isGood = false;
      verdict = 'missing_key_phrase';
      coachingHeadline = `Include "${reqClean}" in your full sentence`;
      coachingSubtext = `Your pacing sounded steady, but "${reqClean}" was missing or unclear. Repeat the complete sentence with that phrase clearly spoken.`;
    } else if (exactRatio < 0.75 || weightedRatio < 0.84) {
      isGood = false;
      verdict = 'pronunciation_slips';
      coachingHeadline =
        'Almost clear — polish the highlighted words and endings';
      coachingSubtext =
        slipWords.length > 0
          ? `Listen at 0.85x Slow and give extra clarity to ${slipWords.map((w) => `"${w}"`).join(', ')}.`
          : 'Listen at 0.85x Slow once and repeat the whole sentence cleanly.';
    } else {
      isGood = true;
      verdict = 'good';
      coachingHeadline = 'Clear, complete sentence delivery!';
      coachingSubtext =
        'Great pacing, crisp word endings, and smooth sentence rhythm.';
    }
  } else {
    // Short 1–3 word sentence target (e.g., "Excuse me, please.")
    const requiredExact = totalTargetWords <= 2 ? 1 : 0.66;
    if (
      coveredRatio === 1 &&
      !missingRequiredPhrase &&
      exactRatio >= requiredExact
    ) {
      isGood = true;
      verdict = 'good';
      coachingHeadline = 'Clear, complete sentence delivery!';
      coachingSubtext = 'Your pronunciation and pacing matched the model.';
    } else if (missingRequiredPhrase) {
      isGood = false;
      verdict = 'missing_key_phrase';
      coachingHeadline = `Include "${reqClean}" clearly when you repeat`;
      coachingSubtext =
        'Listen at 0.85x Slow and repeat the complete line aloud.';
    } else if (closeWordCount > 0 && coveredRatio >= 0.5) {
      isGood = false;
      verdict = 'pronunciation_slips';
      coachingHeadline = 'Almost clear — polish the highlighted sounds';
      coachingSubtext =
        slipWords.length > 0
          ? `Listen at 0.85x Slow and give clear emphasis to ${slipWords.map((w) => `"${w}"`).join(', ')}.`
          : 'Listen at 0.85x Slow and try once more.';
    } else if (matchedWordCount + closeWordCount > 0) {
      isGood = false;
      verdict = 'incomplete_sentence';
      coachingHeadline = 'Repeat all words in the short line clearly';
      coachingSubtext = `We heard ${matchedWordCount + closeWordCount} of ${totalTargetWords} words. Say the entire line from start to finish.`;
    } else {
      isGood = false;
      verdict = 'off_target';
      coachingHeadline = 'Let’s try repeating that line once more';
      coachingSubtext =
        'Tap 0.85x Slow to hear the model, then repeat the full line aloud.';
    }
  }

  // Build up to 3 targeted stress & articulatory tips
  const stressAndSoundTips: SpokenStressAndSoundTip[] = [];
  const tippedWords = new Set<string>();

  const tryAddTip = (token: SpokenTokenDiff) => {
    if (stressAndSoundTips.length >= 3) return;
    const key = token.normalizedWord;
    if (!key || tippedWords.has(key)) return;
    const tip = buildTipForToken(token, hintByWord.get(key));
    if (tip) {
      tippedWords.add(key);
      stressAndSoundTips.push(tip);
    }
  };

  // Priority 1: close_pronunciation tokens
  for (const diff of tokenDiffs) {
    if (diff.status === 'close_pronunciation') {
      tryAddTip(diff);
    }
  }

  // Priority 2: missed tokens with explicit hints or phonological value (content words >= 4 chars first)
  for (const diff of tokenDiffs) {
    if (
      diff.status === 'missed' &&
      (hintByWord.has(diff.normalizedWord) || diff.normalizedWord.length >= 4)
    ) {
      tryAddTip(diff);
    }
  }

  // Priority 3: explicit pronunciationHints on target words when attempt needs polish
  if (!isGood && stressAndSoundTips.length < 3) {
    for (const diff of tokenDiffs) {
      if (hintByWord.has(diff.normalizedWord)) {
        tryAddTip(diff);
      }
    }
  }

  return {
    isGood,
    mode,
    verdict,
    targetText,
    transcript,
    matchedWordCount,
    closeWordCount,
    totalTargetWords,
    spokenWordCount,
    coverageRatio,
    missingRequiredPhrase,
    tokenDiffs,
    coachingHeadline,
    coachingSubtext,
    stressAndSoundTips,
  };
}
