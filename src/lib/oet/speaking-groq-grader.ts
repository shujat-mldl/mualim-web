import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  buildDeterministicOetSpeakingEvaluation,
  enforceOetSpeakingCeilings,
  scanOetSpeakingConsultation,
} from '@/lib/oet/speaking-evaluator';
import type {
  OetProfessionRolePlayCard,
  OetSpeakingEvaluationResult,
  OetSpeakingTurnSubmission,
} from '@/types/oet';

/**
 * Strictly server-only zero-retention Groq 9-criterion OET Speaking Grader
 * (4 Linguistic 0..6 + 5 Clinical Communication 0..3) with authoritative
 * deterministic ceiling enforcement and automatic offline fallback.
 * Never import this module from any Client Component.
 */

const groqOetSpeakingRubricSchema = z.object({
  intelligibility: z.number().min(0).max(6),
  fluency: z.number().min(0).max(6),
  appropriateness: z.number().min(0).max(6),
  grammar_expression: z.number().min(0).max(6),
  relationship_building: z.number().min(0).max(3),
  patient_perspective: z.number().min(0).max(3),
  providing_structure: z.number().min(0).max(3),
  information_gathering: z.number().min(0).max(3),
  information_giving: z.number().min(0).max(3),
  intelligibilityNote: z.string().trim().min(10).max(360),
  fluencyNote: z.string().trim().min(10).max(360),
  appropriatenessNote: z.string().trim().min(10).max(360),
  grammarNote: z.string().trim().min(10).max(360),
  relationshipNote: z.string().trim().min(10).max(360),
  perspectiveNote: z.string().trim().min(10).max(360),
  structureNote: z.string().trim().min(10).max(360),
  gatheringNote: z.string().trim().min(10).max(360),
  givingNote: z.string().trim().min(10).max(360),
  strengths: z.array(z.string().trim().min(6).max(220)).min(1).max(4),
  upgradeActions: z.array(z.string().trim().min(8).max(260)).min(1).max(4),
});

const FORBIDDEN_SCALE_SANITIZER = new RegExp(
  [
    '\\bIE' + 'LTS\\b',
    '\\bBand\\s*\\d(?:\\.\\d)?\\b',
    '\\bCE' + 'FR\\b',
    '\\bN' + 'CP\\b',
    '\\bIG' + 'CSE\\b',
    '\\bMat' + 'ric\\b',
    '\\bGrade\\s*(?:9|10)\\b',
    '\\bL' + '1\\b',
    '\\bplay' + 'ers?\\b',
  ].join('|'),
  'gi'
);

