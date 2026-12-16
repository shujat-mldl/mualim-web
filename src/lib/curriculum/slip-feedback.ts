export type SlipAttemptVerdict =
  | 'correct'
  | 'incomplete_sentence'
  | 'unchanged_slip'
  | 'slip_retained'
  | 'needs_refinement';

export interface SlipStudentTokenChip {
  text: string;
  status: 'ok' | 'flagged';
  missingAfter?: boolean;
}

export interface EvaluateWrittenSlipInput {
  slipSentence: string;
  correctedSentence: string;
  studentInput: string;
  prompt?: string;
  explanation?: string;
}

export interface WrittenSlipEvaluation {
  isCorrect: boolean;
  verdict: SlipAttemptVerdict;
  studentTrimmed: string;
  studentWordCount: number;
  targetWordCount: number;
  minRequiredWords: number;
  headline: string;
  summary: string;
  studentTokens: SlipStudentTokenChip[];
  diagnosticClues: string[];
}

interface IndexedNormToken {
  word: string;
  surfaceIndexes: number[];
}

interface EditHunk {
  before: string | null;
  removed: string[];
  added: string[];
  after: string | null;
  slipStart: number;
  slipEnd: number;
}

const CONTRACTION_EXPANSIONS: Record<string, readonly string[]> = {
  "don't": ['do', 'not'],
  "doesn't": ['does', 'not'],
  "didn't": ['did', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
  "wasn't": ['was', 'not'],
  "weren't": ['were', 'not'],
  "can't": ['cannot'],
  "couldn't": ['could', 'not'],
  "shouldn't": ['should', 'not'],
  "wouldn't": ['would', 'not'],
  "won't": ['will', 'not'],
  "haven't": ['have', 'not'],
  "hasn't": ['has', 'not'],
  "hadn't": ['had', 'not'],
  "mustn't": ['must', 'not'],
  "i'm": ['i', 'am'],
  "we're": ['we', 'are'],
  "they're": ['they', 'are'],
  "you're": ['you', 'are'],
  "it's": ['it', 'is'],
  "that's": ['that', 'is'],
  "there's": ['there', 'is'],
  "let's": ['let', 'us'],
  "i've": ['i', 'have'],
  "we've": ['we', 'have'],
  "they've": ['they', 'have'],
  "you've": ['you', 'have'],
  "i'll": ['i', 'will'],
  "we'll": ['we', 'will'],
  "you'll": ['you', 'will'],
  "they'll": ['they', 'will'],
  "he'll": ['he', 'will'],
  "she'll": ['she', 'will'],
  "it'll": ['it', 'will'],
};

const SPELLING_NORMALIZATIONS: Record<string, string> = {
  colour: 'color',
  colours: 'colors',
  colourful: 'colorful',
  organise: 'organize',
  organised: 'organized',
  organising: 'organizing',
  organisation: 'organization',
  programme: 'program',
  programmes: 'programs',
  centre: 'center',
  centres: 'centers',
  analyse: 'analyze',
  analysed: 'analyzed',
  analysing: 'analyzing',
  realise: 'realize',
  realised: 'realized',
  realising: 'realizing',
  rumour: 'rumor',
  rumours: 'rumors',
  neighbour: 'neighbor',
  neighbours: 'neighbors',
  neighbourhood: 'neighborhood',
  neighbourhoods: 'neighborhoods',
  favourite: 'favorite',
  favourites: 'favorites',
  practising: 'practicing',
  practise: 'practice',
  practised: 'practiced',
  litres: 'liters',
  litre: 'liter',
  apologise: 'apologize',
  prioritise: 'prioritize',
  recognise: 'recognize',
  summarise: 'summarize',
  behaviour: 'behavior',
  honour: 'honor',
  labour: 'labor',
  travelling: 'traveling',
  cancelled: 'canceled',
};

const NUMBER_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  sixty: '60',
  seventy: '70',
  eighty: '80',
  ninety: '90',
  hundred: '100',
};

const CLOSED_CLASS_GRAMMAR_WORDS = new Set<string>([
  'a',
  'an',
  'the',
  'to',
  'for',
  'in',
  'on',
  'at',
  'of',
  'with',
  'by',
  'from',
  'as',
  'than',
  'into',
  'about',
  'over',
  'under',
  'between',
  'during',
  'since',
  'until',
  'before',
  'after',
  'is',
  'am',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'has',
  'have',
  'had',
  'do',
  'does',
  'did',
  'will',
  'would',
  'could',
  'should',
  'can',
  'cannot',
  'may',
  'might',
  'must',
  'not',
  'much',
  'many',
  'fewer',
  'less',
  'besides',
  'beside',
  'although',
  'though',
  'however',
  'because',
  'while',
  'whereas',
  'yet',
  'nor',
  'me',
  'us',
  'him',
  'her',
  'them',
  'my',
  'our',
  'your',
  'their',
  'its',
  'his',
  'who',
  'whom',
  'whose',
  'which',
  'that',
  'these',
  'those',
]);

const POLITE_MODALS = new Set<string>([
  'could',
  'would',
  'please',
  'may',
  'let',
  'might',
]);

const COMPARATIVE_INTENSIFIERS = new Set<string>(['much', 'far', 'significantly']);

const STATIVE_CONTINUOUS_VERBS = new Set<string>([
  'understanding',
  'having',
  'knowing',
  'belonging',
  'agreeing',
  'wanting',
  'needing',
  'preferring',
  'believing',
  'liking',
  'loving',
  'depending',
  'remembering',
  'realizing',
  'meaning',
  'consisting',
]);

