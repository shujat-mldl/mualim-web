import { z } from 'zod';
import {
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_EMPLOYER_BAR_PROFILES,
  mapBarsToNhsZeroToThree,
} from '@/lib/career/rubric-math';
import {
  evaluateCareerTechnicalTradeoff,
  evaluateCareerWorkplaceAuthority,
  type EvaluateCareerTechnicalTradeoffInput,
  type EvaluateCareerWorkplaceAuthorityInput,
} from '@/lib/career/tradeoff-workplace-evaluator';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import type {
  CareerBarsDimensionScores,
  CareerHireVerdict,
  CareerTechnicalTradeoffEvaluationResult,
  CareerWorkplaceAuthorityEvaluationResult,
} from '@/types/career';

/**
 * Strictly server-only zero-retention Groq C5 Technical/Case Trade-Off &
 * C6 Workplace Authority / Salary Negotiation BARS (1.0–5.0) & NHS (0–3) Grader.
 * Enforces accent-neutral competence evaluation, deterministic Scope-Clarifier,
 * BLUF & Anti-Folding ceiling clamps, and automatic offline fallback.
 * Never import this module from any Client Component.
 */

const groqWorkplaceDebriefSchema = z.object({
  ownership_agency: z.number().min(1).max(5),
  structure_concision: z.number().min(1).max(5),
  tradeoff_rigor: z.number().min(1).max(5),
  impact_quantification: z.number().min(1).max(5),
  executive_pragmatics: z.number().min(1).max(5),
  ownershipNote: z.string().trim().min(10).max(380),
  structureNote: z.string().trim().min(10).max(380),
  tradeoffNote: z.string().trim().min(10).max(380),
  impactNote: z.string().trim().min(10).max(380),
  pragmaticsNote: z.string().trim().min(10).max(380),
  strengths: z.array(z.string().trim().min(6).max(240)).min(1).max(3),
  upgradeActions: z.array(z.string().trim().min(8).max(260)).min(1).max(3),
});

const FORBIDDEN_SCALE_RE = new RegExp(
  [
    '\\bIE' + 'LTS\\b',
    '\\bBand\\s*\\d(?:\\.\\d)?\\b',
    '\\bO' + 'ET\\b',
    '\\bCE' + 'FR\\b',
    '\\bN' + 'CP\\b',
    '\\bIG' + 'CSE\\b',
    '\\bMat' + 'ric\\b',
    '\\bGrade\\s*(?:9|10)\\b',
    '\\b(?:A1|A2|B1|B2|C1|C2)\\b',
    '\\bplay' + 'ers?\\b',
  ].join('|'),
  'gi'
);

