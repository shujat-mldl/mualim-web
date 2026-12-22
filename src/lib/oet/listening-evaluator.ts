import type { TtsVoice } from '../groq/schemas.ts';
import type {
  OetClinicalSpellingBucket,
  OetErrorGenomeId,
  OetGradeLetter,
  OetListeningDialogueTurn,
  OetListeningQuestion,
  OetListeningStudioStage,
} from '../../types/oet.ts';
import { countOetWords, normalizeOetReadingVerbatim } from './reading-evaluator.ts';
import {
  mapOetScoreToGrade,
  mapRawReceptiveToOetScaledScore,
} from './score-math.ts';

/**
 * Pure, zero-corpus, client-safe OET Listening Parts A, B & C evaluator:
 * - Bidirectional UK/US Commonwealth medical orthography equivalence
 * - 6-Bucket Clinical Spelling Mortality classifier
 * - Pre-correction distractor latch detector (EG-OET-11)
 * - Strict 3-option A/B/C MCQ validation for BOTH Part B & Part C
 * - Deterministic gender-matched multi-voice Orpheus TTS voice assignment
 */

export interface OetListeningItemEvaluation {
  questionId: string;
  questionNumber: number;
  kind: 'part_a_note_gap' | 'part_bc_mcq';
  extractId: string;
  submittedAnswer: string;
  isAnswered: boolean;
  isCorrect: boolean;
  wordCount: number;
  maxWords: number | null;
  exceededWordLimit: boolean;
  acceptedCommonwealthVariant: boolean;
  latchedPreCorrectionDistractor: boolean;
  latchedNegativePolarityTrap: boolean;
  colloquialCueHeard?: string;
  negativePolarityTrap?: string;
  spellingSlipBucket: OetClinicalSpellingBucket | null;
  expectedPrimaryAnswer: string;
  distractorTrapNote?: string;
  errorGenomeId: OetErrorGenomeId;
  explanation: string;
}

export interface OetListeningEvaluationResult {
  studioKind: 'listening';
  score: number;
  total: number;
  scorePct: number;
  passed: boolean;
  estimatedScaledScore: number;
  estimatedGrade: OetGradeLetter;
  ahpra360Ready: boolean;
  gmc350Ready: boolean;
  latchedDistractorCount: number;
  negativePolarityTrapCount: number;
  spellingSlipCount: number;
  wordLimitViolations: number;
  bucketBreakdown: Partial<Record<OetClinicalSpellingBucket, number>>;
  itemResults: Record<string, OetListeningItemEvaluation>;
  triggeredErrorGenomeIds: OetErrorGenomeId[];
}

const FEMALE_CLINICAL_VOICES: readonly TtsVoice[] = [
  'diana',
  'hannah',
  'autumn',
];
const MALE_CLINICAL_VOICES: readonly TtsVoice[] = [
  'daniel',
  'troy',
  'austin',
];

/**
 * Bidirectional UK/US medical & general orthography equivalence pairs accepted
 * on official OET Listening Part A answer keys. Distinct drug names
 * (adrenaline vs. epinephrine) are intentionally NOT auto-equated unless both
 * appear explicitly in acceptedAnswers.
 */
const MEDICAL_COMMONWEALTH_SPELLING_PAIRS: readonly (readonly [
  string,
  string,
])[] = [
  // Clinical ae / oe diphthongs
  ['haemorrhage', 'hemorrhage'],
  ['haemorrhages', 'hemorrhages'],
  ['haemorrhagic', 'hemorrhagic'],
  ['haemoglobin', 'hemoglobin'],
  ['haematoma', 'hematoma'],
  ['haematology', 'hematology'],
  ['haematuria', 'hematuria'],
  ['haematemesis', 'hematemesis'],
  ['anaemia', 'anemia'],
  ['anaemic', 'anemic'],
  ['anaesthesia', 'anesthesia'],
  ['anaesthetic', 'anesthetic'],
  ['anaesthetist', 'anesthetist'],
  ['oedema', 'edema'],
  ['oesophagus', 'esophagus'],
  ['oesophageal', 'esophageal'],
  ['oestrogen', 'estrogen'],
  ['paediatric', 'pediatric'],
  ['paediatrician', 'pediatrician'],
  ['paediatrics', 'pediatrics'],
  ['orthopaedic', 'orthopedic'],
  ['orthopaedics', 'orthopedics'],
  ['gynaecology', 'gynecology'],
  ['gynaecologist', 'gynecologist'],
  ['diarrhoea', 'diarrhea'],
  ['dyspnoea', 'dyspnea'],
  ['apnoea', 'apnea'],
  ['leukaemia', 'leukemia'],
  ['ischaemia', 'ischemia'],
  ['ischaemic', 'ischemic'],
  ['coeliac', 'celiac'],
  ['foetal', 'fetal'],
  ['foetus', 'fetus'],
  // -our / -or, -ise / -ize, -re / -er & pharmacology spelling variants
  ['tumour', 'tumor'],
  ['tumours', 'tumors'],
  ['colour', 'color'],
  ['colours', 'colors'],
  ['odour', 'odor'],
  ['behaviour', 'behavior'],
  ['behavioural', 'behavioral'],
  ['paralyse', 'paralyze'],
  ['paralysed', 'paralyzed'],
  ['cauterise', 'cauterize'],
  ['nebuliser', 'nebulizer'],
  ['catheterisation', 'catheterization'],
  ['immunisation', 'immunization'],
  ['hospitalisation', 'hospitalization'],
  ['mobilisation', 'mobilization'],
  ['stabilise', 'stabilize'],
  ['litre', 'liter'],
  ['litres', 'liters'],
  ['millilitre', 'milliliter'],
  ['millilitres', 'milliliters'],
  ['centimetre', 'centimeter'],
  ['centimetres', 'centimeters'],
  ['centre', 'center'],
  ['fibre', 'fiber'],
  ['sulphate', 'sulfate'],
  ['sulphur', 'sulfur'],
  ['counselling', 'counseling'],
  ['cancelled', 'canceled'],
  ['labelled', 'labeled'],
  ['sceptical', 'skeptical'],
];