const UNCOUNTABLE_OR_AGREEMENT_TRIGGERS = new Set<string>([
  'equipments',
  'evidences',
  'researches',
  'informations',
  'advices',
  'furnitures',
  'homeworks',
  'feedbacks',
  'sceneries',
  'knowledges',
  'baggages',
  'luggages',
  'traffics',
  'hardworks',
  'hardwork',
  'every',
  'news',
  'data',
]);

const PASSIVE_AUXILIARIES = new Set<string>([
  'was',
  'were',
  'is',
  'are',
  'been',
  'be',
]);

const IRREGULAR_COMPARATIVES = new Set<string>([
  'better',
  'worse',
  'further',
  'farther',
  'less',
]);

const SAFE_COMMON_FUNCTION_WORDS = new Set<string>([
  'a',
  'an',
  'the',
  'and',
  'or',
  'of',
  'in',
  'on',
  'at',
  'to',
  'for',
  'by',
  'is',
  'are',
  'was',
  'were',
  'be',
  'it',
  'we',
  'i',
  'you',
  'they',
  'this',
  'that',
  'not',
]);

function normalizeQuotesAndDashes(text: string): string {
  return text
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ');
}

function stripEdgePunctuation(raw: string): string {
  return raw.replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
}

function normalizeAtomicToken(rawToken: string): string[] {
  const cleaned = stripEdgePunctuation(rawToken.toLowerCase());
  if (!cleaned) return [];

  const expanded = CONTRACTION_EXPANSIONS[cleaned];
  if (expanded) {
    return [...expanded];
  }

  // Strip stray leading/trailing apostrophes (e.g. days' -> days)
  const strippedApostrophe = cleaned.replace(/^'+|'+$/g, '');
  if (!strippedApostrophe) return [];

  const expandedAfterStrip = CONTRACTION_EXPANSIONS[strippedApostrophe];
  if (expandedAfterStrip) {
    return [...expandedAfterStrip];
  }

  const normalizedSpelling =
    SPELLING_NORMALIZATIONS[strippedApostrophe] ?? strippedApostrophe;
  const normalizedNumber = NUMBER_WORDS[normalizedSpelling] ?? normalizedSpelling;

  return [normalizedNumber];
}

function tokenizeWithSurfaceMap(rawText: string): {
  surfaceWords: string[];
  normTokens: IndexedNormToken[];
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { surfaceWords: [], normTokens: [] };
  }

  const surfaceWords = trimmed.split(/\s+/).filter(Boolean);
  const rawNorm: IndexedNormToken[] = [];

  for (let surfaceIdx = 0; surfaceIdx < surfaceWords.length; surfaceIdx++) {
    const rawSurface = surfaceWords[surfaceIdx] ?? '';
    const preNormalized = normalizeQuotesAndDashes(rawSurface);
    // Split hyphenated or dash-joined tokens symmetrically while mapping back to surfaceIdx
    const subParts = preNormalized.split(/[\s-]+/).filter(Boolean);

    for (const part of subParts) {
      const atomic = normalizeAtomicToken(part);
      for (const word of atomic) {
        rawNorm.push({ word, surfaceIndexes: [surfaceIdx] });
      }
    }
  }

  // Collapse compound numeric expressions ("four hundred" -> "400", "twenty four" -> "24")
  const merged: IndexedNormToken[] = [];
  for (let i = 0; i < rawNorm.length; i++) {
    const curr = rawNorm[i]!;
    const next = rawNorm[i + 1];

    if (next) {
      const currNum = /^\d+$/.test(curr.word) ? Number(curr.word) : NaN;
      const nextNum = /^\d+$/.test(next.word) ? Number(next.word) : NaN;

      if (
        Number.isInteger(currNum) &&
        currNum >= 1 &&
        currNum <= 9 &&
        nextNum === 100
      ) {
        merged.push({
          word: String(currNum * 100),
          surfaceIndexes: Array.from(
            new Set([...curr.surfaceIndexes, ...next.surfaceIndexes])
          ),
        });
        i += 1;
        continue;
      }

      if (
        Number.isInteger(currNum) &&
        currNum >= 20 &&
        currNum <= 90 &&
        currNum % 10 === 0 &&
        Number.isInteger(nextNum) &&
        nextNum >= 1 &&
        nextNum <= 9
      ) {
        merged.push({
          word: String(currNum + nextNum),
          surfaceIndexes: Array.from(
            new Set([...curr.surfaceIndexes, ...next.surfaceIndexes])
          ),
        });
        i += 1;
        continue;
      }
    }

    merged.push(curr);
  }

  return { surfaceWords, normTokens: merged };
}

export function normalizeForSlipComparison(text: string): string {
  return tokenizeWithSurfaceMap(text)
    .normTokens.map((t) => t.word)
    .join(' ');
}

function computeLcsPairs(
  a: readonly string[],
  b: readonly string[]
): Array<[number, number]> {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i]![j] = 1 + (dp[i + 1]?.[j + 1] ?? 0);
      } else {
        dp[i]![j] = Math.max(dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0);
      }
    }
  }

  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      i += 1;
    } else {
      j += 1;
    }
  }

  return pairs;
}

function lcsLength(a: readonly string[], b: readonly string[]): number {
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;

  let prev = new Array<number>(n + 1).fill(0);
  let curr = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        curr[j] = (prev[j - 1] ?? 0) + 1;
      } else {
        curr[j] = Math.max(prev[j] ?? 0, curr[j - 1] ?? 0);
      }
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
    curr.fill(0);
  }

  return prev[n] ?? 0;
}

