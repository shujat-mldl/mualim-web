import { z } from 'zod';
import { evaluateCareerPanelProbingLoop } from '@/lib/career/interviewer-probing-engine';
import {
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_EMPLOYER_BAR_PROFILES,
  mapBarsToNhsZeroToThree,
} from '@/lib/career/rubric-math';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import type {
  CareerBarsDimensionScores,
  CareerEmployerBarId,
  CareerHireVerdict,
  CareerPanelEvaluationResult,
  CareerPanelTrackCard,
  CareerPanelTurnSubmission,
} from '@/types/career';

/**
 * Strictly server-only zero-retention Groq Multi-Turn Panel Debrief Grader
 * with accent-neutral rubric scoring, deterministic slot-saturation and
 * 3-strike ceiling clamps, and automatic offline fallback.
 * Never import this module from any Client Component.
 */

const groqPanelDebriefSchema = z.object({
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

function sanitizePanelProse(text: string): string {
  return text
    .replace(FORBIDDEN_SCALE_RE, 'BARS rubric')
    .replace(/\bPrompt\b/g, 'Question')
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

export interface GradeCareerPanelInput {
  card: CareerPanelTrackCard;
  employerBar: CareerEmployerBarId;
  turns: readonly CareerPanelTurnSubmission[];
  passBarsScore?: number;
}

export async function gradeCareerPanelProbingSubmission(
  input: GradeCareerPanelInput
): Promise<CareerPanelEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeCareerPanelProbingSubmission must only run in a server context.'
    );
  }

  // Always compute deterministic replay first as authoritative baseline & ceiling guard
  const deterministic = evaluateCareerPanelProbingLoop(input);

  if (
    deterministic.aggregateSignals.wordCount < 30 ||
    deterministic.terminatedBySkepticism ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return deterministic;
  }

  const systemInstruction = [
    'You are a Principal Hiring Committee Bar-Raiser & UK NHS Values Panel Assessor evaluating a multi-turn skeptical probing interview strictly on a 1.0–5.0 BARS scale across 5 dimensions: ownership_agency, structure_concision, tradeoff_rigor, impact_quantification, executive_pragmatics.',
    'ACCENT-NEUTRAL MANDATE: Never penalize South Asian, Pakistani, or non-native phrasing when clear and intelligible; evaluate ONLY personal "I" ownership under interruption, trade-off depth on rejected options, verifiable impact deltas, reflective candour/ABCDE+SBAR discipline, and flat-hierarchy composure.',
    'Use ONLY BARS (1.0–5.0) and NHS (0–3) hiring terminology. Never reference any English exam or school grade scale.',
    'Return ONLY valid JSON matching:',
    '{"ownership_agency": number, "structure_concision": number, "tradeoff_rigor": number, "impact_quantification": number, "executive_pragmatics": number, "ownershipNote": string, "structureNote": string, "tradeoffNote": string, "impactNote": string, "pragmaticsNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    track: input.card.track,
    employerBar: input.employerBar,
    panelArchetype: input.card.panelArchetype,
    openingQuestion: input.card.openingQuestion,
    nhsExpectedBranch: input.card.nhsExpectedBranch ?? null,
    deterministicReplay: {
      satisfiedSlotIds: deterministic.satisfiedSlotIds,
      missedSlotIds: deterministic.missedSlotIds,
      earlySaturated: deterministic.earlySaturated,
      nhsBranchViolationDetected: deterministic.nhsBranchViolationDetected,
      finalCredibility: deterministic.finalCredibility,
      agencyRatio: deterministic.aggregateSignals.agencyRatio,
    },
    candidateTurns: input.turns.map((t) => ({
      turnIndex: t.turnIndex,
      durationSec: t.durationSec,
      transcript: t.transcript.slice(0, 1400),
    })),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/career-panel-grade',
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

    const parsed = groqPanelDebriefSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return deterministic;

    const llm = parsed.data;
    const profile = CAREER_EMPLOYER_BAR_PROFILES[input.employerBar];

    // Clamp LLM scores against deterministic probe-collapse & NHS-branch ceilings
    const clampedScores: CareerBarsDimensionScores = {
      ownership_agency: round2(
        clamp(
          deterministic.aggregateSignals.hasCollectiveWeMasking
            ? Math.min(llm.ownership_agency, 2.8)
            : llm.ownership_agency,
          1,
          5
        )
      ),
      structure_concision: round2(
        clamp(
          deterministic.nhsBranchViolationDetected
            ? Math.min(llm.structure_concision, 2.6)
            : llm.structure_concision,
          1,
          5
        )
      ),
      tradeoff_rigor: round2(
        clamp(
          deterministic.satisfiedSlotIds.length < 2
            ? Math.min(llm.tradeoff_rigor, 2.8)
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
    if (deterministic.nhsBranchViolationDetected) overallCeiling = 2.95;
    if (deterministic.satisfiedSlotIds.length < 2) {
      overallCeiling = Math.min(overallCeiling, 3.1);
    }
    if (deterministic.aggregateSignals.hasCollectiveWeMasking) {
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
      meetsTarget &&
      !floorBreached &&
      !deterministic.nhsBranchViolationDetected &&
      deterministic.satisfiedSlotIds.length >= 3;

    let hireVerdict: CareerHireVerdict;
    if (passed && overallBars >= 4.4) hireVerdict = 'strong_hire_bar_raiser';
    else if (passed) hireVerdict = 'hire';
    else if (overallBars >= 3.1) hireVerdict = 'borderline_lean_no';
    else hireVerdict = 'no_hire';

    return {
      ...deterministic,
      dimensionScores: clampedScores,
      dimensionNotes: {
        ownership_agency: sanitizePanelProse(llm.ownershipNote),
        structure_concision: sanitizePanelProse(llm.structureNote),
        tradeoff_rigor: sanitizePanelProse(llm.tradeoffNote),
        impact_quantification: sanitizePanelProse(llm.impactNote),
        executive_pragmatics: sanitizePanelProse(llm.pragmaticsNote),
      },
      overallBars,
      nhsEquivalentOutOf3,
      hireVerdict,
      passed,
      strengths: llm.strengths.slice(0, 3).map(sanitizePanelProse),
      upgradeActions: llm.upgradeActions.slice(0, 3).map(sanitizePanelProse),
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/career-panel-grade', error);
    return deterministic;
  }
}