const CANONICAL_MEDICAL_SPELLING_MAP: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  for (const [uk, us] of MEDICAL_COMMONWEALTH_SPELLING_PAIRS) {
    map.set(uk, uk);
    map.set(us, uk);
  }
  return map;
})();

function canonicalizeMedicalToken(token: string): string {
  if (token.includes('-')) {
    return token
      .split('-')
      .map((part) => CANONICAL_MEDICAL_SPELLING_MAP.get(part) ?? part)
      .join('-');
  }
  return CANONICAL_MEDICAL_SPELLING_MAP.get(token) ?? token;
}

function canonicalizeMedicalPhrase(phrase: string): string {
  return normalizeOetReadingVerbatim(phrase)
    .split(' ')
    .filter((tok) => tok.length > 0)
    .map(canonicalizeMedicalToken)
    .join(' ');
}

/**
 * Returns true if two clinical answers are identical or valid British/American
 * Commonwealth medical orthography equivalents (e.g., diarrhoea <-> diarrhea,
 * haemorrhage <-> hemorrhage, oedema <-> edema).
 */
export function areEquivalentMedicalCommonwealthSpellings(
  candidate: string,
  target: string
): boolean {
  const normCand = normalizeOetReadingVerbatim(candidate);
  const normTarget = normalizeOetReadingVerbatim(target);
  if (!normCand || !normTarget) return false;
  if (normCand === normTarget) return true;
  return canonicalizeMedicalPhrase(normCand) === canonicalizeMedicalPhrase(normTarget);
}

function boundedEditDistance(a: string, b: string): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 2) return 3;

  const prev = new Array<number>(lenB + 1);
  const curr = new Array<number>(lenB + 1);
  for (let j = 0; j <= lenB; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(
        (prev[j] ?? 99) + 1,
        (curr[j - 1] ?? 99) + 1,
        (prev[j - 1] ?? 99) + cost
      );
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > 2) return 3;
    for (let j = 0; j <= lenB; j += 1) {
      prev[j] = curr[j] ?? 99;
    }
  }

  return prev[lenB] ?? 3;
}

/**
 * Classifies a 1–2 edit near-miss clinical spelling slip into one of the 6
 * canonical OET clinical orthography mortality buckets. Returns null when the
 * answer is either correct or completely unrelated (> 2 edits).
 */