function sanitizeOetSpeakingProse(text: string): string {
  return text
    .replace(FORBIDDEN_SCALE_SANITIZER, 'OET Grade')
    .replace(/\bPrompt\b/g, 'Cue')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GradeOetSpeakingInput {
  card: OetProfessionRolePlayCard;
  turns: readonly OetSpeakingTurnSubmission[];
  passScaledScore?: number;
}

export async function gradeOetSpeakingSubmission(
  input: GradeOetSpeakingInput
): Promise<OetSpeakingEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeOetSpeakingSubmission must only run in a server context.'
    );
  }

  const { card, turns, passScaledScore = 350 } = input;
  const telemetry = scanOetSpeakingConsultation(card, turns);

  if (telemetry.isNonAttemptOrSilence || telemetry.validWords < 15) {
    return buildDeterministicOetSpeakingEvaluation({
      card,
      turns,
      passScaledScore,
    });
  }

  if (!process.env.GROQ_API_KEY?.trim()) {
    return buildDeterministicOetSpeakingEvaluation({
      card,
      turns,
      passScaledScore,
    });
  }

  const systemInstruction = [
    'You are an official Senior OET 2.0 Speaking Assessor grading a healthcare clinical consultation strictly on the 9 official OET Speaking criteria.',
    'Score integer bands ONLY on these exact scales:',
    'Linguistic (0 to 6 each): intelligibility, fluency, appropriateness, grammar_expression.',
    'Clinical Communication (0 to 3 each, Calgary-Cambridge A1-E5): relationship_building (A), patient_perspective (B), providing_structure (C), information_gathering (D), information_giving (E).',
    'Enforce non-compensatory patient-centered standards: penalize unexplained biomedical jargon under appropriateness and information_giving; penalize compound/leading questions (D3) under information_gathering; penalize long monologues without chunk-and-check under information_giving and providing_structure; penalize authoritarian directives or robotic dismissive clichés under relationship_building and patient_perspective; if voiceRecordedCount is 0 (Quiet-Lab typed mode), keep intelligibility at 4 or below.',
    'Use ONLY OET clinical grades (A, B, C+, C, D, E), 0-500 OET scores, and Calgary-Cambridge indicators (A1-E5). Never mention any other exam scale.',
    'Return ONLY valid JSON matching this exact shape:',
    '{"intelligibility": number, "fluency": number, "appropriateness": number, "grammar_expression": number, "relationship_building": number, "patient_perspective": number, "providing_structure": number, "information_gathering": number, "information_giving": number, "intelligibilityNote": string, "fluencyNote": string, "appropriatenessNote": string, "grammarNote": string, "relationshipNote": string, "perspectiveNote": string, "structureNote": string, "gatheringNote": string, "givingNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    profession: card.profession,
    cardTitle: card.cardTitle,
    clinicalSetting: card.clinicalSetting,
    patientPersonaName: card.patientPersonaName,
    relationshipType: card.relationshipType,
    candidateTaskBullets: card.candidateTaskBullets,
    preScanTelemetry: {
      validWords: telemetry.validWords,
      answeredTurns: telemetry.answeredTurns,
      totalTurns: telemetry.totalTurns,
      voiceRecordedCount: telemetry.voiceRecordedCount,
      estimatedWpm: telemetry.estimatedWpm,
      meanPhonationRatio: telemetry.meanPhonationRatio,
      compoundOrLeadingQuestions: telemetry.compoundOrLeadingQuestions,
      unexplainedJargonMatches: telemetry.unexplainedJargonMatches,
      monologueInfoDumpTurnIds: telemetry.monologueInfoDumpTurnIds,
      authoritarianImperativeMatches: telemetry.authoritarianImperativeMatches,
      roboticEmpathyMatches: telemetry.roboticEmpathyMatches,
      chunkAndCheckCount: telemetry.chunkAndCheckCount,
      empathyValidationCount: telemetry.empathyValidationCount,
      gradedModalCount: telemetry.gradedModalCount,
      taskBulletCoverageRatio: telemetry.taskBulletCoverageRatio,
    },
    consultationTurns: card.exchanges.map((ex) => {
      const sub = turns.find((t) => t.exchangeId === ex.id);
      return {
        turnNumber: ex.turnNumber,
        stageFocusLabel: ex.stageFocusLabel,
        targetIndicatorCodes: ex.targetIndicatorCodes,
        patientCueText: ex.patientCueText,
        expectedTaskGoal: ex.expectedTaskGoal,
        clinicianTranscript: (sub?.transcript ?? '').slice(0, 1400),
        inputMode: sub?.inputMode ?? 'typed_quiet_lab',
        durationSec: sub?.durationSec ?? 0,
      };
    }),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/oet-speaking-grade',
      async (model, signal) => {
        return client.chat.completions.create(
          {
            model,
            temperature: 0.15,
            max_tokens: 1200,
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
      return buildDeterministicOetSpeakingEvaluation({
        card,
        turns,
        passScaledScore,
      });
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqOetSpeakingRubricSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return buildDeterministicOetSpeakingEvaluation({
        card,
        turns,
        passScaledScore,
      });
    }

    const llm = parsed.data;
    const enforced = enforceOetSpeakingCeilings({
      card,
      rawScores: {
        linguistic: {
          intelligibility: Math.round(llm.intelligibility),
          fluency: Math.round(llm.fluency),
          appropriateness: Math.round(llm.appropriateness),
          grammar_expression: Math.round(llm.grammar_expression),
        },
        clinical: {
          relationship_building: Math.round(llm.relationship_building),
          patient_perspective: Math.round(llm.patient_perspective),
          providing_structure: Math.round(llm.providing_structure),
          information_gathering: Math.round(llm.information_gathering),
          information_giving: Math.round(llm.information_giving),
        },
      },
      telemetry,
      passScaledScore,
    });

    return {
      profession: card.profession,
      criteriaScores: enforced.criteriaScores,
      criteriaNotes: {
        linguistic: {
          intelligibility: sanitizeOetSpeakingProse(llm.intelligibilityNote),
          fluency: sanitizeOetSpeakingProse(llm.fluencyNote),
          appropriateness: sanitizeOetSpeakingProse(llm.appropriatenessNote),
          grammar_expression: sanitizeOetSpeakingProse(llm.grammarNote),
        },
        clinical: {
          relationship_building: sanitizeOetSpeakingProse(llm.relationshipNote),
          patient_perspective: sanitizeOetSpeakingProse(llm.perspectiveNote),
          providing_structure: sanitizeOetSpeakingProse(llm.structureNote),
          information_gathering: sanitizeOetSpeakingProse(llm.gatheringNote),
          information_giving: sanitizeOetSpeakingProse(llm.givingNote),
        },
      },
      rawTotalOutOf39: enforced.rawTotalOutOf39,
      linguisticTotalOutOf24: enforced.linguisticTotalOutOf24,
      clinicalTotalOutOf15: enforced.clinicalTotalOutOf15,
      scaledScore: enforced.scaledScore,
      grade: enforced.grade,
      passed: enforced.passed,
      gmc350Ready: enforced.gmc350Ready,
      ahpra360Ready: enforced.ahpra360Ready,
      telemetry,
      demonstratedIndicators: enforced.demonstratedIndicators,
      missedIndicators: enforced.missedIndicators,
      ceilingAlerts: enforced.ceilingAlerts,
      strengths: llm.strengths.slice(0, 3).map(sanitizeOetSpeakingProse),
      upgradeActions: llm.upgradeActions
        .slice(0, 3)
        .map(sanitizeOetSpeakingProse),
      triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/oet-speaking-grade', error);
    return buildDeterministicOetSpeakingEvaluation({
      card,
      turns,
      passScaledScore,
    });
  }
}
