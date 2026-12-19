/**
 * Pure, zero-dependency Co-Op Partner Dialogue Evaluator & Temporary Pair Key Kernel.
 * Deterministic and directly importable in both Next.js runtime and Node unit tests.
 */

const PAIR_CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export const PARTNER_PAIR_KEY_TTL_MS = 10 * 60 * 1000;
export const PARTNER_COOP_COMPLETION_XP = 25;

export type PartnerSeat = 'A' | 'B';

export interface PartnerRoundEvaluation {
  roundNumber: number;
  wordCount: number;
  roleGoalMet: boolean;
  roleBadgeLabel: string;
  roundScore: number;
}

export interface PartnerCoOpScorecard {
  overallScore: number;
  totalWords: number;
  totalDurationSec: number;
  rolesMetCount: number;
  headline: string;
  coachTip: string;
  rounds: Record<number, PartnerRoundEvaluation>;
}

/**
 * Generates an unambiguous 6-character temporary Pair Key (excludes 0, O, 1, I, L).
 */
export function generatePartnerPairCode(randomBytes?: Uint8Array): string {
  const bytes =
    randomBytes && randomBytes.length >= 6
      ? randomBytes
      : globalThis.crypto.getRandomValues(new Uint8Array(6));

  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = (bytes[i] ?? 0) % PAIR_CODE_ALPHABET.length;
    code += PAIR_CODE_ALPHABET[idx] ?? '2';
  }
  return code;
}

/**
 * Strips spaces/hyphens, uppercases, and retains only unambiguous Pair Key symbols.
 */
export function normalizePartnerPairCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '')
    .replace(/[^2-9A-HJ-KM-NP-Z]/g, '');
}

/**
 * Formats a normalized 6-character Pair Key as XXX-XXX for clear classroom display.
 */
export function formatPartnerPairCodeDisplay(code: string): string {
  const clean = normalizePartnerPairCode(code);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
}

/**
 * Returns true when the provided string normalizes to a valid 6-character Pair Key.
 */
export function isValidPartnerPairCode(raw: string): boolean {
  return normalizePartnerPairCode(raw).length === 6;
}

/**
 * Maps 4 alternating Co-Op speaking rounds to Seat A (Host) or Seat B (Guest).
 * Rounds 1 & 3 -> Seat A; Rounds 2 & 4 -> Seat B.
 */
export function getExpectedSeatForRound(roundNumber: number): PartnerSeat {
  return roundNumber === 2 || roundNumber === 4 ? 'B' : 'A';
}