export function classifyClinicalSpellingSlip(params: {
  submitted: string;
  acceptedAnswers: readonly string[];
  hintedBucket?: OetClinicalSpellingBucket;
}): OetClinicalSpellingBucket | null {
  const normSub = normalizeOetReadingVerbatim(params.submitted);
  if (normSub.length < 4) return null;

  for (const acc of params.acceptedAnswers) {
    if (areEquivalentMedicalCommonwealthSpellings(normSub, acc)) {
      return null;
    }
  }

  let closestTarget: string | null = null;
  let closestDist = 99;
  for (const acc of params.acceptedAnswers) {
    const normAcc = normalizeOetReadingVerbatim(acc);
    if (normAcc.length < 4) continue;
    const dist = boundedEditDistance(normSub, normAcc);
    if (dist <= 2 && dist < closestDist) {
      closestDist = dist;
      closestTarget = normAcc;
    }
  }

  if (!closestTarget) return null;
  if (params.hintedBucket) return params.hintedBucket;

  const canonicalTarget = canonicalizeMedicalPhrase(closestTarget);

  // Deterministic pattern fallback across all 6 clinical spelling buckets
  if (
    /(pneum|rhin|rhythm|asthma|psori|phlegm|psych|gn|kn|wr)/.test(closestTarget)
  ) {
    return 'silent_consonant_cluster';
  }
  if (
    /(prazole|olol|pril|sartan|statin|cillin|mycin|floxacin|dipine|pam|zine|formin|mab)/.test(
      closestTarget
    )
  ) {
    return 'pharmacology_suffix';
  }
  if (closestTarget.includes('-') || normSub.includes('-')) {
    return 'compound_or_hyphen';
  }
  if (
    `${normSub}s` === closestTarget ||
    `${closestTarget}s` === normSub ||
    `${normSub}es` === closestTarget ||
    `${closestTarget}es` === normSub
  ) {
    return 'plural_inflection';
  }
  const doubledMatch = closestTarget.match(/([a-z])\1/);
  if (doubledMatch && !normSub.includes(`${doubledMatch[1]}${doubledMatch[1]}`)) {
    return 'double_consonant';
  }
  if (
    /(ae|oe|pnoe|pnea)/.test(closestTarget) ||
    /(ae|oe|pnoe|pnea)/.test(canonicalTarget)
  ) {
    return 'ae_oe_diphthong';
  }
  if (/([a-z])\1/.test(closestTarget)) {
    return 'double_consonant';
  }
  return 'double_consonant';
}

/**
 * Deterministically maps dialogue turns in an OET Listening extract to
 * gender-matched Groq Orpheus TTS voices so clinician and patient remain
 * audibly distinct and consistent throughout the extract.
 */
export function assignClinicalVoicesForExtract(
  turns: readonly OetListeningDialogueTurn[]
): TtsVoice[] {
  const speakerVoiceMap = new Map<string, TtsVoice>();
  let femaleIdx = 0;
  let maleIdx = 0;

  return turns.map((turn) => {
    const speakerKey = `${turn.speaker.trim().toLowerCase()}::${turn.gender}`;
    const existing = speakerVoiceMap.get(speakerKey);
    if (existing) return existing;

    const assigned =
      turn.gender === 'female'
        ? FEMALE_CLINICAL_VOICES[femaleIdx++ % FEMALE_CLINICAL_VOICES.length]!
        : MALE_CLINICAL_VOICES[maleIdx++ % MALE_CLINICAL_VOICES.length]!;
    speakerVoiceMap.set(speakerKey, assigned);
    return assigned;
  });
}

export function validateOetListeningMcqOptionCounts(
  questions: readonly OetListeningQuestion[]
): { valid: boolean; invalidQuestionIds: string[] } {
  const invalidQuestionIds: string[] = [];
  for (const q of questions) {
    if (q.kind === 'part_bc_mcq' && q.options.length !== 3) {
      invalidQuestionIds.push(q.id);
    }
  }
  return {
    valid: invalidQuestionIds.length === 0,
    invalidQuestionIds,
  };
}

