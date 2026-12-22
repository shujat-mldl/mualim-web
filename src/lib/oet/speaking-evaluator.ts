import {
  mapOetScoreToGrade,
  mapSpeakingCriteriaToOetScaledScore,
} from './score-math.ts';
import type {
  OetClinicalIndicatorCode,
  OetErrorGenomeId,
  OetProfessionRolePlayCard,
  OetSpeakingCriteriaNotes,
  OetSpeakingCriteriaScores,
  OetSpeakingEvaluationResult,
  OetSpeakingTelemetryScan,
  OetSpeakingTurnSubmission,
} from '../../types/oet.ts';

/**
 * Pure, zero-corpus, client-safe OET 2.0 Speaking 9-criterion (4 Linguistic +
 * 5 Calgary-Cambridge Clinical Communication A1–E5) evaluator, pragmatic
 * telemetry scanner, non-compensatory ceiling enforcer, and deterministic scorer.
 */

const UNIVERSAL_UNEXPLAINED_JARGON = [
  'myocardial infarction',
  'dyspnoea',
  'dyspnea',
  'haematemesis',
  'hematemesis',
  'melaena',
  'melena',
  'pyrexia',
  'tachycardia',
  'erythema',
  'analgesia',
  'ambulate',
  'prn',
  'b.d.',
  'q.d.',
  't.d.s.',
] as const;

const LAY_GLOSS_CUE_RE =
  /\b(?:which means|in plain (?:terms|english|words)|simply put|in other words|that refers to|that means|also known as|often called|basically means|essentially means|or simply|meaning that)\b/i;