export function sanitizeCareerWorkplaceProse(text: string): string {
  return text
    .replace(FORBIDDEN_SCALE_RE, 'BARS rubric')
    .replace(/\bPrompt\b/g, 'Scenario')
    .replace(/\s+/g, ' ')
    .trim();
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function resolveVerdict(
  passed: boolean,
  overallBars: number
): CareerHireVerdict {
  if (passed && overallBars >= 4.4) return 'strong_hire_bar_raiser';
  if (passed) return 'hire';
  if (overallBars >= 3.1) return 'borderline_lean_no';
  return 'no_hire';
}

export async function gradeCareerTechnicalTradeoffSubmission(
  input: EvaluateCareerTechnicalTradeoffInput
): Promise<CareerTechnicalTradeoffEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeCareerTechnicalTradeoffSubmission must only run on the server.'
    );
  }

  const deterministic = evaluateCareerTechnicalTradeoff(input);

  if (
    deterministic.signals.wordCount < 25 ||
    deterministic.scopeClarifierScore.jumpedWithoutClarifying ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return deterministic;
  }

  const systemInstruction = [
    'You are a Staff Engineer, Engagement Manager, and NHS Clinical Systems Assessor evaluating a technical/case thinking-aloud trade-off defense strictly on a 1.0–5.0 BARS scale across 5 dimensions: ownership_agency, structure_concision, tradeoff_rigor, impact_quantification, executive_pragmatics.',
    'ACCENT-NEUTRAL MANDATE: Never penalize South Asian, Pakistani, or non-native phrasing when clear and intelligible. Score ONLY scope discipline, explicit Option A vs Option B downsides, 10x failure/flip reasoning, numeric grounding, and signposted clarity.',
    'Use ONLY BARS (1.0–5.0) and NHS (0–3) workplace rubric terminology. Never cite any English exam or school scale.',
    'Return ONLY valid JSON matching: {"ownership_agency": number, "structure_concision": number, "tradeoff_rigor": number, "impact_quantification": number, "executive_pragmatics": number, "ownershipNote": string, "structureNote": string, "tradeoffNote": string, "impactNote": string, "pragmaticsNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    track: input.packet.track,
    employerBar: input.employerBar,
    scenario: input.packet.roleScenarioTitle,
    options: input.packet.candidateOptionLabels,
    scaleChallenge: input.packet.scaleOrFailureChallenge,
    deterministicSignals: {
      scopeClarifierScore: deterministic.scopeClarifierScore,
      namedExplicitTradeoff: deterministic.namedExplicitTradeoff,
      addressedFailureOrFlipTrigger: deterministic.addressedFailureOrFlipTrigger,
      ungroundedBuzzwords: deterministic.ungroundedBuzzwords,
    },
    candidateTranscript: input.transcript.slice(0, 2200),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/career-tradeoff-grade',
      (model, signal) =>
        client.chat.completions.create(
          {
            model,
            temperature: 0.15,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPayload },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return deterministic;
    const parsed = groqWorkplaceDebriefSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return deterministic;

    const llm = parsed.data;
    const profile = CAREER_EMPLOYER_BAR_PROFILES[input.employerBar];

    const clampedScores: CareerBarsDimensionScores = {
      ownership_agency: round2(
        clamp(
          deterministic.signals.hasCollectiveWeMasking
            ? Math.min(llm.ownership_agency, 2.8)
            : llm.ownership_agency,
          1,
          5
        )
      ),
      structure_concision: round2(clamp(llm.structure_concision, 1, 5)),
      tradeoff_rigor: round2(
        clamp(
          !deterministic.namedExplicitTradeoff
            ? Math.min(llm.tradeoff_rigor, 2.9)
            : !deterministic.addressedFailureOrFlipTrigger
              ? Math.min(llm.tradeoff_rigor, 3.4)
              : llm.tradeoff_rigor,
          1,
          5
        )
      ),
      impact_quantification: round2(clamp(llm.impact_quantification, 1, 5)),
      executive_pragmatics: round2(clamp(llm.executive_pragmatics, 1, 5)),
    };

    let weightedSum = 0;
    let weightTotal = 0;
    for (const dim of CAREER_BARS_DIMENSION_KEYS) {
      weightedSum += clampedScores[dim] * profile.dimensionWeights[dim];
      weightTotal += profile.dimensionWeights[dim];
    }

    let overallCeiling = 5.0;
    if (!deterministic.namedExplicitTradeoff) overallCeiling = 3.45;
    if (deterministic.signals.hasCollectiveWeMasking) {
      overallCeiling = Math.min(overallCeiling, 3.3);
    }

    const overallBars = round2(
      clamp(
        Math.min(weightTotal > 0 ? weightedSum / weightTotal : 1, overallCeiling),
        1,
        5
      )
    );
    const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
      ? mapBarsToNhsZeroToThree(overallBars)
      : null;

    const passBars = input.passBarsScore ?? profile.targetOverallBars;
    const floorBreached = CAREER_BARS_DIMENSION_KEYS.some((dim) => {
      const fl = profile.mandatoryFloors[dim];
      return typeof fl === 'number' && clampedScores[dim] < fl;
    });
    const meetsTarget =
      profile.usesNhsZeroToThreeScale &&
      nhsEquivalentOutOf3 !== null &&
      typeof profile.nhsMinPassScore === 'number'
        ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
        : overallBars >= passBars;

    const passed =
      meetsTarget && !floorBreached && deterministic.namedExplicitTradeoff;

    return {
      ...deterministic,
      dimensionScores: clampedScores,
      dimensionNotes: {
        ownership_agency: sanitizeCareerWorkplaceProse(llm.ownershipNote),
        structure_concision: sanitizeCareerWorkplaceProse(llm.structureNote),
        tradeoff_rigor: sanitizeCareerWorkplaceProse(llm.tradeoffNote),
        impact_quantification: sanitizeCareerWorkplaceProse(llm.impactNote),
        executive_pragmatics: sanitizeCareerWorkplaceProse(llm.pragmaticsNote),
      },
      overallBars,
      nhsEquivalentOutOf3,
      hireVerdict: resolveVerdict(passed, overallBars),
      passed,
      strengths: llm.strengths.slice(0, 3).map(sanitizeCareerWorkplaceProse),
      upgradeActions: llm.upgradeActions
        .slice(0, 3)
        .map(sanitizeCareerWorkplaceProse),
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/career-tradeoff-grade', error);
    return deterministic;
  }
}

export async function gradeCareerWorkplaceAuthoritySubmission(
  input: EvaluateCareerWorkplaceAuthorityInput
): Promise<CareerWorkplaceAuthorityEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeCareerWorkplaceAuthoritySubmission must only run on the server.'
    );
  }

  const deterministic = evaluateCareerWorkplaceAuthority(input);

  if (
    deterministic.signals.wordCount < 22 ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return deterministic;
  }

  const systemInstruction = [
    'You are an Executive Engineering VP, Consulting Partner, and Global Compensation Coach evaluating a First-90-Days workplace communication or offer negotiation exchange strictly on a 1.0–5.0 BARS scale across 5 dimensions: ownership_agency, structure_concision, tradeoff_rigor, impact_quantification, executive_pragmatics.',
    'ACCENT-NEUTRAL MANDATE: Never penalize South Asian, Pakistani, or non-native phrasing when clear and intelligible. Score ONLY Answer-First BLUF clarity, Edmondson early risk ownership, data-backed scope/offer counter-anchoring, and calm peer parity under pushback.',
    'Use ONLY BARS (1.0–5.0) and NHS (0–3) workplace terminology. Never cite any English exam or school scale.',
    'Return ONLY valid JSON matching: {"ownership_agency": number, "structure_concision": number, "tradeoff_rigor": number, "impact_quantification": number, "executive_pragmatics": number, "ownershipNote": string, "structureNote": string, "tradeoffNote": string, "impactNote": string, "pragmaticsNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    track: input.packet.track,
    genre: input.packet.genre,
    employerBar: input.employerBar,
    stakeholderTrigger: input.packet.incomingStakeholderTrigger,
    stakeholderPushback: input.packet.stakeholderPushbackFollowUp,
    deterministicSignals: {
      landedBlufOrAnchorOpening: deterministic.landedBlufOrAnchorOpening,
      statedOptionsOrCounterProposal:
        deterministic.statedOptionsOrCounterProposal,
      heldBoundaryUnderPushback: deterministic.heldBoundaryUnderPushback,
      overranStandupTimebox: deterministic.overranStandupTimebox,
      foldingOrApologyMatches: deterministic.foldingOrApologyMatches,
    },
    turn1Transcript: input.turn1Transcript.slice(0, 1400),
    turn2Transcript: (input.turn2Transcript ?? '').slice(0, 1400),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/career-workplace-grade',
      (model, signal) =>
        client.chat.completions.create(
          {
            model,
            temperature: 0.15,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPayload },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return deterministic;
    const parsed = groqWorkplaceDebriefSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return deterministic;

    const llm = parsed.data;
    const profile = CAREER_EMPLOYER_BAR_PROFILES[input.employerBar];

    const clampedScores: CareerBarsDimensionScores = {
      ownership_agency: round2(
        clamp(
          deterministic.signals.passiveEvasionMatches.length > 0 ||
            deterministic.signals.hasCollectiveWeMasking
            ? Math.min(llm.ownership_agency, 2.8)
            : llm.ownership_agency,
          1,
          5
        )
      ),
      structure_concision: round2(
        clamp(
          !deterministic.landedBlufOrAnchorOpening
            ? Math.min(llm.structure_concision, 2.9)
            : deterministic.overranStandupTimebox
              ? Math.min(llm.structure_concision, 3.1)
              : llm.structure_concision,
          1,
          5
        )
      ),
      tradeoff_rigor: round2(clamp(llm.tradeoff_rigor, 1, 5)),
      impact_quantification: round2(clamp(llm.impact_quantification, 1, 5)),
      executive_pragmatics: round2(
        clamp(
          !deterministic.heldBoundaryUnderPushback ||
            deterministic.foldingOrApologyMatches.length > 0
            ? Math.min(llm.executive_pragmatics, 2.7)
            : llm.executive_pragmatics,
          1,
          5
        )
      ),
    };

    let weightedSum = 0;
    let weightTotal = 0;
    for (const dim of CAREER_BARS_DIMENSION_KEYS) {
      weightedSum += clampedScores[dim] * profile.dimensionWeights[dim];
      weightTotal += profile.dimensionWeights[dim];
    }

    let overallCeiling = 5.0;
    if (!deterministic.landedBlufOrAnchorOpening) {
      overallCeiling = Math.min(overallCeiling, 3.35);
    }
    if (deterministic.overranStandupTimebox) {
      overallCeiling = Math.min(overallCeiling, 3.4);
    }
    if (
      !deterministic.heldBoundaryUnderPushback ||
      deterministic.foldingOrApologyMatches.length > 0
    ) {
      overallCeiling = Math.min(overallCeiling, 3.2);
    }

    const overallBars = round2(
      clamp(
        Math.min(weightTotal > 0 ? weightedSum / weightTotal : 1, overallCeiling),
        1,
        5
      )
    );
    const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
      ? mapBarsToNhsZeroToThree(overallBars)
      : null;

    const passBars = input.passBarsScore ?? profile.targetOverallBars;
    const floorBreached = CAREER_BARS_DIMENSION_KEYS.some((dim) => {
      const fl = profile.mandatoryFloors[dim];
      return typeof fl === 'number' && clampedScores[dim] < fl;
    });
    const meetsTarget =
      profile.usesNhsZeroToThreeScale &&
      nhsEquivalentOutOf3 !== null &&
      typeof profile.nhsMinPassScore === 'number'
        ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
        : overallBars >= passBars;

    const passed =
      meetsTarget &&
      !floorBreached &&
      deterministic.landedBlufOrAnchorOpening &&
      deterministic.heldBoundaryUnderPushback &&
      !deterministic.overranStandupTimebox;

    return {
      ...deterministic,
      dimensionScores: clampedScores,
      dimensionNotes: {
        ownership_agency: sanitizeCareerWorkplaceProse(llm.ownershipNote),
        structure_concision: sanitizeCareerWorkplaceProse(llm.structureNote),
        tradeoff_rigor: sanitizeCareerWorkplaceProse(llm.tradeoffNote),
        impact_quantification: sanitizeCareerWorkplaceProse(llm.impactNote),
        executive_pragmatics: sanitizeCareerWorkplaceProse(llm.pragmaticsNote),
      },
      overallBars,
      nhsEquivalentOutOf3,
      hireVerdict: resolveVerdict(passed, overallBars),
      passed,
      strengths: llm.strengths.slice(0, 3).map(sanitizeCareerWorkplaceProse),
      upgradeActions: llm.upgradeActions
        .slice(0, 3)
        .map(sanitizeCareerWorkplaceProse),
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/career-workplace-grade', error);
    return deterministic;
  }
}
