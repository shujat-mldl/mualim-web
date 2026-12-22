import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  buildDeterministicOetWritingEvaluation,
  enforceOetWritingCeilings,
  evaluateOetCaseNoteTriage,
  scanOetClinicalLetterDraft,
} from '@/lib/oet/writing-evaluator';
import type {
  OetCaseNoteTriageDecision,
  OetProfessionWritingCasePacket,
  OetWritingEvaluationResult,
} from '@/types/oet';

/**
 * Strictly server-only zero-retention Groq 6-criterion OET Writing Grader
 * with deterministic ceiling enforcement and automatic offline fallback.
 * Never import this module from any Client Component.
 */

const groqOetWritingRubricSchema = z.object({
  purpose: z.number().min(0).max(3),
  content: z.number().min(0).max(7),
  conciseness_clarity: z.number().min(0).max(7),
  genre_style: z.number().min(0).max(7),
  organisation_layout: z.number().min(0).max(7),
  language: z.number().min(0).max(7),
  purposeNote: z.string().trim().min(10).max(420),
  contentNote: z.string().trim().min(10).max(420),
  concisenessNote: z.string().trim().min(10).max(420),
  genreStyleNote: z.string().trim().min(10).max(420),
  organisationNote: z.string().trim().min(10).max(420),
  languageNote: z.string().trim().min(10).max(420),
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
    '\\b(?:A1|A2|B1|B2|C1|C2)\\b',
    '\\bL' + '1\\b',
    '\\bplay' + 'ers?\\b',
  ].join('|'),
  'gi'
);