export function evaluateOetListeningStudio(
  studio: OetListeningStudioStage,
  answersByQuestionId: Record<string, string>
): OetListeningEvaluationResult {
  const validation = validateOetListeningMcqOptionCounts(studio.questions);
  if (!validation.valid) {
    throw new Error(
      `OET Listening Part B/C MCQs must have exactly 3 options; invalid: ${validation.invalidQuestionIds.join(', ')}`
    );
  }

  let score = 0;
  let latchedDistractorCount = 0;
  let negativePolarityTrapCount = 0;
  let spellingSlipCount = 0;
  let wordLimitViolations = 0;
  const bucketBreakdown: Partial<Record<OetClinicalSpellingBucket, number>> = {};
  const itemResults: Record<string, OetListeningItemEvaluation> = {};
  const genomeSet = new Set<OetErrorGenomeId>();

  for (const q of studio.questions) {
    const submitted = (answersByQuestionId[q.id] ?? '').trim();
    const isAnswered = submitted.length > 0;

    if (q.kind === 'part_bc_mcq') {
      const isCorrect = isAnswered && submitted === q.correctAnswer;
      if (isCorrect) {
        score += 1;
      } else {
        genomeSet.add(q.errorGenomeId);
      }

      itemResults[q.id] = {
        questionId: q.id,
        questionNumber: q.questionNumber,
        kind: 'part_bc_mcq',
        extractId: q.extractId,
        submittedAnswer: submitted,
        isAnswered,
        isCorrect,
        wordCount: countOetWords(submitted),
        maxWords: null,
        exceededWordLimit: false,
        acceptedCommonwealthVariant: false,
        latchedPreCorrectionDistractor: false,
        latchedNegativePolarityTrap: false,
        spellingSlipBucket: null,
        expectedPrimaryAnswer: q.correctAnswer,
        distractorTrapNote: q.distractorTrapNote,
        errorGenomeId: q.errorGenomeId,
        explanation: q.explanation,
      };
      continue;
    }

    // Part A Consultation Note Gap
    const wordCount = countOetWords(submitted);
    const exceededWordLimit = isAnswered && wordCount > q.maxWords;
    const expectedPrimaryAnswer = q.acceptedAnswers[0] ?? '';

    const normSubmitted = normalizeOetReadingVerbatim(submitted);
    const exactMatch =
      isAnswered &&
      !exceededWordLimit &&
      q.acceptedAnswers.some(
        (acc) => normalizeOetReadingVerbatim(acc) === normSubmitted
      );
    const commonwealthMatch =
      isAnswered &&
      !exceededWordLimit &&
      !exactMatch &&
      q.acceptedAnswers.some((acc) =>
        areEquivalentMedicalCommonwealthSpellings(submitted, acc)
      );

    const isCorrect = exactMatch || commonwealthMatch;

    let latchedPreCorrectionDistractor = false;
    let latchedNegativePolarityTrap = false;
    let spellingSlipBucket: OetClinicalSpellingBucket | null = null;

    if (isCorrect) {
      score += 1;
    } else {
      genomeSet.add(q.errorGenomeId);
      if (exceededWordLimit) {
        wordLimitViolations += 1;
      }

      if (
        isAnswered &&
        q.distractorPreCorrectionTrap &&
        areEquivalentMedicalCommonwealthSpellings(
          submitted,
          q.distractorPreCorrectionTrap
        )
      ) {
        latchedPreCorrectionDistractor = true;
        latchedDistractorCount += 1;
        genomeSet.add('eg_oet_11_listening_distractor_latch');
      } else if (
        isAnswered &&
        q.negativePolarityTrap &&
        (areEquivalentMedicalCommonwealthSpellings(
          submitted,
          q.negativePolarityTrap
        ) ||
          normSubmitted.includes(
            normalizeOetReadingVerbatim(q.negativePolarityTrap)
          ))
      ) {
        latchedNegativePolarityTrap = true;
        negativePolarityTrapCount += 1;
        genomeSet.add('eg_oet_11_listening_distractor_latch');
      } else if (isAnswered && !exceededWordLimit) {
        spellingSlipBucket = classifyClinicalSpellingSlip({
          submitted,
          acceptedAnswers: q.acceptedAnswers,
          hintedBucket: q.spellingBucket,
        });
        if (spellingSlipBucket) {
          spellingSlipCount += 1;
          bucketBreakdown[spellingSlipBucket] =
            (bucketBreakdown[spellingSlipBucket] ?? 0) + 1;
          genomeSet.add('eg_oet_09_drug_dosage_si_orthography');
        }
      }
    }

    itemResults[q.id] = {
      questionId: q.id,
      questionNumber: q.questionNumber,
      kind: 'part_a_note_gap',
      extractId: q.extractId,
      submittedAnswer: submitted,
      isAnswered,
      isCorrect,
      wordCount,
      maxWords: q.maxWords,
      exceededWordLimit,
      acceptedCommonwealthVariant: commonwealthMatch,
      latchedPreCorrectionDistractor,
      latchedNegativePolarityTrap,
      colloquialCueHeard: q.colloquialCueHeard,
      negativePolarityTrap: q.negativePolarityTrap,
      spellingSlipBucket,
      expectedPrimaryAnswer,
      distractorTrapNote: q.distractorPreCorrectionTrap
        ? `Watch the pre-correction distractor: "${q.distractorPreCorrectionTrap}".`
        : q.negativePolarityTrap
          ? `Speaker explicitly ruled out or negated "${q.negativePolarityTrap}".`
          : undefined,
      errorGenomeId: q.errorGenomeId,
      explanation: q.explanation,
    };
  }

  const total = studio.questions.length;
  const scorePct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = scorePct >= studio.passThresholdPct;
  const estimatedScaledScore = mapRawReceptiveToOetScaledScore(score, total);
  const estimatedGrade = mapOetScoreToGrade(estimatedScaledScore);

  return {
    studioKind: 'listening',
    score,
    total,
    scorePct,
    passed,
    estimatedScaledScore,
    estimatedGrade,
    ahpra360Ready: estimatedScaledScore >= 360,
    gmc350Ready: estimatedScaledScore >= 350,
    latchedDistractorCount,
    negativePolarityTrapCount,
    spellingSlipCount,
    wordLimitViolations,
    bucketBreakdown,
    itemResults,
    triggeredErrorGenomeIds: Array.from(genomeSet),
  };
}