function extractEditHunks(
  slipNorm: readonly string[],
  targetNorm: readonly string[],
  anchors: ReadonlyArray<[number, number]>
): EditHunk[] {
  const hunks: EditHunk[] = [];
  const boundaries: Array<[number, number]> = [
    [-1, -1],
    ...anchors,
    [slipNorm.length, targetNorm.length],
  ];

  for (let idx = 0; idx < boundaries.length - 1; idx++) {
    const [prevS, prevT] = boundaries[idx]!;
    const [nextS, nextT] = boundaries[idx + 1]!;
    const removed = slipNorm.slice(prevS + 1, nextS);
    const added = targetNorm.slice(prevT + 1, nextT);

    if (removed.length > 0 || added.length > 0) {
      hunks.push({
        before: prevS >= 0 ? (slipNorm[prevS] ?? null) : null,
        removed,
        added,
        after: nextS < slipNorm.length ? (slipNorm[nextS] ?? null) : null,
        slipStart: prevS + 1,
        slipEnd: nextS,
      });
    }
  }

  return hunks;
}

function findAllSubsequenceMatches(
  haystack: readonly string[],
  needle: readonly string[]
): number[] {
  if (needle.length === 0 || needle.length > haystack.length) return [];
  const starts: number[] = [];
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    let allMatch = true;
    for (let k = 0; k < needle.length; k++) {
      if (haystack[i + k] !== needle[k]) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      starts.push(i);
    }
  }
  return starts;
}

function containsSubsequence(
  haystack: readonly string[],
  needle: readonly string[]
): boolean {
  return findAllSubsequenceMatches(haystack, needle).length > 0;
}

function sharesMorphologicalStem(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;
  let shared = 0;
  const limit = Math.min(a.length, b.length);
  while (shared < limit && a[shared] === b[shared]) {
    shared += 1;
  }
  return shared >= 3 && shared / Math.max(a.length, b.length) >= 0.45;
}

function isCriticalGrammarHunk(hunk: EditHunk): boolean {
  if (hunk.added.length === 0 || hunk.added.length > 2) return false;
  if (hunk.removed.length === 0) return true;
  if (hunk.added.every((w) => CLOSED_CLASS_GRAMMAR_WORDS.has(w))) return true;
  if (
    hunk.removed.length === 1 &&
    hunk.added.length === 1 &&
    sharesMorphologicalStem(hunk.removed[0]!, hunk.added[0]!)
  ) {
    return true;
  }
  return false;
}