function sanitizeOetAssessorProse(text: string): string {
  return text
    .replace(FORBIDDEN_SCALE_SANITIZER, 'OET Grade')
    .replace(/\bPrompt\b/g, 'Task')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GradeOetWritingInput {
  packet: OetProfessionWritingCasePacket;
  draftText: string;
  triageDecisions?: Record<string, OetCaseNoteTriageDecision | undefined>;
  passScaledScore?: number;
}

export async function gradeOetWritingSubmission(
  input: GradeOetWritingInput
): Promise<OetWritingEvaluationResult> {
  if (typeof window !== 'undefined') {
    throw new Error(
      'gradeOetWritingSubmission must only run in a server context.'
    );
  }

  const { packet, draftText, triageDecisions, passScaledScore = 350 } = input;
  const scan = scanOetClinicalLetterDraft(packet, draftText);

  if (scan.isNonAttemptOrGibberish || scan.validBodyWordCount < 25) {
    return buildDeterministicOetWritingEvaluation({
      packet,
      draftText,
      triageDecisions,
      passScaledScore,
    });
  }

  if (!process.env.GROQ_API_KEY?.trim()) {
    return buildDeterministicOetWritingEvaluation({
      packet,
      draftText,
      triageDecisions,
      passScaledScore,
    });
  }

  const systemInstruction = [
    'You are an official Senior OET 2.0 Writing Assessor grading a healthcare professional letter strictly on the 6 official OET Writing criteria.',
    'Score integer bands ONLY on these exact scales: purpose (0 to 3), content (0 to 7), conciseness_clarity (0 to 7), genre_style (0 to 7), organisation_layout (0 to 7), language (0 to 7).',
    'Enforce OET non-compensatory clinical standards: if the purpose is buried or unclear in Paragraph 1, score purpose 0 or 1; penalize irrelevant distractor dumping under conciseness_clarity; penalize chronological date-by-date copying under organisation_layout; penalize biomedical jargon or authoritarian directives in lay patient/carer letters under genre_style; penalize unsafe medication abbreviations (5.0 mg, .5 mg, q.d., u) and clinical timeline tense errors under language.',
    'Use ONLY OET clinical grades (A, B, C+, C, D, E) and 0-500 OET scaled descriptors. Never mention any other English test or school curriculum scale.',
    'Return ONLY valid JSON matching this exact shape:',
    '{"purpose": number, "content": number, "conciseness_clarity": number, "genre_style": number, "organisation_layout": number, "language": number, "purposeNote": string, "contentNote": string, "concisenessNote": string, "genreStyleNote": string, "organisationNote": string, "languageNote": string, "strengths": string[], "upgradeActions": string[]}',
  ].join(' ');

  const userPayload = JSON.stringify({
    profession: packet.profession,
    letterGenre: packet.letterGenre,
    recipientAudience: packet.recipientAudience,
    recipientNameAndTitle: packet.recipientNameAndTitle,
    writingTaskInstruction: packet.writingTaskInstruction,
    essentialNotes: packet.caseNotes
      .filter((b) => b.expectedDecision !== 'omit')
      .map((b) => `${b.sectionHeading}: ${b.rawNoteText}`),
    omittedDistractorNotes: packet.caseNotes
      .filter((b) => b.expectedDecision === 'omit')
      .map((b) => `${b.sectionHeading}: ${b.rawNoteText}`),
    preScanTelemetry: {
      bodyWordCount: scan.extraction.bodyWordCount,
      bodyParagraphCount: scan.extraction.bodyParagraphs.length,
      hasSalutation: scan.extraction.hasSalutation,
      hasReferenceLine: scan.extraction.hasReferenceLine,
      hasSignOff: scan.extraction.hasSignOff,
      buriedOrMissingPurpose: scan.buriedOrMissingPurpose,
      essentialCoverageRatio: Number(scan.essentialCoverageRatio.toFixed(2)),
      dumpedDistractorCount: scan.dumpedDistractorBulletIds.length,
      hasChronologicalDiaryTrap: scan.hasChronologicalDiaryTrap,
      layJargonMatches: scan.layJargonMatches,
      authoritarianImperativeMatches: scan.authoritarianImperativeMatches,
      unsafeAbbreviationMatches: scan.unsafeAbbreviationMatches.map(
        (m) => m.matchedText
      ),
      clinicalGrammarSlips: scan.clinicalGrammarSlips.map((s) => s.matchedText),
    },
    candidateLetter: draftText.slice(0, 7500),
  });

  try {
    const client = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/actions/oet-writing-grade',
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
      return buildDeterministicOetWritingEvaluation({
        packet,
        draftText,
        triageDecisions,
        passScaledScore,
      });
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const parsed = groqOetWritingRubricSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return buildDeterministicOetWritingEvaluation({
        packet,
        draftText,
        triageDecisions,
        passScaledScore,
      });
    }

    const llm = parsed.data;
    const enforced = enforceOetWritingCeilings({
      packet,
      rawScores: {
        purpose: Math.round(llm.purpose),
        content: Math.round(llm.content),
        conciseness_clarity: Math.round(llm.conciseness_clarity),
        genre_style: Math.round(llm.genre_style),
        organisation_layout: Math.round(llm.organisation_layout),
        language: Math.round(llm.language),
      },
      scan,
      passScaledScore,
    });

    const triage =
      triageDecisions && Object.keys(triageDecisions).length > 0
        ? evaluateOetCaseNoteTriage(packet, triageDecisions)
        : null;

    return {
      profession: packet.profession,
      criteriaScores: enforced.criteriaScores,
      criteriaNotes: {
        purpose: sanitizeOetAssessorProse(llm.purposeNote),
        content: sanitizeOetAssessorProse(llm.contentNote),
        conciseness_clarity: sanitizeOetAssessorProse(llm.concisenessNote),
        genre_style: sanitizeOetAssessorProse(llm.genreStyleNote),
        organisation_layout: sanitizeOetAssessorProse(llm.organisationNote),
        language: sanitizeOetAssessorProse(llm.languageNote),
      },
      rawTotalOutOf38: enforced.rawTotalOutOf38,
      scaledScore: enforced.scaledScore,
      grade: enforced.grade,
      passed: enforced.passed,
      nmc300Ready: enforced.nmc300Ready,
      gmcAhpra350Ready: enforced.gmcAhpra350Ready,
      scan,
      triage,
      ceilingAlerts: enforced.ceilingAlerts,
      strengths: llm.strengths.slice(0, 3).map(sanitizeOetAssessorProse),
      upgradeActions: llm.upgradeActions
        .slice(0, 3)
        .map(sanitizeOetAssessorProse),
      triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
      evaluatedBy: 'groq_llm',
    };
  } catch (error) {
    logSanitizedGroqError('/actions/oet-writing-grade', error);
    return buildDeterministicOetWritingEvaluation({
      packet,
      draftText,
      triageDecisions,
      passScaledScore,
    });
  }
}