const LEADING_QUESTION_PATTERNS: readonly RegExp[] = [
  /\byou\s+(?:don't|do not|haven't|have not|aren't|are not|didn't|did not|won't)\b[^.?!]{2,95}?,?\s*(?:do you|have you|are you|did you|will you|right|isn't it)\s*\?/gi,
  /\byou(?:'re| are| have|'ve)\s+(?:taking|using|following|checking|avoiding)[^.?!]{2,95}?,?\s*(?:aren't you|haven't you|right)\s*\?/gi,
  /\bsurely\s+you\s+(?:aren't|are not|haven't|have not|don't|didn't|wouldn't)[^.?!]{2,85}\??/gi,
];

const STACKED_OR_CHECKLIST_RE =
  /\b(?:do you have|are you having|have you had|did you get|any)\b[^.?!]{3,85}\bor\b[^.?!]{2,45}\bor\b[^.?!]{1,45}\?/gi;

const DOUBLE_AND_QUESTION_RE =
  /\b(?:do you|have you|did you|are you)\b[^?]{3,60}\band\s+(?:do you|have you|did you|are you|did it)\b[^?]{2,55}\?/gi;

const COLLABORATIVE_CHECKIN_QUESTION_RE =
  /\b(?:does that(?: plan)? (?:make sense|reassure|sound|feel)|how does [^?]{1,45}sound|is that clear|any (?:other |final )?questions|would you like|is that okay|is that alright|shall we|how (?:do|would) you feel about|would it be alright|would it help|may i|could i|what do you already know|what have you heard|could you (?:walk me through|tell me in your own words|show me how)|what are your thoughts|what (?:is worrying|worries) you most|before i go on|before we move on|how are you feeling|is there anything else|anything you(?:'d| would) like)\b/i;

const CHUNK_AND_CHECK_RE =
  /\b(?:does that(?: plan)? (?:make sense|reassure|sound|feel)|how does [^?]{1,45}sound|is that clear|what do you already know|what have you heard|could you (?:walk me through|tell me in your own words|repeat back|show me how)|just to (?:check|make sure) i(?:'ve| have) explained|before i go on|before we move on|what questions (?:come to mind|do you have)|are there any (?:other |final )?questions|anything you(?:'d| would) like me to clarify|shall we pause|how does that feel so far|does that match what you|how (?:do|would) you feel about)\b/gi;

const AUTHORITARIAN_IMPERATIVE_RE =
  /\b(?:you must (?:stop|take|avoid|never|follow|obey|change|quit|start|limit|keep|drink|check)|you have to (?:stop|obey|quit|never|do|listen)|do not (?:eat|skip|miss|fail|ignore|stop|argue)|never skip|you need to obey|stop complaining|you should just obey|you are forbidden)\b/gi;

const GRADED_MODAL_RE =
  /\b(?:it would be (?:safest|helpful|really helpful|good|best|wise) to|could we (?:look at|explore|work together|try|plan|agree)|one (?:helpful |safe |practical |good )?option (?:might|could|would) be|many (?:patients|people|families|parents) find|how would you feel about|would you be open to|we could (?:start|try|look at|aim)|what feels (?:realistic|manageable|doable) for you|together we can|i(?:'d| would) (?:strongly )?(?:recommend|encourage|suggest)|it can really help to|would it help if)\b/gi;

const ROBOTIC_EMPATHY_RE =
  /\b(?:i completely understand exactly how you feel|don't worry at all,?\s*everything will be (?:100% )?fine|there(?:'s| is) nothing to worry about|calm down(?: now)?|you shouldn't feel (?:like that|anxious|worried|upset|scared)|stop worrying)\b/gi;

const CUE_EMPATHY_VALIDATION_RE =
  /\b(?:i can hear how|it(?:'s| is) completely (?:understandable|natural|normal) to feel|that sounds (?:really |deeply |genuinely )?(?:frightening|worrying|exhausting|frustrating|overwhelming|stressful|upsetting|scary|hard|tough)|i(?:'m| am) (?:really |truly |very )?sorry (?:you(?:'ve| have) been|that happened|for the wait|for the delay|you felt|to bring|to give|this has been)|thank you for (?:sharing|telling me|being so honest|being honest|letting me know)|what worries you most|what(?:'s| is) been on your mind|what were you hoping|you mentioned feeling|i appreciate how difficult|i hear your frustration|anyone in your position would feel|it makes complete sense that|i can see how)\b/gi;

const SIGNPOSTING_STRUCTURE_RE =
  /\b(?:first(?:ly)?|to start with|next|first let(?:'s| us)|before we|to summarise|to summarize|just to recap|our plan|step by step|moving on to|let(?:'s| us) cover|we(?:'ll| will) look at)\b/gi;

const SUBORDINATION_SYNTAX_RE =
  /\b(?:although|whereas|while|because|unless|despite|if|when|whenever|which|who|whose|so that|even though|rather than|as soon as)\b/gi;

const VALID_SHORT_SPOKEN_TOKENS = new Set([
  'a',
  'i',
  'am',
  'an',
  'as',
  'at',
  'be',
  'by',
  'do',
  'go',
  'he',
  'hi',
  'if',
  'in',
  'is',
  'it',
  'me',
  'my',
  'no',
  'of',
  'ok',
  'on',
  'or',
  'so',
  'to',
  'up',
  'us',
  'we',
  'dr',
  'mr',
  'ms',
  'gp',
  'ed',
  'bp',
  'hr',
  'iv',
  'im',
  'ct',
  'ecg',
  'tia',
  'peg',
  'af',
  'hf',
  'mg',
  'ml',
  'kg',
]);

const KEYBOARD_SMASH_RE =
  /(qwerty|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|sdfd|fdsa|vcxz)/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPlausibleSpokenWord(rawToken: string): boolean {
  const cleaned = rawToken
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9%°]+$/g, '')
    .trim();
  if (!cleaned) return false;
  if (/\d/.test(cleaned) && /^[a-zA-Z0-9.,:/\-+%°]+$/.test(cleaned)) {
    return true;
  }
  const alpha = cleaned.toLowerCase().replace(/[^a-z]/g, '');
  if (!alpha) return false;
  if (VALID_SHORT_SPOKEN_TOKENS.has(alpha)) return true;
  if (alpha.length === 1 || alpha.length > 28) return false;
  if (/([a-z])\1\1/.test(alpha)) return false;
  if (KEYBOARD_SMASH_RE.test(alpha)) return false;
  if (!/[aeiouy]/.test(alpha)) return false;
  if (/[bcdfghjklmnpqrstvwxz]{6,}/.test(alpha)) return false;
  return true;
}

function clampInt(raw: number, min: number, max: number): number {
  if (!Number.isFinite(raw)) return min;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

function matchesKeyword(lowerText: string, keyword: string): boolean {
  const norm = keyword.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!norm) return false;
  if (norm.length <= 3 && /^[a-z0-9]+$/i.test(norm)) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(norm)}(?![a-z0-9])`, 'i');
    return re.test(lowerText);
  }
  return lowerText.includes(norm);
}

/**
 * Scans clinician role-play turns for Calgary-Cambridge A1–E5 clinical
 * communication indicators and South Asian Error-Genome patterns.
 */
export function scanOetSpeakingConsultation(
  card: OetProfessionRolePlayCard,
  turns: readonly OetSpeakingTurnSubmission[]
): OetSpeakingTelemetryScan {
  const cardExchangeIds = new Set(card.exchanges.map((ex) => ex.id));
  const hasDynamicVspTurns = turns.some((t) => !cardExchangeIds.has(t.exchangeId));

  const totalTurns = hasDynamicVspTurns
    ? Math.max(3, turns.filter((t) => t.transcript.trim().length > 0).length)
    : card.exchanges.length;

  const turnByExchangeId = new Map<string, OetSpeakingTurnSubmission>();
  for (const t of turns) {
    turnByExchangeId.set(t.exchangeId, t);
  }

  let totalRawWords = 0;
  let validWords = 0;
  let gibberishWords = 0;
  let answeredTurns = 0;
  let voiceRecordedCount = 0;
  let totalDurationSec = 0;
  let phonationSum = 0;
  let phonationSamples = 0;
  let totalLongPauses = 0;
  let interruptedTurnCount = 0;
  let overlongUnchunkedTurnCount = 0;
  let totalPatientWords = 0;
  let hasPatientWordTelemetry = false;

  const compoundOrLeadingQuestions: string[] = [];
  const unexplainedJargonMatches: string[] = [];
  const monologueInfoDumpTurnIds: string[] = [];
  const authoritarianImperativeMatches: string[] = [];
  const roboticEmpathyMatches: string[] = [];
  let chunkAndCheckCount = 0;
  let empathyValidationCount = 0;
  let gradedModalCount = 0;

  const jargonWatchlist = Array.from(
    new Set([
      ...card.forbiddenUnexplainedJargon,
      ...UNIVERSAL_UNEXPLAINED_JARGON,
    ])
  );

  const nonSilentTexts: string[] = [];
  let coveredExchanges = 0;

  const iterableEntries: Array<{
    id: string;
    sub: OetSpeakingTurnSubmission | undefined;
    requiredTaskKeywords: string[];
  }> = hasDynamicVspTurns
    ? turns.map((sub, idx) => ({
        id: sub.exchangeId,
        sub,
        requiredTaskKeywords:
          card.exchanges[idx]?.requiredTaskKeywords ?? [],
      }))
    : card.exchanges.map((exchange) => ({
        id: exchange.id,
        sub: turnByExchangeId.get(exchange.id),
        requiredTaskKeywords: exchange.requiredTaskKeywords,
      }));

  for (const entry of iterableEntries) {
    const sub = entry.sub;
    if (!sub) continue;

    if (sub.interruptedPatientAudio === true) {
      interruptedTurnCount += 1;
    }
    if (
      typeof sub.patientWordsInExchange === 'number' &&
      Number.isFinite(sub.patientWordsInExchange) &&
      sub.patientWordsInExchange >= 0
    ) {
      hasPatientWordTelemetry = true;
      totalPatientWords += Math.round(sub.patientWordsInExchange);
    }

    const isSilentVoice =
      sub.inputMode === 'voice' &&
      typeof sub.phonationRatio === 'number' &&
      Number.isFinite(sub.phonationRatio) &&
      sub.phonationRatio < 0.02;

    const transcript = isSilentVoice ? '' : sub.transcript.trim();
    const rawTokens = transcript ? transcript.split(/\s+/).filter(Boolean) : [];
    let turnValidWords = 0;
    let turnGibberishWords = 0;

    for (const tok of rawTokens) {
      if (isPlausibleSpokenWord(tok)) {
        turnValidWords += 1;
      } else {
        turnGibberishWords += 1;
      }
    }

    totalRawWords += rawTokens.length;
    validWords += turnValidWords;
    gibberishWords += turnGibberishWords;

    if (turnValidWords === 0) continue;

    answeredTurns += 1;
    nonSilentTexts.push(transcript);

    const safeDur =
      Number.isFinite(sub.durationSec) && sub.durationSec > 0
        ? Math.round(sub.durationSec)
        : 0;
    totalDurationSec += safeDur;

    if (sub.inputMode === 'voice') {
      voiceRecordedCount += 1;
      if (
        typeof sub.phonationRatio === 'number' &&
        Number.isFinite(sub.phonationRatio) &&
        sub.phonationRatio >= 0 &&
        sub.phonationRatio <= 1
      ) {
        phonationSum += sub.phonationRatio;
        phonationSamples += 1;
      }
      if (
        typeof sub.longPauseCount === 'number' &&
        Number.isFinite(sub.longPauseCount) &&
        sub.longPauseCount > 0
      ) {
        totalLongPauses += Math.floor(sub.longPauseCount);
      }
    }

    // 1. D3 Compound & Leading Question Detection (EG-OET-05)
    for (const re of LEADING_QUESTION_PATTERNS) {
      for (const m of transcript.matchAll(re)) {
        const clean = m[0].replace(/\s+/g, ' ').trim();
        if (clean && !compoundOrLeadingQuestions.includes(clean)) {
          compoundOrLeadingQuestions.push(clean);
        }
      }
    }
    for (const m of transcript.matchAll(STACKED_OR_CHECKLIST_RE)) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (clean && !compoundOrLeadingQuestions.includes(clean)) {
        compoundOrLeadingQuestions.push(clean);
      }
    }
    for (const m of transcript.matchAll(DOUBLE_AND_QUESTION_RE)) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (clean && !compoundOrLeadingQuestions.includes(clean)) {
        compoundOrLeadingQuestions.push(clean);
      }
    }

    const questionSentences = (transcript.match(/[^.!?]+\?/g) ?? []).map((q) =>
      q.trim()
    );
    const infoGatheringQuestions = questionSentences.filter(
      (q) => !COLLABORATIVE_CHECKIN_QUESTION_RE.test(q)
    );
    if (infoGatheringQuestions.length >= 2) {
      const summaryLabel = infoGatheringQuestions.slice(0, 2).join(' / ');
      if (!compoundOrLeadingQuestions.includes(summaryLabel)) {
        compoundOrLeadingQuestions.push(summaryLabel);
      }
    }

    // 2. Biomedical Jargon Leakage Detector (EG-OET-01)
    const hasLayGlossInTurn = LAY_GLOSS_CUE_RE.test(transcript);
    for (const term of jargonWatchlist) {
      const cleanTerm = term.trim();
      if (!cleanTerm) continue;
      const termRe = new RegExp(
        `(?<![a-zA-Z])${escapeRegExp(cleanTerm)}(?![a-zA-Z])`,
        'i'
      );
      if (termRe.test(transcript) && !hasLayGlossInTurn) {
        if (!unexplainedJargonMatches.includes(cleanTerm)) {
          unexplainedJargonMatches.push(cleanTerm);
        }
      }
    }

    // 3. E2/E3 Info-Dump & >25s Lecturing Chunk Detector (EG-OET-07)
    const turnChecks = transcript.match(CHUNK_AND_CHECK_RE) ?? [];
    chunkAndCheckCount += turnChecks.length;
    const hasCollaborativeQuestion = questionSentences.some((q) =>
      COLLABORATIVE_CHECKIN_QUESTION_RE.test(q)
    );
    const lackedChunkCheck =
      turnChecks.length === 0 && !hasCollaborativeQuestion;
    if (turnValidWords > 65 && lackedChunkCheck) {
      monologueInfoDumpTurnIds.push(entry.id);
    }
    if (
      lackedChunkCheck &&
      ((sub.inputMode === 'voice' && safeDur > 25) || turnValidWords > 65)
    ) {
      overlongUnchunkedTurnCount += 1;
    }

    // 4. Authoritarian Imperative vs. Graded Modal Detector (EG-OET-04)
    for (const m of transcript.matchAll(AUTHORITARIAN_IMPERATIVE_RE)) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (clean && !authoritarianImperativeMatches.includes(clean)) {
        authoritarianImperativeMatches.push(clean);
      }
    }
    gradedModalCount += (transcript.match(GRADED_MODAL_RE) ?? []).length;

    // 5. Robotic Empathy vs. Cue-Specific Empathy Detector (EG-OET-06)
    for (const m of transcript.matchAll(ROBOTIC_EMPATHY_RE)) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (clean && !roboticEmpathyMatches.includes(clean)) {
        roboticEmpathyMatches.push(clean);
      }
    }
    empathyValidationCount += (
      transcript.match(CUE_EMPATHY_VALIDATION_RE) ?? []
    ).length;

    // 6. Exchange task coverage
    const lowerTurn = transcript.toLowerCase();
    const matchedKeywords = entry.requiredTaskKeywords.filter((kw) =>
      matchesKeyword(lowerTurn, kw)
    );
    if (
      entry.requiredTaskKeywords.length === 0 ||
      matchedKeywords.length >= 1
    ) {
      coveredExchanges += 1;
    }
  }

  // Also check overall consultation keyword fallback if a clinician addressed a task slightly earlier/later
  const combinedLower = nonSilentTexts.join(' ').toLowerCase();
  let totalKeywordsHit = 0;
  let totalKeywordsPossible = 0;
  for (const exchange of card.exchanges) {
    for (const kw of exchange.requiredTaskKeywords) {
      totalKeywordsPossible += 1;
      if (matchesKeyword(combinedLower, kw)) {
        totalKeywordsHit += 1;
      }
    }
  }
  const exchangeRatio = totalTurns > 0 ? coveredExchanges / totalTurns : 0;
  const keywordRatio =
    totalKeywordsPossible > 0 ? totalKeywordsHit / totalKeywordsPossible : 1;
  const taskBulletCoverageRatio = Number(
    Math.min(1, exchangeRatio * 0.6 + keywordRatio * 0.4).toFixed(2)
  );

  const isNonAttemptOrSilence =
    answeredTurns === 0 ||
    validWords < 15 ||
    (totalRawWords > 0 && validWords / totalRawWords < 0.5);

  const estimatedWpm =
    totalDurationSec >= 8 && validWords > 0
      ? Math.round((validWords / totalDurationSec) * 60)
      : null;

  const meanPhonationRatio =
    phonationSamples > 0
      ? Number((phonationSum / phonationSamples).toFixed(3))
      : null;

  const clinicianTalkSharePct =
    hasPatientWordTelemetry && validWords + totalPatientWords > 0
      ? Math.round((validWords / (validWords + totalPatientWords)) * 100)
      : null;

  const liveWarnings: string[] = [];
  if (validWords > 0) {
    if (interruptedTurnCount > 0) {
      liveWarnings.push(
        `Premature patient interruption detected (${interruptedTurnCount}x): allow the patient to finish speaking before responding.`
      );
    }
    if (overlongUnchunkedTurnCount > 0) {
      liveWarnings.push(
        `${overlongUnchunkedTurnCount} lecturing chunk(s) exceeded 25s or 65 words without a comprehension check ("How does that sound so far?").`
      );
    }
    if (clinicianTalkSharePct !== null && clinicianTalkSharePct > 74) {
      liveWarnings.push(
        `Clinician Talk-Time Dominance (${clinicianTalkSharePct}% > 74%): pause after 2–3 plain sentences so the patient can share concerns.`
      );
    }
    if (compoundOrLeadingQuestions.length > 0) {
      liveWarnings.push(
        `Compound or leading question detected (D3): ask one open, neutral question at a time ("${compoundOrLeadingQuestions[0]}").`
      );
    }
    if (unexplainedJargonMatches.length > 0) {
      liveWarnings.push(
        `Unexplained biomedical jargon (${unexplainedJargonMatches.slice(0, 3).join(', ')}): translate into plain patient terms or add "which means...".`
      );
    }
    if (monologueInfoDumpTurnIds.length > 0) {
      liveWarnings.push(
        `${monologueInfoDumpTurnIds.length} long explanation turn(s) exceeded 65 words without a chunk-and-check pause ("How does that sound so far?").`
      );
    }
    if (authoritarianImperativeMatches.length > 0) {
      liveWarnings.push(
        `Authoritarian command detected ("${authoritarianImperativeMatches[0]}"): soften with collaborative graded modals ("How would you feel about...").`
      );
    }
    if (roboticEmpathyMatches.length > 0) {
      liveWarnings.push(
        `Dismissive or robotic empathy phrase ("${roboticEmpathyMatches[0]}"): mirror the patient's exact worry cue instead.`
      );
    }
  }

  return {
    validWords,
    gibberishWords,
    isNonAttemptOrSilence,
    answeredTurns,
    totalTurns,
    voiceRecordedCount,
    totalDurationSec,
    estimatedWpm,
    meanPhonationRatio,
    totalLongPauses,
    interruptedTurnCount,
    overlongUnchunkedTurnCount,
    clinicianTalkSharePct,
    ...(card.gatedIceSecrets
      ? { totalIceSecretsCount: card.gatedIceSecrets.length }
      : {}),
    compoundOrLeadingQuestions,
    unexplainedJargonMatches,
    monologueInfoDumpTurnIds,
    authoritarianImperativeMatches,
    roboticEmpathyMatches,
    chunkAndCheckCount,
    empathyValidationCount,
    gradedModalCount,
    taskBulletCoverageRatio,
    liveWarnings,
  };
}

/**
 * Enforces official OET 2.0 Speaking non-compensatory bounds across all 9
 * criteria (4 Linguistic 0..6 + 5 Clinical Communication 0..3), computes
 * scaled 0–500 score, GMC 350 / AHPRA 360 readiness, and demonstrated A1–E5 codes.
 */
export function enforceOetSpeakingCeilings(params: {
  card: OetProfessionRolePlayCard;
  rawScores: OetSpeakingCriteriaScores;
  telemetry: OetSpeakingTelemetryScan;
  passScaledScore?: number;
}): {
  criteriaScores: OetSpeakingCriteriaScores;
  linguisticTotalOutOf24: number;
  clinicalTotalOutOf15: number;
  rawTotalOutOf39: number;
  scaledScore: number;
  grade: OetSpeakingEvaluationResult['grade'];
  passed: boolean;
  gmc350Ready: boolean;
  ahpra360Ready: boolean;
  demonstratedIndicators: OetClinicalIndicatorCode[];
  missedIndicators: OetClinicalIndicatorCode[];
  ceilingAlerts: string[];
  triggeredErrorGenomeIds: OetErrorGenomeId[];
} {
  const { card, rawScores, telemetry, passScaledScore = 350 } = params;
  const triggered = new Set<OetErrorGenomeId>();
  const ceilingAlerts: string[] = [];

  const allCardIndicators = Array.from(
    new Set(card.exchanges.flatMap((ex) => ex.targetIndicatorCodes))
  );

  if (telemetry.isNonAttemptOrSilence || telemetry.validWords < 15) {
    triggered.add('eg_oet_07_info_dump_no_chunk_check');
    return {
      criteriaScores: {
        linguistic: {
          intelligibility: 0,
          fluency: 0,
          appropriateness: 0,
          grammar_expression: 0,
        },
        clinical: {
          relationship_building: 0,
          patient_perspective: 0,
          providing_structure: 0,
          information_gathering: 0,
          information_giving: 0,
        },
      },
      linguisticTotalOutOf24: 0,
      clinicalTotalOutOf15: 0,
      rawTotalOutOf39: 0,
      scaledScore: 0,
      grade: 'E',
      passed: false,
      gmc350Ready: false,
      ahpra360Ready: false,
      demonstratedIndicators: [],
      missedIndicators: allCardIndicators,
      ceilingAlerts: [
        'Non-assessable consultation (Grade E · 0/500): record spoken responses or complete Quiet-Lab dialogue turns for every patient cue.',
      ],
      triggeredErrorGenomeIds: Array.from(triggered),
    };
  }

  let intelligibility = clampInt(rawScores.linguistic.intelligibility, 0, 6);
  let fluency = clampInt(rawScores.linguistic.fluency, 0, 6);
  let appropriateness = clampInt(rawScores.linguistic.appropriateness, 0, 6);
  const grammar_expression = clampInt(
    rawScores.linguistic.grammar_expression,
    0,
    6
  );

  let relationship_building = clampInt(
    rawScores.clinical.relationship_building,
    0,
    3
  );
  let patient_perspective = clampInt(
    rawScores.clinical.patient_perspective,
    0,
    3
  );
  let providing_structure = clampInt(
    rawScores.clinical.providing_structure,
    0,
    3
  );
  let information_gathering = clampInt(
    rawScores.clinical.information_gathering,
    0,
    3
  );
  let information_giving = clampInt(
    rawScores.clinical.information_giving,
    0,
    3
  );

  // Ceiling 1: Incomplete consultation turns
  if (telemetry.answeredTurns < telemetry.totalTurns) {
    fluency = Math.min(fluency, 3);
    relationship_building = Math.min(relationship_building, 1);
    patient_perspective = Math.min(patient_perspective, 1);
    providing_structure = Math.min(providing_structure, 1);
    information_gathering = Math.min(information_gathering, 1);
    information_giving = Math.min(information_giving, 1);
    ceilingAlerts.push(
      `Incomplete consultation (${telemetry.answeredTurns}/${telemetry.totalTurns} turns completed): Clinical Communication criteria (<= 1/3) and Fluency (<= 3/6) are capped.`
    );
  }

  // Ceiling 2: Quiet-Lab typed mode caps Intelligibility at 4/6
  if (telemetry.voiceRecordedCount === 0) {
    intelligibility = Math.min(intelligibility, 4);
    ceilingAlerts.push(
      'Quiet-Lab typed mode: Intelligibility is provisionally capped at 4/6 until live microphone voice capture verifies pronunciation, stress, and intonation.'
    );
  }

  // Acoustic continuity alert for severely hesitant voice recordings
  if (
    telemetry.voiceRecordedCount > 0 &&
    telemetry.meanPhonationRatio !== null &&
    telemetry.totalDurationSec >= 12 &&
    (telemetry.meanPhonationRatio < 0.42 || telemetry.totalLongPauses >= 6)
  ) {
    fluency = Math.min(fluency, 4);
    intelligibility = Math.min(intelligibility, 4);
    ceilingAlerts.push(
      `Speech continuity alert (${Math.round(telemetry.meanPhonationRatio * 100)}% phonation, ${telemetry.totalLongPauses} long pauses): Fluency and Intelligibility are capped at 4/6.`
    );
  }

  // Ceiling 3: Biomedical Jargon Leakage (EG-OET-01) -> triggers 340 C+ gate via appropriateness <= 3!
  if (telemetry.unexplainedJargonMatches.length >= 2) {
    appropriateness = Math.min(appropriateness, 3);
    information_giving = Math.min(information_giving, 1);
    triggered.add('eg_oet_01_jargon_leakage');
    ceilingAlerts.push(
      `Unexplained biomedical jargon (${telemetry.unexplainedJargonMatches.slice(0, 3).join(', ')}): Appropriateness capped at 3/6 and Information Giving capped at 1/3 — enforcing the 340 (C+) non-compensatory ceiling.`
    );
  } else if (telemetry.unexplainedJargonMatches.length === 1) {
    appropriateness = Math.min(appropriateness, 4);
    triggered.add('eg_oet_01_jargon_leakage');
    ceilingAlerts.push(
      `Unexplained clinical term detected ("${telemetry.unexplainedJargonMatches[0]}"): translate biomedical terms into plain patient language ("which means...").`
    );
  }

  // Ceiling 4: D3 Compound & Leading Questions (EG-OET-05)
  if (telemetry.compoundOrLeadingQuestions.length >= 2) {
    information_gathering = Math.min(information_gathering, 1);
    triggered.add('eg_oet_05_compound_leading_questions');
    ceilingAlerts.push(
      `Repeated compound or leading questions (${telemetry.compoundOrLeadingQuestions.length} detected): Information Gathering (D1–D5) capped at 1/3.`
    );
  } else if (telemetry.compoundOrLeadingQuestions.length === 1) {
    information_gathering = Math.min(information_gathering, 2);
    triggered.add('eg_oet_05_compound_leading_questions');
  }

  // Ceiling 5: Monologue Info-Dump without Chunk-and-Check (EG-OET-07)
  if (
    telemetry.monologueInfoDumpTurnIds.length >= 1 &&
    telemetry.chunkAndCheckCount === 0
  ) {
    information_giving = Math.min(information_giving, 1);
    providing_structure = Math.min(providing_structure, 1);
    triggered.add('eg_oet_07_info_dump_no_chunk_check');
    ceilingAlerts.push(
      'Unchunked information dump (> 65 words without a comprehension check): Information Giving (E) and Providing Structure (C) capped at 1/3.'
    );
  }

  // Ceiling 6: Authoritarian Imperatives (EG-OET-04) & Robotic Empathy Clichés (EG-OET-06)
  if (telemetry.authoritarianImperativeMatches.length > 0) {
    triggered.add('eg_oet_04_direct_imperative_advice');
  }
  if (telemetry.roboticEmpathyMatches.length > 0) {
    triggered.add('eg_oet_06_robotic_empathy_template');
  }
  if (
    telemetry.authoritarianImperativeMatches.length >= 2 ||
    telemetry.roboticEmpathyMatches.length >= 2 ||
    (telemetry.authoritarianImperativeMatches.length >= 1 &&
      telemetry.roboticEmpathyMatches.length >= 1)
  ) {
    relationship_building = Math.min(relationship_building, 1);
    patient_perspective = Math.min(patient_perspective, 1);
    ceilingAlerts.push(
      'Authoritarian commands or dismissive/robotic empathy phrases detected: Relationship Building (A) and Patient Perspective (B) capped at 1/3.'
    );
  }

  // Ceiling 7: Clinical Prosody Biometrics — Premature Interruptions & Talk-Time Dominance
  if (telemetry.interruptedTurnCount >= 2) {
    relationship_building = Math.min(relationship_building, 1);
    providing_structure = Math.min(providing_structure, 1);
    triggered.add('eg_oet_06_robotic_empathy_template');
    ceilingAlerts.push(
      `Repeated premature patient interruptions (${telemetry.interruptedTurnCount}x): Relationship Building (A) and Providing Structure (C) capped at 1/3.`
    );
  } else if (telemetry.interruptedTurnCount === 1) {
    relationship_building = Math.min(relationship_building, 2);
    ceilingAlerts.push(
      'Premature patient interruption detected (1x): let the patient finish their opening concern before speaking.'
    );
  }

  if (
    telemetry.clinicianTalkSharePct !== null &&
    telemetry.clinicianTalkSharePct > 75
  ) {
    triggered.add('eg_oet_07_info_dump_no_chunk_check');
    ceilingAlerts.push(
      `Clinician Talk-Time Dominance (>75%, measured ${telemetry.clinicianTalkSharePct}%): Pause after 2–3 plain sentences so the patient can share concerns.`
    );
  }

  const criteriaScores: OetSpeakingCriteriaScores = {
    linguistic: {
      intelligibility,
      fluency,
      appropriateness,
      grammar_expression,
    },
    clinical: {
      relationship_building,
      patient_perspective,
      providing_structure,
      information_gathering,
      information_giving,
    },
  };

  const linguisticTotalOutOf24 =
    intelligibility + fluency + appropriateness + grammar_expression;
  const clinicalTotalOutOf15 =
    relationship_building +
    patient_perspective +
    providing_structure +
    information_gathering +
    information_giving;
  const rawTotalOutOf39 = linguisticTotalOutOf24 + clinicalTotalOutOf15;

  const scaledScore = mapSpeakingCriteriaToOetScaledScore(criteriaScores);
  const grade = mapOetScoreToGrade(scaledScore);
  const passed = scaledScore >= passScaledScore;

  // Map demonstrated vs missed Calgary-Cambridge A1–E5 codes
  const demonstratedIndicators: OetClinicalIndicatorCode[] = [];
  const missedIndicators: OetClinicalIndicatorCode[] = [];
  for (const code of allCardIndicators) {
    const domain = code[0];
    const ok =
      (domain === 'A' && relationship_building >= 2) ||
      (domain === 'B' && patient_perspective >= 2) ||
      (domain === 'C' && providing_structure >= 2) ||
      (domain === 'D' && information_gathering >= 2) ||
      (domain === 'E' && information_giving >= 2);
    if (ok) {
      demonstratedIndicators.push(code);
    } else {
      missedIndicators.push(code);
    }
  }

  return {
    criteriaScores,
    linguisticTotalOutOf24,
    clinicalTotalOutOf15,
    rawTotalOutOf39,
    scaledScore,
    grade,
    passed,
    gmc350Ready: scaledScore >= 350,
    ahpra360Ready: scaledScore >= 360,
    demonstratedIndicators,
    missedIndicators,
    ceilingAlerts,
    triggeredErrorGenomeIds: Array.from(triggered),
  };
}

/**
 * Deterministic 9-criterion OET Speaking scorer used offline, during unit tests,
 * and as automatic resilience fallback when Groq LLM failover is unavailable.
 */
export function buildDeterministicOetSpeakingEvaluation(params: {
  card: OetProfessionRolePlayCard;
  turns: readonly OetSpeakingTurnSubmission[];
  passScaledScore?: number;
}): OetSpeakingEvaluationResult {
  const { card, turns, passScaledScore = 350 } = params;
  const telemetry = scanOetSpeakingConsultation(card, turns);

  if (telemetry.isNonAttemptOrSilence || telemetry.validWords < 15) {
    const emptyEnforced = enforceOetSpeakingCeilings({
      card,
      rawScores: {
        linguistic: {
          intelligibility: 0,
          fluency: 0,
          appropriateness: 0,
          grammar_expression: 0,
        },
        clinical: {
          relationship_building: 0,
          patient_perspective: 0,
          providing_structure: 0,
          information_gathering: 0,
          information_giving: 0,
        },
      },
      telemetry,
      passScaledScore,
    });

    return {
      profession: card.profession,
      criteriaScores: emptyEnforced.criteriaScores,
      criteriaNotes: {
        linguistic: {
          intelligibility:
            'No voiced clinical consultation audio detected. Record clear spoken responses for each patient cue.',
          fluency:
            'Complete all role-play turns in natural connected speech to evaluate fluency.',
          appropriateness:
            'Use warm, empathetic patient-centered register calibrated to the clinical setting.',
          grammar_expression:
            'Speak in full, clear clinical sentences across every consultation phase.',
        },
        clinical: {
          relationship_building:
            'Open warmly, introduce your role, and acknowledge the patient’s emotional cue.',
          patient_perspective:
            'Explore the patient’s Ideas, Concerns, and Expectations (ICE) before giving advice.',
          providing_structure:
            'Signpost transitions cleanly between gathering history and explaining next steps.',
          information_gathering:
            'Use open-to-closed single-stem questions without stacking or leading.',
          information_giving:
            'Chunk explanations into short plain-English pieces and check understanding.',
        },
      },
      rawTotalOutOf39: 0,
      linguisticTotalOutOf24: 0,
      clinicalTotalOutOf15: 0,
      scaledScore: 0,
      grade: 'E',
      passed: false,
      gmc350Ready: false,
      ahpra360Ready: false,
      telemetry,
      demonstratedIndicators: [],
      missedIndicators: emptyEnforced.missedIndicators,
      ceilingAlerts: emptyEnforced.ceilingAlerts,
      strengths: [
        'Consultation shell ready — complete all spoken turns to receive a full 9-criterion Calgary-Cambridge diagnostic report.',
      ],
      upgradeActions: [
        'Use the 3-minute Role-Play Card Annotator to note your warm opening line, one plain-English analogy, and one teach-back question.',
        'Respond to every patient cue using live microphone capture (or Quiet-Lab typed fallback when studying silently).',
        'Aim for 30–55 concise, empathetic words per turn with explicit chunk-and-check questions.',
      ],
      triggeredErrorGenomeIds: emptyEnforced.triggeredErrorGenomeIds,
      evaluatedBy: 'deterministic_rubric',
    };
  }

  const combinedText = turns.map((t) => t.transcript).join(' ');
  const wordsLower = combinedText
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ''))
    .filter(Boolean);
  const uniqueRatio =
    wordsLower.length > 0
      ? new Set(wordsLower).size / wordsLower.length
      : 0;
  const signpostingCount = (
    combinedText.match(SIGNPOSTING_STRUCTURE_RE) ?? []
  ).length;
  const subordinationCount = (
    combinedText.match(SUBORDINATION_SYNTAX_RE) ?? []
  ).length;
  const avgWordsPerTurn =
    telemetry.answeredTurns > 0
      ? telemetry.validWords / telemetry.answeredTurns
      : 0;

  // Estimate 4 Linguistic Criteria (0..6 each)
  let rawIntelligibility = telemetry.voiceRecordedCount > 0 ? 5 : 4;
  if (
    telemetry.voiceRecordedCount >= telemetry.totalTurns &&
    telemetry.validWords >= 90 &&
    (telemetry.meanPhonationRatio === null ||
      telemetry.meanPhonationRatio >= 0.58)
  ) {
    rawIntelligibility = 6;
  }

  let rawFluency = 4;
  if (avgWordsPerTurn >= 25 && telemetry.answeredTurns === telemetry.totalTurns) {
    rawFluency = 5;
  }
  if (
    avgWordsPerTurn >= 35 &&
    telemetry.answeredTurns === telemetry.totalTurns &&
    signpostingCount >= 2 &&
    telemetry.totalLongPauses <= 2
  ) {
    rawFluency = 6;
  }

  let rawAppropriateness = 5;
  if (
    telemetry.unexplainedJargonMatches.length === 0 &&
    telemetry.authoritarianImperativeMatches.length === 0 &&
    telemetry.roboticEmpathyMatches.length === 0 &&
    (telemetry.empathyValidationCount >= 1 || telemetry.gradedModalCount >= 1)
  ) {
    rawAppropriateness = 6;
  } else if (
    telemetry.authoritarianImperativeMatches.length >= 1 ||
    telemetry.roboticEmpathyMatches.length >= 1
  ) {
    rawAppropriateness = 4;
  }

  let rawGrammar = 4;
  if (uniqueRatio >= 0.45 && subordinationCount >= 3) {
    rawGrammar = 5;
  }
  if (
    uniqueRatio >= 0.5 &&
    subordinationCount >= 6 &&
    telemetry.validWords >= 95
  ) {
    rawGrammar = 6;
  }

  // Estimate 5 Clinical Communication Criteria (0..3 each)
  let rawRel = 2;
  if (
    telemetry.empathyValidationCount >= 1 &&
    telemetry.authoritarianImperativeMatches.length === 0 &&
    telemetry.roboticEmpathyMatches.length === 0
  ) {
    rawRel = 3;
  } else if (telemetry.empathyValidationCount === 0 && telemetry.gradedModalCount === 0) {
    rawRel = 1;
  }

  let rawPersp = 2;
  if (
    telemetry.empathyValidationCount >= 1 &&
    (telemetry.gradedModalCount >= 1 || telemetry.chunkAndCheckCount >= 1) &&
    telemetry.roboticEmpathyMatches.length === 0
  ) {
    rawPersp = 3;
  } else if (telemetry.empathyValidationCount === 0 && telemetry.chunkAndCheckCount === 0) {
    rawPersp = 1;
  }

  let rawStruct = 2;
  if (
    signpostingCount >= 2 &&
    telemetry.monologueInfoDumpTurnIds.length === 0 &&
    telemetry.answeredTurns === telemetry.totalTurns
  ) {
    rawStruct = 3;
  } else if (signpostingCount === 0 && telemetry.chunkAndCheckCount === 0) {
    rawStruct = 1;
  }

  let rawGather = 2;
  if (
    telemetry.compoundOrLeadingQuestions.length === 0 &&
    telemetry.taskBulletCoverageRatio >= 0.7
  ) {
    rawGather = 3;
  } else if (telemetry.taskBulletCoverageRatio < 0.45) {
    rawGather = 1;
  }

  let rawGive = 2;
  if (
    telemetry.chunkAndCheckCount >= 1 &&
    telemetry.unexplainedJargonMatches.length === 0 &&
    telemetry.monologueInfoDumpTurnIds.length === 0 &&
    telemetry.taskBulletCoverageRatio >= 0.65
  ) {
    rawGive = 3;
  } else if (
    telemetry.chunkAndCheckCount === 0 &&
    telemetry.gradedModalCount === 0
  ) {
    rawGive = 1;
  }

  const enforced = enforceOetSpeakingCeilings({
    card,
    rawScores: {
      linguistic: {
        intelligibility: rawIntelligibility,
        fluency: rawFluency,
        appropriateness: rawAppropriateness,
        grammar_expression: rawGrammar,
      },
      clinical: {
        relationship_building: rawRel,
        patient_perspective: rawPersp,
        providing_structure: rawStruct,
        information_gathering: rawGather,
        information_giving: rawGive,
      },
    },
    telemetry,
    passScaledScore,
  });

  const ling = enforced.criteriaScores.linguistic;
  const clin = enforced.criteriaScores.clinical;

  const criteriaNotes: OetSpeakingCriteriaNotes = {
    linguistic: {
      intelligibility:
        telemetry.voiceRecordedCount === 0
          ? 'Quiet-Lab typed mode caps Intelligibility provisionally at 4/6. Record live voice turns to verify spoken clarity and word stress.'
          : `Live voice captured across ${telemetry.voiceRecordedCount}/${telemetry.totalTurns} turns (${ling.intelligibility}/6)${telemetry.estimatedWpm ? ` at ~${telemetry.estimatedWpm} WPM` : ''}. Maintain crisp syllable stress and calm clinical pacing.`,
      fluency:
        telemetry.answeredTurns < telemetry.totalTurns
          ? `Only ${telemetry.answeredTurns}/${telemetry.totalTurns} exchanges were completed. Respond to every patient cue to demonstrate sustained fluency.`
          : `Natural consultation flow (${Math.round(avgWordsPerTurn)} words/turn avg, ${signpostingCount} signposting transitions).`,
      appropriateness:
        telemetry.unexplainedJargonMatches.length > 0
          ? `Unexplained biomedical jargon detected (${telemetry.unexplainedJargonMatches.slice(0, 3).join(', ')}). Translate medical terms into warm everyday phrases.`
          : telemetry.authoritarianImperativeMatches.length > 0
            ? 'Replace bare imperatives with collaborative graded modals ("How would you feel about...").'
            : 'Warm, non-judgemental clinical register well calibrated to the patient persona.',
      grammar_expression: `Solid spoken grammatical range (${subordinationCount} subordinate/conditional structures, ${Math.round(uniqueRatio * 100)}% lexical variety) supporting clear clinical explanations.`,
    },
    clinical: {
      relationship_building:
        telemetry.authoritarianImperativeMatches.length > 0 ||
        telemetry.roboticEmpathyMatches.length > 0
          ? 'Avoid bare directives or dismissive reassurance; validate the patient’s specific emotion respectfully (A2–A4).'
          : `${telemetry.empathyValidationCount} authentic empathy validation move(s) and ${telemetry.gradedModalCount} collaborative modal(s) detected (A1–A4).`,
      patient_perspective:
        clin.patient_perspective >= 2
          ? 'Explored and validated patient Ideas, Concerns, and Expectations (B1–B3) without overriding autonomy.'
          : 'Actively invite the patient’s specific fears or priorities ("What worries you most right now?") before proposing solutions.',
      providing_structure:
        telemetry.monologueInfoDumpTurnIds.length > 0
          ? 'Break long explanations into 20-second chunks separated by clear signposting and check-ins (C1–C3).'
          : 'Clean agenda setting, signposting, and structured consultation pacing (C1–C3).',
      information_gathering:
        telemetry.compoundOrLeadingQuestions.length > 0
          ? `Detected ${telemetry.compoundOrLeadingQuestions.length} compound or leading question(s) (D3). Ask one neutral open question at a time.`
          : `Single-focus questioning with ${Math.round(telemetry.taskBulletCoverageRatio * 100)}% role-play task coverage (D1–D5).`,
      information_giving:
        telemetry.chunkAndCheckCount === 0
          ? 'Add explicit chunk-and-check or teach-back questions ("How does that sound so far?" / "Could you walk me through...?") to earn 3/3 on E1–E5.'
          : `${telemetry.chunkAndCheckCount} chunk-and-check / teach-back check(s) detected with clear lay-register explanations (E1–E5).`,
    },
  };

  const strengths: string[] = [];
  if (telemetry.empathyValidationCount >= 1 && telemetry.roboticEmpathyMatches.length === 0) {
    strengths.push(
      'Validated the patient’s emotional cues authentically without robotic stock templates (A2/B2).'
    );
  }
  if (telemetry.unexplainedJargonMatches.length === 0 && telemetry.validWords >= 40) {
    strengths.push(
      'Kept clinical explanations accessible with zero unexplained biomedical jargon (E2/Appropriateness).'
    );
  }
  if (telemetry.chunkAndCheckCount >= 1) {
    strengths.push(
      `Used ${telemetry.chunkAndCheckCount} chunk-and-check or teach-back comprehension check(s) (E3).`
    );
  }
  if (telemetry.compoundOrLeadingQuestions.length === 0 && telemetry.answeredTurns === telemetry.totalTurns) {
    strengths.push(
      'Avoided stacked compound and leading interrogation questions across all turns (D3).'
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Completed a full multi-turn clinical role-play rehearsal ready for targeted Calgary-Cambridge refinement.'
    );
  }

  const upgradeActions: string[] = [];
  if (telemetry.unexplainedJargonMatches.length > 0) {
    upgradeActions.push(
      `Translate unexplained terms (${telemetry.unexplainedJargonMatches.slice(0, 3).join(', ')}) using plain patient phrasing or "which means...".`
    );
  }
  if (telemetry.compoundOrLeadingQuestions.length > 0) {
    upgradeActions.push(
      'Split stacked multi-part questions into one focused open stem, pause for the patient’s answer, and then follow up (D3).'
    );
  }
  if (telemetry.chunkAndCheckCount === 0) {
    upgradeActions.push(
      'Close every explanation chunk with a check-in or teach-back ("How does that sound so far?" or "Could you walk me through your first step at home?").'
    );
  }
  if (telemetry.authoritarianImperativeMatches.length > 0) {
    upgradeActions.push(
      'Replace bare commands ("You must...") with autonomy-respecting graded modals ("How would you feel about trying...").'
    );
  }
  if (telemetry.voiceRecordedCount === 0) {
    upgradeActions.push(
      'Re-run at least one turn with live microphone capture to unlock Intelligibility above 4/6 and test AHPRA 360+ voice readiness.'
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Listen to the Grade B+/A Clinician Model turns below and shadow the calm, unhurried intonation for 360+ AHPRA consistency.'
    );
  }

  return {
    profession: card.profession,
    criteriaScores: enforced.criteriaScores,
    criteriaNotes,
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
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
    evaluatedBy: 'deterministic_rubric',
  };
}
