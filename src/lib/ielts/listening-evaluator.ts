import type { TtsVoice } from '../groq/schemas.ts';
import { inferSpeakerGender } from '../speech/normalize-tts.ts';
import type {
  IeltsListeningQuestion,
  IeltsListeningScriptTurn,
} from '../../types/ielts.ts';

/**
 * Pure, zero-corpus, client-safe IELTS Listening evaluator:
 * - Official hyphen-aware word counting ("check-in" = 1 word)
 * - Strict word-limit mortality & exact spelling checking
 * - Deterministic Levenshtein near-miss & high-mortality spelling diagnostics
 * - Official IELTS Listening raw-to-9-band curve
 * - Deterministic per-speaker Orpheus TTS voice assignment
 */

export interface IeltsListeningItemEvaluation {
  questionId: string;
  submittedAnswer: string;
  wordCount: number;
  maxWords: number | null;
  exceededWordLimit: boolean;
  isCorrect: boolean;
  nearMissSpellingOrPlural: boolean;
  highMortalitySpellingSlip: boolean;
  primaryAcceptedAnswer: string;
  distractorTrapNote: string;
  highMortalitySpellingWord?: string;
}

export interface IeltsListeningEvaluationResult {
  correctCount: number;
  totalQuestions: number;
  scorePct: number;
  estimatedBand: number;
  passed: boolean;
  wordLimitViolationCount: number;
  spellingNearMissCount: number;
  items: IeltsListeningItemEvaluation[];
  recommendedErrorGenomeTags: string[];
}

const FEMALE_VOICE_POOL: readonly TtsVoice[] = ['diana', 'hannah', 'autumn'];
const MALE_VOICE_POOL: readonly TtsVoice[] = ['daniel', 'austin', 'troy'];

const CODE_PREFIX_ARCHETYPES = new Set([
  'multiple_choice',
  'map_plan_diagram_labelling',
  'matching_speakers_opinions',
]);

/**
 * Bidirectional official IELTS UK / US orthography equivalence table.
 * Both British and American conventions are accepted verbatim on official
 * IELTS Listening and Reading answer keys when word limits are obeyed.
 */