function isHunkAddSatisfied(
  hunk: EditHunk,
  studentNorm: readonly string[],
  studentSet: ReadonlySet<string>,
  targetUsesPoliteFraming: boolean
): boolean {
  if (hunk.added.length === 0) return true;

  if (hunk.added.length === 1) {
    const addedWord = hunk.added[0]!;
    if (studentSet.has(addedWord)) return true;

    if (
      targetUsesPoliteFraming &&
      POLITE_MODALS.has(addedWord) &&
      studentNorm.some((w) => POLITE_MODALS.has(w))
    ) {
      return true;
    }

    if (
      COMPARATIVE_INTENSIFIERS.has(addedWord) &&
      studentNorm.some((w) => COMPARATIVE_INTENSIFIERS.has(w))
    ) {
      return true;
    }

    return false;
  }

  // 2-word added hunk: accept if all words present, or polite modal equivalence
  const matchedCount = hunk.added.filter((w) => {
    if (studentSet.has(w)) return true;
    if (
      targetUsesPoliteFraming &&
      POLITE_MODALS.has(w) &&
      studentNorm.some((sw) => POLITE_MODALS.has(sw))
    ) {
      return true;
    }
    return false;
  }).length;

  return matchedCount === hunk.added.length;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFlexiblePhraseRegex(tokens: readonly string[]): RegExp {
  const pattern = tokens.map(escapeRegex).join('[\\s,.;:!?—–-]+');
  return new RegExp(`\\b${pattern}\\b`, 'gi');
}

function buildAddedExclusiveSet(
  slipNorm: readonly string[],
  hunks: readonly EditHunk[]
): Set<string> {
  const slipSet = new Set(slipNorm);
  const exclusive = new Set<string>();
  for (const hunk of hunks) {
    for (const word of hunk.added) {
      if (!slipSet.has(word)) {
        exclusive.add(word);
      }
    }
  }
  return exclusive;
}

function textLeaksAddedAnswer(
  text: string,
  slipNorm: readonly string[],
  targetNorm: readonly string[],
  hunks: readonly EditHunk[],
  addedExclusive: ReadonlySet<string>
): boolean {
  const normText = normalizeForSlipComparison(text);
  const targetNormStr = targetNorm.join(' ');
  if (targetNormStr && normText.includes(targetNormStr)) {
    return true;
  }

  const textTokens = normText ? normText.split(' ') : [];

  // Check any multi-word added hunk span not already present in slip
  for (const hunk of hunks) {
    if (
      hunk.added.length >= 2 &&
      !containsSubsequence(slipNorm, hunk.added) &&
      containsSubsequence(textTokens, hunk.added)
    ) {
      return true;
    }
  }

  // Check quoted segments for any added-exclusive token
  const quotedPattern = /["“'‘]([^"”'’]{1,80})["”'’]/g;
  let match: RegExpExecArray | null = quotedPattern.exec(text);
  while (match !== null) {
    const inner = match[1] ?? '';
    const innerTokens = normalizeForSlipComparison(inner)
      .split(' ')
      .filter(Boolean);
    if (innerTokens.some((tok) => addedExclusive.has(tok))) {
      return true;
    }
    match = quotedPattern.exec(text);
  }

  return false;
}

function sanitizeExplanationClue(
  explanation: string | undefined,
  slipNorm: readonly string[],
  targetNorm: readonly string[],
  hunks: readonly EditHunk[],
  addedExclusive: ReadonlySet<string>
): string | null {
  if (!explanation || !explanation.trim()) return null;

  // Split into sentence or semicolon clauses and keep only 100% spoiler-free diagnostic clauses
  const clauses = explanation
    .trim()
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const safeClauses: string[] = [];
  const imperativeFixPattern =
    /\b(use|say|write|replace|change|just\s+use|try\s+saying|prefer|add\s+["“']|pair\b.*\bwith\s+["“']|followed\s+by\s+["“'])\b/i;

  for (const clause of clauses) {
    if (
      textLeaksAddedAnswer(
        clause,
        slipNorm,
        targetNorm,
        hunks,
        addedExclusive
      )
    ) {
      continue;
    }

    const clauseTokens = normalizeForSlipComparison(clause)
      .split(' ')
      .filter(Boolean);

    // Drop any clause containing an answer-exclusive token alongside prescriptive language
    const leaksExclusiveWord = clauseTokens.some(
      (tok) =>
        addedExclusive.has(tok) &&
        (!SAFE_COMMON_FUNCTION_WORDS.has(tok) || imperativeFixPattern.test(clause))
    );
    if (leaksExclusiveWord) {
      continue;
    }

    // Even without prescriptive phrasing, never leak a non-slip content replacement word
    if (clauseTokens.some((tok) => addedExclusive.has(tok) && tok.length >= 3)) {
      continue;
    }

    safeClauses.push(clause);
  }

  if (safeClauses.length === 0) return null;
  const joined = safeClauses.join(' ').trim();
  return joined.length >= 16 ? joined : null;
}

function sanitizePromptClue(
  prompt: string | undefined,
  slipNorm: readonly string[],
  targetNorm: readonly string[],
  hunks: readonly EditHunk[],
  addedExclusive: ReadonlySet<string>
): string | null {
  if (!prompt || !prompt.trim()) return null;
  const withoutRevealTail = prompt
    .trim()
    .replace(/,?\s*then\s+reveal\b[^.!?:]*[:.]?$/i, '')
    .trim();
  const cleaned = withoutRevealTail.replace(/[:;,]\s*$/, '').trim();
  if (!cleaned) return null;
  const formatted = /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  if (
    textLeaksAddedAnswer(
      formatted,
      slipNorm,
      targetNorm,
      hunks,
      addedExclusive
    )
  ) {
    return null;
  }
  const promptTokens = normalizeForSlipComparison(formatted)
    .split(' ')
    .filter(Boolean);
  if (
    promptTokens.some(
      (tok) => addedExclusive.has(tok) && !SAFE_COMMON_FUNCTION_WORDS.has(tok)
    )
  ) {
    return null;
  }
  return formatted;
}

/**
 * Cleans legacy curriculum prompts that end in ", then reveal ..." so the
 * card copy matches the interactive whole-sentence rewrite workflow.
 */
export function formatSlipCardPrompt(prompt: string | undefined): string {
  if (!prompt || !prompt.trim()) return '';
  const trimmed = prompt.trim();
  if (/,?\s*then\s+reveal\b/i.test(trimmed)) {
    return trimmed.replace(
      /,?\s*then\s+reveal\b[^.!?:]*[:.]?$/i,
      ', then rewrite the whole sentence naturally:'
    );
  }
  return trimmed;
}

function detectLinguisticPatternClues(
  hunks: readonly EditHunk[],
  slipNorm: readonly string[],
  hasMissingMarker: boolean
): string[] {
  const clues: string[] = [];
  const addUnique = (clue: string) => {
    if (!clues.includes(clue)) {
      clues.push(clue);
    }
  };

  const slipLowerJoined = slipNorm.join(' ');

  // 1. Double comparative ("more healthier", "more better", "more faster")
  const hasDoubleComparative =
    /\bmore\s+[a-z]{3,}er\b/.test(slipLowerJoined) ||
    slipNorm.some(
      (w, idx) => w === 'more' && IRREGULAR_COMPARATIVES.has(slipNorm[idx + 1] ?? '')
    );
  if (hasDoubleComparative) {
    addUnique(
      "Avoid double comparatives: comparative words ending in -er (or irregular comparatives) already carry the comparison, so they should not be paired with 'more'."
    );
  }

  // 2. Missing connecting / helping word (pure insertion hunk)
  const hasPureInsertion =
    hasMissingMarker ||
    hunks.some((h) => h.removed.length === 0 && h.added.length > 0);
  if (hasPureInsertion) {
    addUnique(
      'Look right at the ▴ marker between the highlighted words — a connecting grammar word (such as an auxiliary verb, preposition, or article) is missing there.'
    );
  }

  // 3. Redundant extra word (pure deletion hunk)
  const hasRedundantWord = hunks.some(
    (h) => h.removed.length > 0 && h.added.length === 0
  );
  if (hasRedundantWord) {
    addUnique(
      'An extra word in the highlighted part repeats a meaning already carried by the verb, noun, or time expression. Remove the redundant word while keeping the rest of the sentence intact.'
    );
  }

  // 4. Stative -ing or "am/is/are agree"
  const hasStativeOrBeBase =
    hunks.some((h) =>
      h.removed.some((w) => STATIVE_CONTINUOUS_VERBS.has(w))
    ) ||
    /\b(am|is|are)\s+(not\s+)?(agree|belong|know|understand)\b/.test(
      slipLowerJoined
    );
  if (hasStativeOrBeBase) {
    addUnique(
      "Check the verb structure: mental states, possession, and agreement verbs normally use simple tense in natural English without continuous -ing or an extra 'am / is / are'."
    );
  }

  // 5. Passive participle / verb form mismatch
  const hasPassiveOrVerbForm = hunks.some((h) => {
    const nearPassiveAux =
      (h.before !== null && PASSIVE_AUXILIARIES.has(h.before)) ||
      h.removed.some((w) => PASSIVE_AUXILIARIES.has(w)) ||
      h.added.some((w) => PASSIVE_AUXILIARIES.has(w));
    const morphologicalVerbFix =
      h.removed.length === 1 &&
      h.added.length === 1 &&
      sharesMorphologicalStem(h.removed[0]!, h.added[0]!) &&
      !UNCOUNTABLE_OR_AGREEMENT_TRIGGERS.has(h.removed[0]!);
    return nearPassiveAux || morphologicalVerbFix;
  });
  if (hasPassiveOrVerbForm) {
    addUnique(
      'Check the verb form and tense in the highlighted phrase — make sure passive constructions use a past participle and every clause matches the time frame of the sentence.'
    );
  }

  // 6. Uncountable noun / subject-verb agreement
  const hasUncountableOrAgreement =
    hunks.some(
      (h) =>
        h.removed.some((w) => UNCOUNTABLE_OR_AGREEMENT_TRIGGERS.has(w)) ||
        (h.before === 'every' || h.before === 'oldest' || h.before === 'main')
    ) ||
    /\b(one of the\b|every\s+[a-z]+s\b|news\s+are\b|data\s+are\b)/.test(
      slipLowerJoined
    );
  if (hasUncountableOrAgreement) {
    addUnique(
      "Check singular vs. plural noun agreement — uncountable nouns stay singular in English, 'every' takes a singular noun, and 'one of the...' takes a plural noun with a singular verb."
    );
  }

  // 7. Collocation / register / polite phrasing fallback
  if (clues.length === 0) {
    addUnique(
      'Re-check the highlighted expression — replace literal word-for-word phrasing or abrupt wording with a natural English collocation and courteous tone.'
    );
  }

  return clues;
}

function redactAnswerLeaks(
  text: string,
  slipSentence: string,
  correctedSentence: string,
  slipNorm: readonly string[],
  hunks: readonly EditHunk[]
): string {
  let safe = text;
  const trimmedCorrect = correctedSentence.trim();
  const trimmedSlip = slipSentence.trim();

  // 1. Guarantee correctedSentence NEVER appears as a case-insensitive substring
  if (
    trimmedCorrect &&
    trimmedCorrect.toLowerCase() !== trimmedSlip.toLowerCase()
  ) {
    const exactRegex = new RegExp(escapeRegex(trimmedCorrect), 'gi');
    safe = safe.replace(exactRegex, 'the natural sentence');

    const targetTokens = normalizeForSlipComparison(trimmedCorrect)
      .split(' ')
      .filter(Boolean);
    if (targetTokens.length >= 2) {
      const flexTargetRegex = buildFlexiblePhraseRegex(targetTokens);
      safe = safe.replace(flexTargetRegex, 'the natural sentence');
    }
  }

  const slipSet = new Set(slipNorm);

  // 2. Scrub any added hunk span not already present in slipSentence
  for (const hunk of hunks) {
    if (hunk.added.length >= 2 && !containsSubsequence(slipNorm, hunk.added)) {
      const spanRegex = buildFlexiblePhraseRegex(hunk.added);
      safe = safe.replace(spanRegex, 'a more natural phrase');
    } else if (hunk.added.length === 1) {
      const addedWord = hunk.added[0]!;
      if (!slipSet.has(addedWord)) {
        const quotedWordRegex = new RegExp(
          `["“'‘]${escapeRegex(addedWord)}["”'’]`,
          'gi'
        );
        safe = safe.replace(quotedWordRegex, 'a natural wording');
      }
    }
  }

  // Final hard substring assertion
  if (
    trimmedCorrect &&
    safe.toLowerCase().includes(trimmedCorrect.toLowerCase())
  ) {
    return 'Check the highlighted part of your sentence and rewrite the full sentence in natural English.';
  }

  return safe;
}

function buildZeroSpoilerClues(params: {
  verdict: Exclude<SlipAttemptVerdict, 'correct'>;
  slipSentence: string;
  correctedSentence: string;
  slipNorm: readonly string[];
  targetNorm: readonly string[];
  hunks: readonly EditHunk[];
  activeHunks: readonly EditHunk[];
  hasMissingMarker: boolean;
  prompt?: string;
  explanation?: string;
}): string[] {
  const {
    verdict,
    slipSentence,
    correctedSentence,
    slipNorm,
    targetNorm,
    hunks,
    activeHunks,
    hasMissingMarker,
    prompt,
    explanation,
  } = params;

  const addedExclusive = buildAddedExclusiveSet(slipNorm, hunks);
  const rawClues: string[] = [];
  const pushUnique = (line: string | null) => {
    if (!line) return;
    const cleaned = redactAnswerLeaks(
      line,
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    ).trim();
    if (cleaned && !rawClues.includes(cleaned)) {
      rawClues.push(cleaned);
    }
  };

  if (verdict === 'incomplete_sentence') {
    pushUnique(
      'Type the complete rewritten sentence from start to finish — not just a single replacement word or short fragment.'
    );
    pushUnique(
      'Tip: Click "Use Slip as Draft" to load the original sentence into the box, then edit only the awkward part.'
    );
  }

  // Clue 1: Task focus from prompt (when safe)
  pushUnique(
    sanitizePromptClue(prompt, slipNorm, targetNorm, hunks, addedExclusive)
  );

  // Clue 2: Pattern-specific linguistic diagnosis from unfixed hunks
  const focusHunks = activeHunks.length > 0 ? activeHunks : hunks;
  const patternClues = detectLinguisticPatternClues(
    focusHunks,
    slipNorm,
    hasMissingMarker
  );
  for (const clue of patternClues) {
    if (rawClues.length < 3) {
      pushUnique(clue);
    }
  }

  // Clue 3: Safe diagnostic principle from explanation (ONLY if zero answer leakage)
  if (rawClues.length < 3) {
    pushUnique(
      sanitizeExplanationClue(
        explanation,
        slipNorm,
        targetNorm,
        hunks,
        addedExclusive
      )
    );
  }

  if (rawClues.length < 2) {
    pushUnique(
      'Read your full sentence aloud from start to finish and listen for awkward phrasing, missing helper words, or abrupt wording.'
    );
  }

  return rawClues.slice(0, 3);
}

/**
 * Checks whether an Urdu hint is 100% safe to show inside the incorrect-attempt
 * diagnostic modal without spoiling any English replacement words from `correctedSentence`.
 */
export function isUrduHintSafeForNoSpoilers(
  urduHint: string | undefined,
  slipSentence: string,
  correctedSentence: string
): boolean {
  if (!urduHint || !urduHint.trim()) return false;

  const slipNorm = tokenizeWithSurfaceMap(slipSentence).normTokens.map(
    (t) => t.word
  );
  const targetNorm = tokenizeWithSurfaceMap(correctedSentence).normTokens.map(
    (t) => t.word
  );
  const slipSet = new Set(slipNorm);
  const addedExclusive = new Set(targetNorm.filter((w) => !slipSet.has(w)));

  const latinMatches = urduHint.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) ?? [];
  if (latinMatches.length === 0) return true;

  const latinNormTokens = normalizeForSlipComparison(latinMatches.join(' '))
    .split(' ')
    .filter(Boolean);

  if (latinNormTokens.some((tok) => addedExclusive.has(tok))) {
    return false;
  }

  const targetJoined = targetNorm.join(' ');
  const latinJoined = latinNormTokens.join(' ');
  if (targetJoined && latinJoined.includes(targetJoined)) {
    return false;
  }

  return true;
}