function countTranscriptWords(transcript: string): number {
  const cleaned = transcript.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

const ROUND_1_OPINION_RE =
  /\b(because|think|believe|view|important|helps|should|can|opinion|feel|prefer|need)\b/i;
const ROUND_2_QUESTION_RE =
  /\?|\b(why|how|what|could you|do you|would you|can you|have you)\b/i;
const ROUND_2_RESPONSE_RE =
  /\b(agree|point|said|shared|mean|interesting|also|think|good|right|true|understand|view)\b/i;
const ROUND_3_EXAMPLE_RE =
  /\b(for example|for instance|such as|like when|at our school|last|once|remember|class|family|city|yesterday|week|home|friend|teacher)\b/i;
const ROUND_4_SYNTHESIS_RE =
  /\b(together|both|overall|summary|conclude|conclusion|so|putting|agree|learned|difference|in short|we both|our)\b/i;

/**
 * Evaluates a single round turn against its specific Co-Op dialogue role goal.
 */
export function evaluatePartnerRoundTurn(input: {
  roundNumber: number;
  transcript: string;
  verifiedDurationSec: number;
  topicTitle: string;
}): PartnerRoundEvaluation {
  const transcript = input.transcript.trim();
  const wordCount = countTranscriptWords(transcript);
  const durationBonus = Math.min(18, Math.round(Math.max(0, input.verifiedDurationSec) * 1.4));
  const lengthScore = Math.min(42, Math.round(wordCount * 2.6));

  let roleGoalMet = false;
  let roleBadgeLabel = 'Turn Recorded';

  if (input.roundNumber === 1) {
    roleGoalMet =
      wordCount >= 8 &&
      (ROUND_1_OPINION_RE.test(transcript) || wordCount >= 14);
    roleBadgeLabel = roleGoalMet ? '✓ Clear Opening Idea' : 'Add 1 more reason';
  } else if (input.roundNumber === 2) {
    const hasQuestion = ROUND_2_QUESTION_RE.test(transcript);
    const hasResponse = ROUND_2_RESPONSE_RE.test(transcript);
    roleGoalMet = wordCount >= 6 && hasQuestion && (hasResponse || wordCount >= 10);
    roleBadgeLabel = roleGoalMet
      ? '✓ Asked Why/How Question'
      : 'Tip: End with a Why/How question';
  } else if (input.roundNumber === 3) {
    roleGoalMet =
      wordCount >= 8 &&
      (ROUND_3_EXAMPLE_RE.test(transcript) || wordCount >= 15);
    roleBadgeLabel = roleGoalMet
      ? '✓ Concrete Example Shared'
      : 'Tip: Use For example…';
  } else {
    roleGoalMet =
      wordCount >= 8 &&
      (ROUND_4_SYNTHESIS_RE.test(transcript) || wordCount >= 14);
    roleBadgeLabel = roleGoalMet
      ? '✓ Connected Both Views'
      : 'Tip: Connect both ideas';
  }

  const roleBonus = roleGoalMet ? 40 : Math.min(24, Math.round(wordCount * 1.5));
  const roundScore = Math.max(
    0,
    Math.min(100, lengthScore + durationBonus + roleBonus)
  );

  return {
    roundNumber: input.roundNumber,
    wordCount,
    roleGoalMet,
    roleBadgeLabel,
    roundScore,
  };
}

/**
 * Computes an aggregate 4-round Co-Op Dialogue Scorecard for both classmates.
 */
export function evaluatePartnerCoOpDialogue(
  turns: Record<
    number,
    { roundNumber: number; transcript: string; verifiedDurationSec: number }
  >,
  topicTitle: string
): PartnerCoOpScorecard {
  const rounds: Record<number, PartnerRoundEvaluation> = {};
  let totalWords = 0;
  let totalDurationSec = 0;
  let rolesMetCount = 0;
  let scoreSum = 0;
  let evaluatedCount = 0;
  const missedRoundHints: string[] = [];

  for (const roundNumber of [1, 2, 3, 4]) {
    const turn = turns[roundNumber];
    if (!turn) continue;
    const evaluation = evaluatePartnerRoundTurn({
      roundNumber,
      transcript: turn.transcript,
      verifiedDurationSec: turn.verifiedDurationSec,
      topicTitle,
    });
    rounds[roundNumber] = evaluation;
    totalWords += evaluation.wordCount;
    totalDurationSec += Math.max(0, Math.round(turn.verifiedDurationSec));
    if (evaluation.roleGoalMet) {
      rolesMetCount += 1;
    } else {
      missedRoundHints.push(`Round ${roundNumber} (${evaluation.roleBadgeLabel})`);
    }
    scoreSum += evaluation.roundScore;
    evaluatedCount += 1;
  }

  const overallScore =
    evaluatedCount > 0 ? Math.round(scoreSum / evaluatedCount) : 0;

  let headline = 'Solid First Co-Op Run!';
  if (overallScore >= 85 && rolesMetCount === 4) {
    headline = 'Outstanding Co-Op Dialogue!';
  } else if (overallScore >= 72 && rolesMetCount >= 3) {
    headline = 'Strong Pair Teamwork!';
  }

  let coachTip =
    'All four conversational roles clicked — try a fresh topic rematch and swap Seat A and Seat B.';
  if (missedRoundHints.length > 0) {
    coachTip = `Next rematch focus: strengthen ${missedRoundHints[0]} with one clear signpost phrase.`;
  } else if (totalWords < 45) {
    coachTip =
      'Great role structure! Next round, add one extra detail sentence per turn to stretch fluency.';
  }

  return {
    overallScore,
    totalWords,
    totalDurationSec,
    rolesMetCount,
    headline,
    coachTip,
    rounds,
  };
}