const COMMONWEALTH_SPELLING_PAIRS: readonly (readonly [string, string])[] = [
  ['colour', 'color'],
  ['colours', 'colors'],
  ['coloured', 'colored'],
  ['colouring', 'coloring'],
  ['behaviour', 'behavior'],
  ['behaviours', 'behaviors'],
  ['behavioural', 'behavioral'],
  ['labour', 'labor'],
  ['labours', 'labors'],
  ['labourer', 'laborer'],
  ['labourers', 'laborers'],
  ['neighbour', 'neighbor'],
  ['neighbours', 'neighbors'],
  ['neighbourhood', 'neighborhood'],
  ['neighbourhoods', 'neighborhoods'],
  ['favour', 'favor'],
  ['favours', 'favors'],
  ['favourable', 'favorable'],
  ['honour', 'honor'],
  ['humour', 'humor'],
  ['odour', 'odor'],
  ['odours', 'odors'],
  ['vapour', 'vapor'],
  ['vapours', 'vapors'],
  ['harbour', 'harbor'],
  ['harbours', 'harbors'],
  ['centre', 'center'],
  ['centres', 'centers'],
  ['centred', 'centered'],
  ['theatre', 'theater'],
  ['theatres', 'theaters'],
  ['metre', 'meter'],
  ['metres', 'meters'],
  ['kilometre', 'kilometer'],
  ['kilometres', 'kilometers'],
  ['litre', 'liter'],
  ['litres', 'liters'],
  ['fibre', 'fiber'],
  ['fibres', 'fibers'],
  ['defence', 'defense'],
  ['offence', 'offense'],
  ['pretence', 'pretense'],
  ['licence', 'license'],
  ['organise', 'organize'],
  ['organises', 'organizes'],
  ['organised', 'organized'],
  ['organising', 'organizing'],
  ['organisation', 'organization'],
  ['organisations', 'organizations'],
  ['realise', 'realize'],
  ['realised', 'realized'],
  ['recognise', 'recognize'],
  ['recognised', 'recognized'],
  ['analyse', 'analyze'],
  ['analysed', 'analyzed'],
  ['analysing', 'analyzing'],
  ['prioritise', 'prioritize'],
  ['prioritised', 'prioritized'],
  ['urbanisation', 'urbanization'],
  ['modernisation', 'modernization'],
  ['decarbonisation', 'decarbonization'],
  ['specialise', 'specialize'],
  ['specialised', 'specialized'],
  ['minimise', 'minimize'],
  ['minimised', 'minimized'],
  ['maximise', 'maximize'],
  ['maximised', 'maximized'],
  ['optimise', 'optimize'],
  ['optimised', 'optimized'],
  ['catalogue', 'catalog'],
  ['catalogues', 'catalogs'],
  ['dialogue', 'dialog'],
  ['dialogues', 'dialogs'],
  ['programme', 'program'],
  ['programmes', 'programs'],
  ['travelling', 'traveling'],
  ['travelled', 'traveled'],
  ['traveller', 'traveler'],
  ['travellers', 'travelers'],
  ['cancelled', 'canceled'],
  ['cancelling', 'canceling'],
  ['labelled', 'labeled'],
  ['labelling', 'labeling'],
  ['modelling', 'modeling'],
  ['modelled', 'modeled'],
  ['counsellor', 'counselor'],
  ['counsellors', 'counselors'],
  ['counselling', 'counseling'],
  ['enrolment', 'enrollment'],
  ['enrolments', 'enrollments'],
  ['fulfil', 'fulfill'],
  ['skilful', 'skillful'],
  ['grey', 'gray'],
  ['tyre', 'tire'],
  ['tyres', 'tires'],
  ['aluminium', 'aluminum'],
  ['cheque', 'check'],
  ['cheques', 'checks'],
  ['jewellery', 'jewelry'],
  ['artefact', 'artifact'],
  ['artefacts', 'artifacts'],
  ['plough', 'plow'],
  ['sceptical', 'skeptical'],
];

const CANONICAL_COMMONWEALTH_TOKEN_MAP: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  for (const [uk, us] of COMMONWEALTH_SPELLING_PAIRS) {
    map.set(uk, uk);
    map.set(us, uk);
  }
  return map;
})();

function canonicalizeCommonwealthWord(token: string): string {
  if (token.includes('-')) {
    return token
      .split('-')
      .map((part) => CANONICAL_COMMONWEALTH_TOKEN_MAP.get(part) ?? part)
      .join('-');
  }
  return CANONICAL_COMMONWEALTH_TOKEN_MAP.get(token) ?? token;
}

/**
 * Returns true when two normalized IELTS Listening/Reading answers match
 * identically after bidirectional UK/US Commonwealth orthography normalization
 * (preserving word count, plural -s, and exact non-variant spelling).
 */
export function areEquivalentCommonwealthSpellings(
  submittedNorm: string,
  acceptedNorm: string
): boolean {
  if (!submittedNorm || !acceptedNorm) return false;
  if (submittedNorm === acceptedNorm) return true;

  const subTokens = submittedNorm.split(/\s+/).filter(Boolean);
  const accTokens = acceptedNorm.split(/\s+/).filter(Boolean);
  if (subTokens.length !== accTokens.length) return false;

  for (let i = 0; i < subTokens.length; i += 1) {
    const a = canonicalizeCommonwealthWord(subTokens[i]!);
    const b = canonicalizeCommonwealthWord(accTokens[i]!);
    if (a !== b) return false;
  }
  return true;
}

/**
 * Official IELTS Listening word-count rule:
 * trims whitespace and splits on whitespace so hyphenated compounds
 * (e.g., "check-in", "ground-floor") count as strictly 1 single word.
 */