export function evaluateWrittenSlipFix(
  input: EvaluateWrittenSlipInput
): WrittenSlipEvaluation {
  const slipSentence = input.slipSentence.trim();
  const correctedSentence = input.correctedSentence.trim();
  const studentTrimmed = input.studentInput.trim();

  const slipTokenized = tokenizeWithSurfaceMap(slipSentence);
  const targetTokenized = tokenizeWithSurfaceMap(correctedSentence);
  const studentTokenized = tokenizeWithSurfaceMap(studentTrimmed);

  const slipNorm = slipTokenized.normTokens.map((t) => t.word);
  const targetNorm = targetTokenized.normTokens.map((t) => t.word);
  const studentNorm = studentTokenized.normTokens.map((t) => t.word);

  const targetWordCount = targetNorm.length;
  const studentWordCount = studentNorm.length;
  const minRequiredWords =
    targetWordCount <= 4
      ? targetWordCount
      : Math.max(
          4,
          Math.min(targetWordCount - 1, Math.ceil(targetWordCount * 0.68))
        );

  const anchors = computeLcsPairs(slipNorm, targetNorm);
  const sharedAnchors = anchors.map(([sIdx]) => slipNorm[sIdx]!);
  const hunks = extractEditHunks(slipNorm, targetNorm, anchors);

  const surfaceFlagged = new Set<number>();
  const surfaceMissingAfter = new Set<number>();

  const markNormRangeFlagged = (startNormIdx: number, endNormIdx: number) => {
    for (let idx = startNormIdx; idx < endNormIdx; idx++) {
      const token = studentTokenized.normTokens[idx];
      if (!token) continue;
      for (const sIdx of token.surfaceIndexes) {
        surfaceFlagged.add(sIdx);
      }
    }
  };

  const markNormMissingAfter = (normIdx: number) => {
    const token = studentTokenized.normTokens[normIdx];
    if (!token || token.surfaceIndexes.length === 0) return;
    const lastSurface = token.surfaceIndexes[token.surfaceIndexes.length - 1]!;
    surfaceFlagged.add(lastSurface);
    surfaceMissingAfter.add(lastSurface);
  };

  const buildChips = (): SlipStudentTokenChip[] =>
    studentTokenized.surfaceWords.map((text, idx) => ({
      text,
      status: surfaceFlagged.has(idx) ? 'flagged' : 'ok',
      ...(surfaceMissingAfter.has(idx) ? { missingAfter: true } : {}),
    }));

  const studentNormStr = studentNorm.join(' ');
  const slipNormStr = slipNorm.join(' ');
  const targetNormStr = targetNorm.join(' ');

  // Rule 3 fast-path: exact normalized match -> correct
  if (studentNormStr.length > 0 && studentNormStr === targetNormStr) {
    return {
      isCorrect: true,
      verdict: 'correct',
      studentTrimmed,
      studentWordCount,
      targetWordCount,
      minRequiredWords,
      headline: 'Slip Spotted & Fixed!',
      summary:
        'Great catch — your whole-sentence rewrite removes the slip cleanly.',
      studentTokens: buildChips(),
      diagnosticClues: [],
    };
  }

  // Rule 2: unchanged slip (checked before incomplete_sentence so verbatim slips always get exact slip diagnostics)
  if (studentNormStr.length > 0 && studentNormStr === slipNormStr) {
    let hasMissingMarker = false;
    for (const hunk of hunks) {
      if (hunk.removed.length > 0) {
        markNormRangeFlagged(hunk.slipStart, hunk.slipEnd);
      } else if (hunk.added.length > 0) {
        hasMissingMarker = true;
        if (hunk.slipStart - 1 >= 0) {
          markNormMissingAfter(hunk.slipStart - 1);
        }
        if (hunk.slipStart < studentNorm.length) {
          markNormRangeFlagged(hunk.slipStart, hunk.slipStart + 1);
        }
      }
    }

    const headline = redactAnswerLeaks(
      'You submitted the original awkward slip unchanged',
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );
    const summary = redactAnswerLeaks(
      'Look closely at the highlighted area in your sentence — rewrite the awkward part in natural English and check again.',
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );

    return {
      isCorrect: false,
      verdict: 'unchanged_slip',
      studentTrimmed,
      studentWordCount,
      targetWordCount,
      minRequiredWords,
      headline,
      summary,
      studentTokens: buildChips(),
      diagnosticClues: buildZeroSpoilerClues({
        verdict: 'unchanged_slip',
        slipSentence,
        correctedSentence,
        slipNorm,
        targetNorm,
        hunks,
        activeHunks: hunks,
        hasMissingMarker,
        prompt: input.prompt,
        explanation: input.explanation,
      }),
    };
  }

  // Rule 1: incomplete sentence (fragment / too few words)
  if (studentWordCount < minRequiredWords) {
    for (let idx = 0; idx < studentTokenized.surfaceWords.length; idx++) {
      surfaceFlagged.add(idx);
    }

    const headline = redactAnswerLeaks(
      'Write the complete corrected sentence',
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );
    const summary = redactAnswerLeaks(
      `You typed ${studentWordCount} ${studentWordCount === 1 ? 'word' : 'words'}, but this box checks the complete rewritten sentence (at least ${minRequiredWords} words expected).`,
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );

    return {
      isCorrect: false,
      verdict: 'incomplete_sentence',
      studentTrimmed,
      studentWordCount,
      targetWordCount,
      minRequiredWords,
      headline,
      summary,
      studentTokens: buildChips(),
      diagnosticClues: buildZeroSpoilerClues({
        verdict: 'incomplete_sentence',
        slipSentence,
        correctedSentence,
        slipNorm,
        targetNorm,
        hunks,
        activeHunks: hunks,
        hasMissingMarker: false,
        prompt: input.prompt,
        explanation: input.explanation,
      }),
    };
  }

  // Rule 4: check whether any edit hunk from the original slip is still retained
  const retainedHunks: EditHunk[] = [];
  let hasMissingMarker = false;

  for (const hunk of hunks) {
    let hunkRetained = false;

    if (hunk.removed.length >= 2) {
      if (!containsSubsequence(targetNorm, hunk.removed)) {
        const fullMatches = findAllSubsequenceMatches(
          studentNorm,
          hunk.removed
        );
        if (fullMatches.length > 0) {
          hunkRetained = true;
          for (const start of fullMatches) {
            markNormRangeFlagged(start, start + hunk.removed.length);
          }
        }
      }

      // Also detect retained 2-word awkward sub-spans inside longer removed hunks (e.g. "more healthier", "discuss about")
      if (!hunkRetained && hunk.removed.length >= 3) {
        for (let k = 0; k < hunk.removed.length - 1; k++) {
          const w1 = hunk.removed[k]!;
          const w2 = hunk.removed[k + 1]!;
          const pair = [w1, w2];
          if (containsSubsequence(targetNorm, pair)) continue;
          const bothGeneric =
            SAFE_COMMON_FUNCTION_WORDS.has(w1) &&
            SAFE_COMMON_FUNCTION_WORDS.has(w2);
          if (bothGeneric) continue;

          const pairMatches = findAllSubsequenceMatches(studentNorm, pair);
          if (pairMatches.length > 0) {
            hunkRetained = true;
            for (const start of pairMatches) {
              markNormRangeFlagged(start, start + 2);
            }
          }
        }
      }
    } else if (hunk.removed.length === 1) {
      const removedWord = hunk.removed[0]!;
      const contextPatterns: Array<{
        seq: string[];
        removedOffset: number;
      }> = [];

      if (hunk.before !== null) {
        contextPatterns.push({
          seq: [hunk.before, removedWord],
          removedOffset: 1,
        });
      }
      if (hunk.after !== null) {
        contextPatterns.push({
          seq: [removedWord, hunk.after],
          removedOffset: 0,
        });
      }
      if (contextPatterns.length === 0) {
        contextPatterns.push({ seq: [removedWord], removedOffset: 0 });
      }

      for (const pattern of contextPatterns) {
        if (containsSubsequence(targetNorm, pattern.seq)) continue;
        const matches = findAllSubsequenceMatches(studentNorm, pattern.seq);
        if (matches.length > 0) {
          hunkRetained = true;
          for (const start of matches) {
            const targetIdx = start + pattern.removedOffset;
            markNormRangeFlagged(targetIdx, targetIdx + 1);
          }
        }
      }

      // Fallback when surrounding words changed slightly but the awkward slip word itself is absent from target
      if (
        !hunkRetained &&
        !targetNorm.includes(removedWord) &&
        !SAFE_COMMON_FUNCTION_WORDS.has(removedWord)
      ) {
        const directMatches = findAllSubsequenceMatches(studentNorm, [
          removedWord,
        ]);
        if (directMatches.length > 0) {
          hunkRetained = true;
          for (const start of directMatches) {
            markNormRangeFlagged(start, start + 1);
          }
        }
      }
    } else if (hunk.removed.length === 0 && hunk.added.length > 0) {
      // Pure insertion hunk (missing preposition/article/auxiliary)
      if (hunk.before !== null && hunk.after !== null) {
        const adjacentPair = [hunk.before, hunk.after];
        if (!containsSubsequence(targetNorm, adjacentPair)) {
          const pairMatches = findAllSubsequenceMatches(
            studentNorm,
            adjacentPair
          );
          if (pairMatches.length > 0) {
            hunkRetained = true;
            hasMissingMarker = true;
            for (const start of pairMatches) {
              markNormMissingAfter(start);
              markNormRangeFlagged(start + 1, start + 2);
            }
          }
        }
      }
    }

    if (hunkRetained) {
      retainedHunks.push(hunk);
    }
  }

  if (retainedHunks.length > 0) {
    const headline = redactAnswerLeaks(
      retainedHunks.length === 1
        ? 'Almost there — one awkward slip is still in your sentence'
        : 'A few awkward slips are still in your sentence',
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );
    const summary = redactAnswerLeaks(
      'Good effort! Check the highlighted area below — use the clues to polish it without losing the rest of the sentence.',
      slipSentence,
      correctedSentence,
      slipNorm,
      hunks
    );

    return {
      isCorrect: false,
      verdict: 'slip_retained',
      studentTrimmed,
      studentWordCount,
      targetWordCount,
      minRequiredWords,
      headline,
      summary,
      studentTokens: buildChips(),
      diagnosticClues: buildZeroSpoilerClues({
        verdict: 'slip_retained',
        slipSentence,
        correctedSentence,
        slipNorm,
        targetNorm,
        hunks,
        activeHunks: retainedHunks,
        hasMissingMarker,
        prompt: input.prompt,
        explanation: input.explanation,
      }),
    };
  }

  // Rule 5: zero slip hunks remain — verify whole-sentence fidelity & critical grammar fixes
  const studentSet = new Set(studentNorm);
  const targetUsesPoliteFraming = targetNorm.some((w) => POLITE_MODALS.has(w));

  const targetCoverage =
    lcsLength(studentNorm, targetNorm) / Math.max(1, targetNorm.length);
  const anchorCoverage =
    sharedAnchors.length > 0
      ? lcsLength(studentNorm, sharedAnchors) / sharedAnchors.length
      : 1;

  const criticalGrammarHunks = hunks.filter(isCriticalGrammarHunk);
  const unmetCriticalHunks = criticalGrammarHunks.filter(
    (hunk) =>
      !isHunkAddSatisfied(
        hunk,
        studentNorm,
        studentSet,
        targetUsesPoliteFraming
      )
  );

  const nonTrivialAddedTokens = hunks
    .flatMap((h) => h.added)
    .filter((w) => !SAFE_COMMON_FUNCTION_WORDS.has(w) || w === 'not');
  const satisfiedNonTrivialCount = nonTrivialAddedTokens.filter((w) => {
    if (studentSet.has(w)) return true;
    if (
      targetUsesPoliteFraming &&
      POLITE_MODALS.has(w) &&
      studentNorm.some((sw) => POLITE_MODALS.has(sw))
    ) {
      return true;
    }
    return false;
  }).length;

  const addedSatisfiedRatio =
    nonTrivialAddedTokens.length === 0
      ? 1
      : satisfiedNonTrivialCount / nonTrivialAddedTokens.length;

  const minTargetCoverage = targetNorm.length <= 7 ? 0.83 : 0.78;
  const allSingleWordGrammarMet = unmetCriticalHunks.length === 0;

  const passesFidelity =
    allSingleWordGrammarMet &&
    (targetCoverage >= minTargetCoverage ||
      (anchorCoverage >= 0.8 &&
        (criticalGrammarHunks.length > 0 || addedSatisfiedRatio >= 0.5)) ||
      (anchorCoverage >= 0.75 && addedSatisfiedRatio >= 0.5));

  if (passesFidelity) {
    return {
      isCorrect: true,
      verdict: 'correct',
      studentTrimmed,
      studentWordCount,
      targetWordCount,
      minRequiredWords,
      headline: 'Slip Spotted & Fixed!',
      summary:
        'Great catch — your whole-sentence rewrite removes the slip cleanly.',
      studentTokens: buildChips(),
      diagnosticClues: [],
    };
  }

  // Flag student tokens that diverge from target anchors so the student knows where to refine
  const studentTargetPairs = computeLcsPairs(studentNorm, targetNorm);
  const matchedStudentNormIdx = new Set(studentTargetPairs.map(([sIdx]) => sIdx));
  for (let idx = 0; idx < studentNorm.length; idx++) {
    if (!matchedStudentNormIdx.has(idx)) {
      markNormRangeFlagged(idx, idx + 1);
    }
  }

  const headline = redactAnswerLeaks(
    'You removed the slip, but the rewritten sentence needs one more polish',
    slipSentence,
    correctedSentence,
    slipNorm,
    hunks
  );
  const summary = redactAnswerLeaks(
    'Keep the core meaning of the sentence intact and double-check the highlighted words for natural grammar and phrasing.',
    slipSentence,
    correctedSentence,
    slipNorm,
    hunks
  );

  return {
    isCorrect: false,
    verdict: 'needs_refinement',
    studentTrimmed,
    studentWordCount,
    targetWordCount,
    minRequiredWords,
    headline,
    summary,
    studentTokens: buildChips(),
    diagnosticClues: buildZeroSpoilerClues({
      verdict: 'needs_refinement',
      slipSentence,
      correctedSentence,
      slipNorm,
      targetNorm,
      hunks,
      activeHunks: unmetCriticalHunks.length > 0 ? unmetCriticalHunks : hunks,
      hasMissingMarker: false,
      prompt: input.prompt,
      explanation: input.explanation,
    }),
  };
}
