import { z } from 'zod';
import {
  analyzeColdCameraTelemetry,
  enforceCareerBehavioralCeilings,
  evaluateCareerBehavioralSubmission,
} from '@/lib/career/behavioral-evaluator';
import { analyzeCareerTranscriptSignals } from '@/lib/career/rubric-math';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import type {
  CareerBehavioralEvaluationResult,
  CareerEmployerBarId,
  CareerTrackId,
} from '@/types/career';

/**
 * Strictly server-only zero-retention Groq BARS (1.0–5.0) & UK NHS (0–3)
 * Career Interview Grader with accent-neutral rubric enforcement,
 * non-compensatory Bar-Raiser ceilings, and automatic deterministic fallback.
 * Never import this module from any Client Component.
 */

const groqCareerBarsRubricSchema = z.object({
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

const FORBIDDEN_SCALE_SANITIZER = new RegExp(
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

function sanitizeCareerAssessorProse(text: string): string {
  return text
    .replace(FORBIDDEN_SCALE_SANITIZER, 'BARS rubric')
    .replace(/\bPrompt\b/g, 'Question')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GradeCareerBehavioralInput {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  roleContextLabel: string;
  interviewQuestion: string;
  frameworkTag: 'STAR' | 'SCORE' | 'STARR' | 'ASYNC_AVI';
  transcript: string;
  durationSec?: number;
  requiredSignals: readonly string[];
  mustAvoidTraps: readonly string[];
  recommendedMinWords?: number;
  recommendedMaxWords?: number;
  passBarsScore?: number;
  coldCameraContext?: {
    hardCutoffSec: number;
    scratchpadBullets: readonly string[];
  };
}

export async function gradeCareerBehavioralSubmission(
  input: GradeCareerBehavioralInput
): Promise<CareerBehavioralEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeCareerBehavioralSubmission must only run in a server context.'
    );
  }

  const trimmed = input.transcript.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;

  if (wordCount < 25 || !process.env.GROQ_API_KEY?.trim()) {
    return evaluateCareerBehavioralSubmission(input);
  }

  const signals = analyzeCareerTranscriptSignals(trimmed, input.durationSec);
  const coldCameraTelemetry = input.coldCameraContext
    ? analyzeColdCameraTelemetry({
        transcript: trimmed,
        durationSec: input.durationSec ?? 85,
        hardCutoffSec: input.coldCameraContext.hardCutoffSec,
        scratchpadBullets: input.coldCameraContext.scratchpadBullets,
      })
    : undefined;

  const systemInstruction = [
    'You are a Principal I-O Hiring Committee Bar-Raiser & UK NHS Values Panel Assessor grading a candidate response strictly on a 1.0 to 5.0 BARS scale across 5 dimensions: ownership_agency, structure_concision, tradeoff_rigor, impact_quantification, executive_pragmatics.',
    'ACCENT-NEUTRAL MANDATE: Never penalize South Asian, Pakistani, or non-native lexical variety when ideas are clear and intelligible; evaluate ONLY personal "I" ownership, 20/60/20 STAR/SCORE/STARR structure, trade-off depth, honest baseline-to-outcome quantification (including honest [VERIFY METRIC] placeholders), and flat-hierarchy executive tone.',
    'Enforce strict hiring standards: penalize collective "we" masking under ownership_agency, chronological backstory bloat or buried 15s leads under structure_concision, missing rejected alternatives under tradeoff_rigor, vague unquantified results under impact_quantification, and deferential honorifics ("Respected Sir") or passive evasion ("mistakes were made") under executive_pragmatics.',
    'Use ONLY BARS (1.0–5.0) and NHS (0–3) hiring terminology. Never reference any English exam or school curriculum scale.',
    'Return ONLY valid JSON matching:',
    '{"ownership_agency": number, "structure_concision": number, "tradeoff_rigor": number, "impact_quantification": number, "executive_pragmatics": number, "ownershipNote": string, "structureNote": string, "tradeoffNote": string, "impactNote": string, "pragmaticsNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    track: input.track,
    employerBar: input.employerBar,
    roleContextLabel: input.roleContextLabel,
    interviewQuestion: input.interviewQuestion,
    frameworkTag: input.frameworkTag,
    requiredSignals: input.requiredSignals,
    mustAvoidTraps: input.mustAvoidTraps,
    preScanTelemetry: {
      wordCount: signals.wordCount,
      firstPersonSingularCount: signals.firstPersonSingularCount,
      collectiveWeCount: signals.collectiveWeCount,
      agencyRatio: signals.agencyRatio,
      hasCollectiveWeMasking: signals.hasCollectiveWeMasking,
      quantifiedMetricMatches: signals.quantifiedMetricMatches,
      honorificOrApologyMatches: signals.honorificOrApologyMatches,
      passiveEvasionMatches: signals.passiveEvasionMatches,
      hypotheticalDriftMatches: signals.hypotheticalDriftMatches,
      estimatedWpm: signals.estimatedWpm,
      coldCameraTelemetry: coldCameraTelemetry ?? null,
    },
    candidateResponse: trimmed.slice(0, 6500),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/career-behavioral-grade',
      async (model, signal) => {
        return client.chat.completions.create(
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
        );
      },
      GROQ_TIMEOUTS_MS.llm
    );

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      return evaluateCareerBehavioralSubmission(input);
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqCareerBarsRubricSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return evaluateCareerBehavioralSubmission(input);
    }

    const llm = parsed.data;
    const enforced = enforceCareerBehavioralCeilings({
      track: input.track,
      employerBar: input.employerBar,
      rawScores: {
        ownership_agency: llm.ownership_agency,
        structure_concision: llm.structure_concision,
        tradeoff_rigor: llm.tradeoff_rigor,
        impact_quantification: llm.impact_quantification,
        executive_pragmatics: llm.executive_pragmatics,
      },
      transcript: trimmed,
      durationSec: input.durationSec,
      passBarsScore: input.passBarsScore,
      coldCameraTelemetry,
    });

    return {
      track: input.track,
      employerBar: input.employerBar,
      dimensionScores: enforced.dimensionScores,
      dimensionNotes: {
        ownership_agency: sanitizeCareerAssessorProse(llm.ownershipNote),
        structure_concision: sanitizeCareerAssessorProse(llm.structureNote),
        tradeoff_rigor: sanitizeCareerAssessorProse(llm.tradeoffNote),
        impact_quantification: sanitizeCareerAssessorProse(llm.impactNote),
        executive_pragmatics: sanitizeCareerAssessorProse(llm.pragmaticsNote),
      },
      overallBars: enforced.overallBars,
      nhsEquivalentOutOf3: enforced.nhsEquivalentOutOf3,
      hireVerdict: enforced.hireVerdict,
      passed: enforced.passed,
      signals,
      ...(coldCameraTelemetry ? { coldCameraTelemetry } : {}),
      ceilingAlerts: enforced.ceilingAlerts,
      strengths: llm.strengths.slice(0, 3).map(sanitizeCareerAssessorProse),
      upgradeActions: llm.upgradeActions
        .slice(0, 3)
        .map(sanitizeCareerAssessorProse),
      triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/career-behavioral-grade', error);
    return evaluateCareerBehavioralSubmission(input);
  }
}