export function countListeningAnswerWords(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/u).filter(Boolean).length;
}

/**
 * Normalizes surrounding quotes, trailing periods, case, and internal spacing
 * while preserving internal hyphens, digits, and exact letter spelling.
 */
export function normalizeListeningAnswer(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .replace(/\.+$/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Pure deterministic Levenshtein edit distance between two strings.
 */
export function computeLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  let prev = new Array<number>(lenB + 1);
  let curr = new Array<number>(lenB + 1);

  for (let j = 0; j <= lenB; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    const chA = a[i - 1];
    for (let j = 1; j <= lenB; j += 1) {
      const cost = chA === b[j - 1] ? 0 : 1;
      const deletion = (prev[j] ?? 0) + 1;
      const insertion = (curr[j - 1] ?? 0) + 1;
      const substitution = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(deletion, insertion, substitution);
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[lenB] ?? Math.max(lenA, lenB);
}

function extractLeadingOptionLetter(normalized: string): string | null {
  if (/^[a-i]$/.test(normalized)) {
    return normalized;
  }
  const match = normalized.match(/^([a-i])(?:\s*[—–\-:.)]\s+|\s+)/);
  return match?.[1] ?? null;
}

/**
 * Evaluates a single IELTS Listening item with strict word-limit and exact
 * spelling enforcement, plus near-miss / high-mortality spelling diagnostics.
 */
export function evaluateIeltsListeningQuestion(
  question: IeltsListeningQuestion,
  rawAnswer: string
): IeltsListeningItemEvaluation {
  const submittedAnswer = rawAnswer ?? '';
  const primaryAcceptedAnswer = question.acceptedAnswers[0] ?? '';
  const maxWords = question.maxWords ?? null;
  const wordCount = countListeningAnswerWords(submittedAnswer);
  const normalizedSubmitted = normalizeListeningAnswer(submittedAnswer);

  const baseMeta = {
    questionId: question.id,
    submittedAnswer,
    wordCount,
    maxWords,
    primaryAcceptedAnswer,
    distractorTrapNote: question.distractorTrapNote,
    ...(question.highMortalitySpellingWord
      ? { highMortalitySpellingWord: question.highMortalitySpellingWord }
      : {}),
  };

  if (!normalizedSubmitted) {
    return {
      ...baseMeta,
      exceededWordLimit: false,
      isCorrect: false,
      nearMissSpellingOrPlural: false,
      highMortalitySpellingSlip: false,
    };
  }

  if (maxWords !== null && wordCount > maxWords) {
    return {
      ...baseMeta,
      exceededWordLimit: true,
      isCorrect: false,
      nearMissSpellingOrPlural: false,
      highMortalitySpellingSlip: false,
    };
  }

  const normalizedAcceptedList = question.acceptedAnswers
    .map((ans) => normalizeListeningAnswer(ans))
    .filter((ans) => ans.length > 0);

  let isCorrect =
    normalizedAcceptedList.includes(normalizedSubmitted) ||
    normalizedAcceptedList.some((acceptedNorm) =>
      areEquivalentCommonwealthSpellings(normalizedSubmitted, acceptedNorm)
    );

  if (!isCorrect && CODE_PREFIX_ARCHETYPES.has(question.archetype)) {
    const submittedCode = extractLeadingOptionLetter(normalizedSubmitted);
    if (submittedCode) {
      isCorrect = normalizedAcceptedList.some((acceptedNorm) => {
        const acceptedCode = extractLeadingOptionLetter(acceptedNorm);
        return acceptedCode !== null && acceptedCode === submittedCode;
      });
    }
  }

  if (isCorrect) {
    return {
      ...baseMeta,
      exceededWordLimit: false,
      isCorrect: true,
      nearMissSpellingOrPlural: false,
      highMortalitySpellingSlip: false,
    };
  }

  let nearMissSpellingOrPlural = false;
  let highMortalitySpellingSlip = false;

  if (normalizedSubmitted.length >= 3) {
    let minDistance = Number.POSITIVE_INFINITY;
    for (const acceptedNorm of normalizedAcceptedList) {
      if (acceptedNorm.length < 3) continue;
      const dist = computeLevenshteinDistance(normalizedSubmitted, acceptedNorm);
      if (dist < minDistance) {
        minDistance = dist;
      }
    }

    if (question.highMortalitySpellingWord) {
      const normalizedTarget = normalizeListeningAnswer(
        question.highMortalitySpellingWord
      );
      if (normalizedTarget.length >= 3) {
        const dist = computeLevenshteinDistance(
          normalizedSubmitted,
          normalizedTarget
        );
        if (dist < minDistance) {
          minDistance = dist;
        }
      }
    }

    nearMissSpellingOrPlural =
      minDistance === 1 ||
      (minDistance === 2 && question.highMortalitySpellingWord !== undefined);
    highMortalitySpellingSlip = Boolean(
      question.highMortalitySpellingWord && minDistance <= 2
    );
  }

  return {
    ...baseMeta,
    exceededWordLimit: false,
    isCorrect: false,
    nearMissSpellingOrPlural,
    highMortalitySpellingSlip,
  };
}

/**
 * Estimates IELTS Listening Band using the official 40-question raw-to-band curve.
 */
export function estimateIeltsListeningBand(
  correctCount: number,
  totalQuestions: number
): number {
  const safeTotal = Math.max(0, totalQuestions);
  const safeCorrect = Math.max(0, Math.min(safeTotal, correctCount));
  if (safeTotal === 0 || safeCorrect === 0) return 0.0;

  const raw40 = Math.max(1, Math.round((safeCorrect / safeTotal) * 40));

  if (raw40 >= 39) return 9.0;
  if (raw40 >= 37) return 8.5;
  if (raw40 >= 35) return 8.0;
  if (raw40 >= 32) return 7.5;
  if (raw40 >= 30) return 7.0;
  if (raw40 >= 26) return 6.5;
  if (raw40 >= 23) return 6.0;
  if (raw40 >= 18) return 5.5;
  if (raw40 >= 16) return 5.0;
  if (raw40 >= 13) return 4.5;
  if (raw40 >= 10) return 4.0;
  if (raw40 >= 8) return 3.5;
  if (raw40 >= 6) return 3.0;
  if (raw40 >= 4) return 2.5;
  if (raw40 >= 2) return 2.0;
  if (raw40 >= 1) return 1.0;
  return 0.0;
}

/**
 * Evaluates a complete IELTS Listening attempt across all lesson questions.
 */
export function evaluateIeltsListeningAttempt(
  questions: readonly IeltsListeningQuestion[],
  answersByQuestionId: Record<string, string>
): IeltsListeningEvaluationResult {
  const items: IeltsListeningItemEvaluation[] = [];
  let correctCount = 0;
  let wordLimitViolationCount = 0;
  let spellingNearMissCount = 0;
  let distractorMissCount = 0;

  for (const question of questions) {
    const raw = answersByQuestionId[question.id] ?? '';
    const itemEval = evaluateIeltsListeningQuestion(question, raw);
    items.push(itemEval);

    if (itemEval.isCorrect) {
      correctCount += 1;
    } else if (itemEval.exceededWordLimit) {
      wordLimitViolationCount += 1;
    } else if (itemEval.nearMissSpellingOrPlural) {
      spellingNearMissCount += 1;
    } else {
      distractorMissCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const scorePct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const estimatedBand = estimateIeltsListeningBand(correctCount, totalQuestions);
  const passed = scorePct >= 65;

  const recommendedErrorGenomeTags: string[] = [];
  if (distractorMissCount > 0) {
    recommendedErrorGenomeTags.push('listening_early_commit_distractor');
  }
  if (wordLimitViolationCount > 0) {
    recommendedErrorGenomeTags.push('listening_hyphen_word_limit');
  }
  if (spellingNearMissCount > 0) {
    recommendedErrorGenomeTags.push('listening_high_mortality_spelling');
  }

  return {
    correctCount,
    totalQuestions,
    scorePct,
    estimatedBand,
    passed,
    wordLimitViolationCount,
    spellingNearMissCount,
    items,
    recommendedErrorGenomeTags,
  };
}

/**
 * Deterministically assigns consistent Groq Orpheus voices per normalized
 * speaker across an entire IELTS Listening script, honoring optional
 * `voiceHint` ("female" | "male") and alternating pools when unhinted.
 */
export function assignVoicesForListeningScript(
  turns: readonly IeltsListeningScriptTurn[]
): TtsVoice[] {
  const voiceBySpeaker = new Map<string, TtsVoice>();
  let femaleIdx = 0;
  let maleIdx = 0;
  let unhintedSpeakerCount = 0;
  let lastAssignedVoice: TtsVoice | null = null;
  let lastSpeakerKey: string | null = null;

  const pickFromPool = (pool: readonly TtsVoice[], cursor: number): { voice: TtsVoice; nextCursor: number } => {
    let idx = cursor;
    let candidate = pool[idx % pool.length]!;
    idx += 1;
    if (pool.length > 1 && candidate === lastAssignedVoice) {
      candidate = pool[idx % pool.length]!;
      idx += 1;
    }
    return { voice: candidate, nextCursor: idx };
  };

  return turns.map((turn) => {
    const speakerKey = turn.speaker.trim().toLowerCase() || 'speaker';
    const cached = voiceBySpeaker.get(speakerKey);
    if (cached) {
      lastAssignedVoice = cached;
      lastSpeakerKey = speakerKey;
      return cached;
    }

    let assigned: TtsVoice;
    if (turn.voiceHint === 'female') {
      const pick = pickFromPool(FEMALE_VOICE_POOL, femaleIdx);
      assigned = pick.voice;
      femaleIdx = pick.nextCursor;
    } else if (turn.voiceHint === 'male') {
      const pick = pickFromPool(MALE_VOICE_POOL, maleIdx);
      assigned = pick.voice;
      maleIdx = pick.nextCursor;
    } else {
      const inferred = inferSpeakerGender(turn.speaker);
      if (inferred === 'female') {
        const pick = pickFromPool(FEMALE_VOICE_POOL, femaleIdx);
        assigned = pick.voice;
        femaleIdx = pick.nextCursor;
      } else if (inferred === 'male') {
        const pick = pickFromPool(MALE_VOICE_POOL, maleIdx);
        assigned = pick.voice;
        maleIdx = pick.nextCursor;
      } else if (unhintedSpeakerCount % 2 === 0) {
        const pick = pickFromPool(FEMALE_VOICE_POOL, femaleIdx);
        assigned = pick.voice;
        femaleIdx = pick.nextCursor;
        unhintedSpeakerCount += 1;
      } else {
        const pick = pickFromPool(MALE_VOICE_POOL, maleIdx);
        assigned = pick.voice;
        maleIdx = pick.nextCursor;
        unhintedSpeakerCount += 1;
      }
    }

    if (
      lastSpeakerKey !== null &&
      lastSpeakerKey !== speakerKey &&
      assigned === lastAssignedVoice
    ) {
      const altPool = FEMALE_VOICE_POOL.includes(assigned)
        ? FEMALE_VOICE_POOL
        : MALE_VOICE_POOL;
      const alt = altPool.find((v) => v !== lastAssignedVoice);
      if (alt) {
        assigned = alt;
      }
    }

    voiceBySpeaker.set(speakerKey, assigned);
    lastAssignedVoice = assigned;
    lastSpeakerKey = speakerKey;
    return assigned;
  });
}
