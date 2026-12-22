import {
  mapOetScoreToGrade,
  mapWritingCriteriaToOetScaledScore,
} from './score-math.ts';
import type {
  OetBlindCalibrationAnchorScript,
  OetBlindCalibrationCriterionDelta,
  OetBlindCalibrationEvaluation,
  OetBodyLengthStatus,
  OetCaseNoteTriageBulletFeedback,
  OetCaseNoteTriageDecision,
  OetCaseNoteTriageEvaluation,
  OetClinicalGrammarSlipMatch,
  OetErrorGenomeId,
  OetLetterBodyExtraction,
  OetProfessionWritingCasePacket,
  OetRedlineDefectTag,
  OetRedlineEmbeddedDefect,
  OetRedlineSurgeryChallenge,
  OetRedlineSurgeryEvaluation,
  OetUnsafeAbbreviationMatch,
  OetWritingCriteriaNotes,
  OetWritingCriteriaScores,
  OetWritingCriterionId,
  OetWritingDraftScan,
  OetWritingEvaluationResult,
} from '../../types/oet.ts';

/**
 * Pure, zero-corpus, client-safe OET 2.0 Writing Case-Note Triage & Clinical
 * Letter Evaluator. Implements official OET body-word counting, Paragraph-1
 * Purpose front-loading detection, distractor-dumping checks, chronological
 * diary detection, lay-letter jargon linting, Joint Commission unsafe
 * pharmacology orthography scanning, and non-compensatory 6-criterion ceilings.
 */

const SALUTATION_LINE_RE = /^Dear\b/i;
const REFERENCE_LINE_RE = /^Re\s*:/i;
const DEMOGRAPHIC_CONTINUATION_RE =
  /^(?:DOB|Date\s+of\s+Birth|Age|Hospital\s+No\.?|MRN|NHS\s+No\.?|UR\s+No\.?)\s*:/i;
const SIGN_OFF_LINE_RE =
  /^(?:Yours\s+sincerely|Yours\s+faithfully|Kind\s+regards|Warm\s+regards|Best\s+regards|With\s+kind\s+regards|Sincerely\s*,?)\b/i;

const PURPOSE_OPENING_CUE_RE =
  /\b(writing to (?:refer|request|update|inform|provide|discharge|transfer|hand over|follow up|advise|confirm|summarise|summarize|share|outline|arrange)|thank you for (?:seeing|reviewing|assessing|accepting|continuing|taking over|caring for|supporting)|am referring|is being (?:transferred|discharged|referred)|requires? urgent|requesting urgent|pleased to discharge|being discharged (?:home|into your care|today)|discharged into your care|following (?:your|his|her|their) (?:recent |hospital )?(?:discharge|admission|visit|emergency|stay|consultation)|provide (?:an |this )?(?:update|summary|home-care|advice|guidance|discharge)|outline (?:clear |safe |home )|support you (?:in caring|at home)|help you manage|ongoing (?:care|management|rehabilitation|monitoring|nursing)|urgent (?:assessment|evaluation|review|transfer|admission|stabilisation|stabilization|management))\b/i;

const CHRONOLOGICAL_DIARY_OPENING_RE =
  /^(?:On\s+(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\s*[-–:]|Visit\s*\d+\s*:|Day\s*\d+\s*:|Date\s*:)/i;

const RAW_BULLET_LINE_RE = /^\s*(?:[-*•▪◦]|\d+[.)])\s+/;

const UNIVERSAL_LAY_FORBIDDEN_JARGON = [
  'myocardial infarction',
  'hypertension',
  'dyspnoea',
  'dyspnea',
  'analgesia',
  'ambulate',
  'erythema',
  'pyrexia',
  'tachycardia',
  'hypoxia',
  'bronchospasm',
  'antipyretic',
  'prn',
  'b.d.',
  't.d.s.',
  'q.d.s.',
  'q.d.',
] as const;

const AUTHORITARIAN_IMPERATIVE_RE =
  /\b(?:you must|do not fail to|never fail to|you have to stop|stop eating|strictly obey|you are ordered to|you are forbidden to)\b/gi;

const INFORMAL_REGISTER_RE =
  /\b(?:don't|can't|won't|it's|i'm|didn't|couldn't|wouldn't|shouldn't|isn't|aren't|haven't|hasn't|we're|they're|he's|she's|hi there|hey|cheers|gonna|wanna|lots of|pretty much|super bad)\b/gi;

const JUDGMENTAL_LABEL_RE =
  /\b(?:non-compliant\s+(?:alcoholic|diabetic|patient)|complains\s+bitterly|difficult\s+patient|refuses\s+to\s+obey|drug\s+seeker|lazy\s+patient|stubborn\s+patient)\b/gi;

const BUREAUCRATIC_CALQUE_RE =
  /\b(?:kindly\s+do\s+the\s+needful|do\s+the\s+needful|for\s+the\s+same|revert\s+back|humbly\s+request(?:ing)?|respected\s+sir|respected\s+madam)\b/gi;

const SUBJECTIVE_ADJECTIVE_RE =
  /\b(?:pleasant\s+(?:gentleman|lady|woman|man|patient)|lovely\s+(?:gentleman|lady|woman|man|patient)|charming\s+(?:gentleman|lady|woman|man|patient))\b/gi;

const THIRD_PERSON_RECIPIENT_TRAP_RE =
  /\b(?:(?:his|her|their)\s+(?:own\s+)?(?:gp|family\s+doctor|general\s+practitioner|own\s+doctor|hospice\s+nurse|community\s+nurse)|started\s+by\s+(?:his|her|their)\s+(?:gp|doctor)|prescribed\s+by\s+(?:his|her|their)\s+(?:gp|doctor))\b/gi;

const SUBORDINATION_RE =
  /\b(?:although|whereas|while|because|unless|despite|however|therefore|consequently|nevertheless|furthermore|additionally|which|whose|who|following|prior to|given that|in view of)\b/gi;

const VALID_CLINICAL_SHORT_TOKENS = new Set([
  'a',
  'i',
  'dr',
  'mr',
  'ms',
  'mrs',
  're',
  'gp',
  'ed',
  'er',
  'bp',
  'hr',
  'rr',
  'iv',
  'im',
  'po',
  'sc',
  'ot',
  'pt',
  'rn',
  'en',
  'ct',
  'us',
  'uk',
  'mg',
  'ml',
  'kg',
  'dl',
  'mm',
  'cm',
  'hr',
  'hb',
  'pe',
  'gi',
  'hf',
  'af',
  'mi',
  'tb',
  'ra',
  'oa',
  'ph',
  'o2',
  'co2',
  'hdu',
  'icu',
  'ccu',
  'pci',
  'ecg',
  'ekg',
  'mri',
  'abg',
  'vbg',
  'cbc',
  'fbc',
  'inr',
  'crp',
  'esr',
  'alt',
  'ast',
  'alp',
  'ggt',
  'tsh',
  'ft4',
  'ft3',
  'ckd',
  'aki',
  'uti',
  'dvt',
  'tia',
  'cva',
  'peg',
  'acs',
  'bmi',
  'wcc',
  'wbc',
  'anc',
  'ida',
  'ibd',
  'ibs',
  'ics',
  'copd',
  'gord',
  'gerd',
  'nyha',
  'saba',
  'laba',
  'mcg',
  'mmhg',
  'bpm',
  'spo2',
  'hba1c',
  'egfr',
  'lfts',
  'nsaids',
  'nsaid',
  'nstemi',
  'stemi',
  'dob',
  'mrn',
  'nhs',
  'vic',
  'nsw',
  'qld',
  'prn',
  'bd',
  'tds',
  'qds',
  'od',
  'qd',
  'qod',
]);

const KEYBOARD_SMASH_RE =
  /(qwerty|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|sdfd|fdsa|vcxz)/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed
    .split(/\s+/)
    .filter((tok) => /[a-zA-Z0-9]/.test(tok)).length;
}

function classifyBodyLengthStatus(bodyWordCount: number): OetBodyLengthStatus {
  if (bodyWordCount === 0) return 'empty';
  if (bodyWordCount < 120) return 'severely_under';
  if (bodyWordCount < 160) return 'under_target';
  if (bodyWordCount >= 180 && bodyWordCount <= 200) return 'optimal';
  if (bodyWordCount >= 160 && bodyWordCount <= 220) return 'acceptable';
  if (bodyWordCount <= 250) return 'over_target';
  return 'severely_over';
}

function isPlausibleClinicalWordToken(rawToken: string): boolean {
  const cleaned = rawToken
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[^a-zA-Z0-9%.<>]+|[^a-zA-Z0-9%°]+$/g, '')
    .trim();
  if (!cleaned) return false;

  // Numeric vitals, dosages, labs, dates, ranges (e.g., 145/90, 38.5°C, 3b, 500mg, 12/04/2026)
  if (/\d/.test(cleaned) && /^[a-zA-Z0-9.,:/\-+<>%°()]+$/.test(cleaned)) {
    return true;
  }

  const alpha = cleaned.toLowerCase().replace(/[^a-z]/g, '');
  if (!alpha) return false;
  if (VALID_CLINICAL_SHORT_TOKENS.has(alpha)) return true;
  if (alpha.length === 1 || alpha.length > 30) return false;
  if (/([a-z])\1\1/.test(alpha)) return false;
  if (KEYBOARD_SMASH_RE.test(alpha)) return false;
  if (!/[aeiouy]/.test(alpha)) return false;
  if (/[bcdfghjklmnpqrstvwxz]{7,}/.test(alpha)) return false;
  return true;
}

/**
 * Strips top recipient address, date, Dear salutation, Re: reference header,
 * and bottom Yours sincerely / Yours faithfully sign-off block per official
 * OET Writing body-word counting rules.
 */
export function extractOetLetterBody(draftText: string): OetLetterBodyExtraction {
  const normalized = draftText.replace(/\r\n/g, '\n').trim();
  const totalRawWordCount = countTokens(normalized);

  if (!normalized) {
    return {
      bodyText: '',
      bodyParagraphs: [],
      bodyWordCount: 0,
      totalRawWordCount: 0,
      hasSalutation: false,
      hasReferenceLine: false,
      hasSignOff: false,
      lengthStatus: 'empty',
    };
  }

  const lines = normalized.split('\n');
  const maxHeaderScanIdx = Math.min(lines.length, 18);

  let salutationIdx = -1;
  let reLineIdx = -1;

  for (let i = 0; i < maxHeaderScanIdx; i += 1) {
    const trimmed = (lines[i] ?? '').trim();
    if (!trimmed) continue;
    if (salutationIdx === -1 && SALUTATION_LINE_RE.test(trimmed)) {
      salutationIdx = i;
    } else if (reLineIdx === -1 && REFERENCE_LINE_RE.test(trimmed)) {
      reLineIdx = i;
    }
  }

  const hasSalutation = salutationIdx !== -1;
  const hasReferenceLine = reLineIdx !== -1;

  let bodyStartIdx = 0;
  if (hasSalutation || hasReferenceLine) {
    bodyStartIdx = Math.max(salutationIdx, reLineIdx) + 1;
    // Skip blank lines and any immediate DOB / Age continuation right after Re:
    while (bodyStartIdx < lines.length) {
      const candidate = (lines[bodyStartIdx] ?? '').trim();
      if (!candidate) {
        bodyStartIdx += 1;
        continue;
      }
      if (
        DEMOGRAPHIC_CONTINUATION_RE.test(candidate) &&
        countTokens(candidate) <= 8
      ) {
        bodyStartIdx += 1;
        continue;
      }
      break;
    }
  }

  // Locate sign-off block from the end (searching last 12 lines after bodyStartIdx)
  let signOffIdx = -1;
  const minSignOffSearchIdx = Math.max(bodyStartIdx, lines.length - 12);
  for (let i = minSignOffSearchIdx; i < lines.length; i += 1) {
    const trimmed = (lines[i] ?? '').trim();
    if (SIGN_OFF_LINE_RE.test(trimmed)) {
      signOffIdx = i;
      break;
    }
  }

  const hasSignOff = signOffIdx !== -1;
  const bodyEndIdx = hasSignOff ? signOffIdx : lines.length;
  const bodySlice = lines.slice(bodyStartIdx, bodyEndIdx).join('\n').trim();

  if (!bodySlice) {
    return {
      bodyText: '',
      bodyParagraphs: [],
      bodyWordCount: 0,
      totalRawWordCount,
      hasSalutation,
      hasReferenceLine,
      hasSignOff,
      lengthStatus: 'empty',
    };
  }

  // Split paragraphs cleanly whether separated by blank lines or single newlines
  let rawParagraphs = bodySlice
    .split(/\n\s*\n+/)
    .map((chunk) =>
      chunk
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .join(' ')
    )
    .filter((p) => p.length > 0);

  if (rawParagraphs.length === 1 && bodySlice.includes('\n')) {
    const lineChunks = bodySlice
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const completeSentenceLines = lineChunks.filter((line) =>
      /[.?!]$/.test(line)
    ).length;
    if (lineChunks.length >= 2 && completeSentenceLines >= 2) {
      rawParagraphs = lineChunks;
    }
  }

  const bodyText = rawParagraphs.join('\n\n');
  const bodyWordCount = countTokens(bodyText);

  return {
    bodyText,
    bodyParagraphs: rawParagraphs,
    bodyWordCount,
    totalRawWordCount,
    hasSalutation,
    hasReferenceLine,
    hasSignOff,
    lengthStatus: classifyBodyLengthStatus(bodyWordCount),
  };
}

/**
 * Counts official OET Writing body words only (excluding recipient address,
 * date, salutation, Re: patient reference header, and sign-off).
 */
export function countOetLetterBodyWords(draftText: string): number {
  return extractOetLetterBody(draftText).bodyWordCount;
}

/**
 * Evaluates the learner's Keep / Synthesize / Omit case-note triage decisions
 * during the 5-minute reading phase.
 */
export function evaluateOetCaseNoteTriage(
  packet: OetProfessionWritingCasePacket,
  decisions: Record<string, OetCaseNoteTriageDecision | undefined>
): OetCaseNoteTriageEvaluation {
  let correctCount = 0;
  const missedEssentialIds: string[] = [];
  const dumpedDistractorIds: string[] = [];
  const bulletFeedback: OetCaseNoteTriageBulletFeedback[] = [];

  for (const bullet of packet.caseNotes) {
    const selected = decisions[bullet.id] ?? null;
    const isCorrect = selected === bullet.expectedDecision;
    if (isCorrect) {
      correctCount += 1;
    }
    if (bullet.expectedDecision === 'keep' && selected === 'omit') {
      missedEssentialIds.push(bullet.id);
    }
    if (bullet.expectedDecision === 'omit' && selected === 'keep') {
      dumpedDistractorIds.push(bullet.id);
    }
    bulletFeedback.push({
      bulletId: bullet.id,
      sectionHeading: bullet.sectionHeading,
      rawNoteText: bullet.rawNoteText,
      expectedDecision: bullet.expectedDecision,
      selectedDecision: selected,
      isCorrect,
      triageRationale: bullet.triageRationale,
    });
  }

  const totalBullets = packet.caseNotes.length;
  const accuracyPct =
    totalBullets > 0 ? Math.round((correctCount / totalBullets) * 100) : 0;

  return {
    correctCount,
    totalBullets,
    accuracyPct,
    missedEssentialIds,
    dumpedDistractorIds,
    bulletFeedback,
  };
}

function matchesKeywordInText(lowerHaystack: string, keyword: string): boolean {
  const normKey = keyword.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normKey) return false;
  if (normKey.length <= 3 && /^[a-z0-9]+$/i.test(normKey)) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(normKey)}(?![a-z0-9])`, 'i');
    return re.test(lowerHaystack);
  }
  return lowerHaystack.includes(normKey);
}

function scanUnsafePharmacologyAndSI(text: string): OetUnsafeAbbreviationMatch[] {
  const matches: OetUnsafeAbbreviationMatch[] = [];
  const seen = new Set<string>();

  const addMatch = (
    matchedText: string,
    category: OetUnsafeAbbreviationMatch['category'],
    safeReplacementHint: string
  ) => {
    const clean = matchedText.trim();
    const key = `${category}::${clean.toLowerCase()}`;
    if (!clean || seen.has(key)) return;
    seen.add(key);
    matches.push({ matchedText: clean, category, safeReplacementHint });
  };

  // 1. Trailing zero medication dosages (e.g., 5.0 mg, 10.0 mL — excludes lab mmol/L precision)
  const trailingZeroRe =
    /\b\d+\.0+\s*(?:mg|mcg|micrograms?|g|ml|mL|units?|IU)\b/gi;
  for (const m of text.matchAll(trailingZeroRe)) {
    addMatch(
      m[0],
      'trailing_zero_dose',
      'Remove the trailing zero (e.g., write "5 mg" instead of "5.0 mg") to prevent tenfold dosing errors.'
    );
  }

  // 2. Naked leading decimals (e.g., .5 mg, .25 mL)
  const leadingDecimalRe =
    /(?<![0-9])\.\d+\s*(?:mg|mcg|micrograms?|g|ml|mL|L|units?|mmol|kg)\b/gi;
  for (const m of text.matchAll(leadingDecimalRe)) {
    addMatch(
      m[0],
      'naked_leading_decimal',
      'Include a leading zero (e.g., write "0.5 mg" instead of ".5 mg") so the decimal point is never overlooked.'
    );
  }

  // 3. Unsafe Latin frequency abbreviations (q.d., qd, q.o.d., qod, o.d., h.s.)
  const unsafeLatinRe =
    /(?<![a-zA-Z])(?:q\.d\.|q\.o\.d\.|qod|qd|o\.d\.|h\.s\.)(?![a-zA-Z])/gi;
  for (const m of text.matchAll(unsafeLatinRe)) {
    addMatch(
      m[0],
      'unsafe_latin_frequency',
      'Write full English frequencies ("once daily", "every other day", "at bedtime") instead of error-prone Latin abbreviations.'
    );
  }

  // 4. Unsafe "u" / "u." for insulin/drug units after a numeral (excludes lab U/L ratios)
  const unsafeUnitRe = /\b\d+(?:\.\d+)?\s*u\.?(?![a-zA-Z0-9/])/gi;
  for (const m of text.matchAll(unsafeUnitRe)) {
    addMatch(
      m[0],
      'unsafe_unit_abbrev',
      'Write "units" in full rather than "u" or "U", which can be misread as a zero or four.'
    );
  }

  // 5. Cramped SI number-unit concatenation (e.g., 500mg, 20mL, 120mmHg)
  const crampedSiRe =
    /\b\d+(?:\.\d+)?(?:mg|mcg|mmol|mL|ml|kg|mmHg|bpm)(?![a-zA-Z])/g;
  for (const m of text.matchAll(crampedSiRe)) {
    addMatch(
      m[0],
      'cramped_si_unit',
      'Insert a space between the numeral and SI unit (e.g., "500 mg", "20 mL", "120 mmHg").'
    );
  }

  return matches;
}

function scanClinicalGrammarSlips(text: string): OetClinicalGrammarSlipMatch[] {
  const matches: OetClinicalGrammarSlipMatch[] = [];
  const seen = new Set<string>();

  const rules: Array<{
    category: OetClinicalGrammarSlipMatch['category'];
    re: RegExp;
    fixHint: string;
  }> = [
    {
      category: 'clinical_timeline_tense',
      re: /\b(?:is|are|was|were)\s+having\s+[a-z\s-]{2,35}\bsince\b/gi,
      fixHint:
        'Use Present Perfect ("has had ... since/for") rather than continuous aspect for ongoing clinical symptoms.',
    },
    {
      category: 'clinical_timeline_tense',
      re: /\b(?:has|have)\s+been\s+(?:admitted|discharged|diagnosed|operated|transferred|seen|reviewed)\s+(?:yesterday|last\s+(?:week|month|year|night|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|on\s+\d{1,2}|in\s+(?:19|20)\d{2})\b/gi,
      fixHint:
        'Use Past Simple ("was admitted yesterday") with finished past date or time markers.',
    },
    {
      category: 'clinical_timeline_tense',
      re: /\b(?:was|were)\s+diagnosed\s+since\b|\bsince\s+(?:\d+|two|three|four|five|six|seven|eight|nine|ten|several|many)\s+(?:years|months|weeks|days)\b(?!\s+ago\b)/gi,
      fixHint:
        'Pair "for" with a duration ("for two years") and "since" only with a fixed starting date.',
    },
    {
      category: 'double_conjunction',
      re: /\b(?:although|though|even though)\b[^.?!;]{3,140}?,\s*\b(?:but|yet)\b/gi,
      fixHint:
        'Drop "but/yet" after "although/though" — one subordinator links both clinical clauses.',
    },
    {
      category: 'double_conjunction',
      re: /\b(?:because|since)\b[^.?!;]{3,140}?,\s*\b(?:therefore|so)\b/gi,
      fixHint:
        'Use either "because/since" or "therefore/so", never both in the same sentence.',
    },
    {
      category: 'verb_preposition_valency',
      re: /\bdiscuss(?:es|ed|ing)?\s+about\b|\b(?<!is\s)(?<!are\s)(?<!was\s)(?<!were\s)compris(?:e|es|ed|ing)\s+of\b|\bemphasi[sz](?:e|es|ed|ing)\s+on\b|\bcop(?:e|es|ed|ing)\s+up\s+with\b|\breturn(?:s|ed|ing)?\s+back\b/gi,
      fixHint:
        'Remove the redundant preposition (e.g., "discuss [topic]", "comprise [components]", "cope with").',
    },
  ];

  for (const rule of rules) {
    for (const m of text.matchAll(rule.re)) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      const key = `${rule.category}::${clean.toLowerCase()}`;
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      matches.push({
        matchedText: clean,
        category: rule.category,
        fixHint: rule.fixHint,
      });
    }
  }

  return matches;
}

/**
 * Runs live deterministic diagnostics on an OET clinical letter draft against
 * the active profession case packet.
 */
export function scanOetClinicalLetterDraft(
  packet: OetProfessionWritingCasePacket,
  draftText: string
): OetWritingDraftScan {
  const extraction = extractOetLetterBody(draftText);
  const bodyTokens = extraction.bodyText
    ? extraction.bodyText.split(/\s+/).filter((t) => /[a-zA-Z0-9]/.test(t))
    : [];

  let validBodyWordCount = 0;
  let gibberishWordCount = 0;
  for (const tok of bodyTokens) {
    if (isPlausibleClinicalWordToken(tok)) {
      validBodyWordCount += 1;
    } else {
      gibberishWordCount += 1;
    }
  }

  const isNonAttemptOrGibberish =
    extraction.bodyWordCount === 0 ||
    validBodyWordCount < 25 ||
    (extraction.bodyWordCount > 0 &&
      validBodyWordCount / extraction.bodyWordCount < 0.5);

  // Paragraph 1 Purpose Front-Loading Check (EG-OET-03)
  const firstParagraph = (extraction.bodyParagraphs[0] ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const hasPurposeOpeningCue = PURPOSE_OPENING_CUE_RE.test(firstParagraph);
  const matchedPurposeKeywords = packet.expectedPurposeVerbsAndKeywords.filter(
    (kw) => matchesKeywordInText(firstParagraph, kw)
  );
  const buriedOrMissingPurpose =
    extraction.bodyWordCount > 0 &&
    (!hasPurposeOpeningCue || matchedPurposeKeywords.length === 0);

  // Content Recall vs. Distractor Dumping (EG-OET-02)
  const lowerBody = extraction.bodyText.toLowerCase().replace(/\s+/g, ' ');
  const essentialBullets = packet.caseNotes.filter(
    (b) => b.expectedDecision === 'keep' || b.expectedDecision === 'synthesize'
  );
  const omitBullets = packet.caseNotes.filter(
    (b) => b.expectedDecision === 'omit'
  );

  let essentialCoveredCount = 0;
  const missingEssentialBulletIds: string[] = [];
  for (const bullet of essentialBullets) {
    const matched = bullet.clinicalKeywords.some((kw) =>
      matchesKeywordInText(lowerBody, kw)
    );
    if (matched) {
      essentialCoveredCount += 1;
    } else {
      missingEssentialBulletIds.push(bullet.id);
    }
  }

  const essentialTotalCount = essentialBullets.length;
  const essentialCoverageRatio =
    essentialTotalCount > 0 ? essentialCoveredCount / essentialTotalCount : 1;

  const dumpedDistractorBulletIds: string[] = [];
  const dumpedDistractorLabels: string[] = [];
  for (const bullet of omitBullets) {
    const dumped = bullet.clinicalKeywords.some((kw) =>
      matchesKeywordInText(lowerBody, kw)
    );
    if (dumped) {
      dumpedDistractorBulletIds.push(bullet.id);
      dumpedDistractorLabels.push(
        `${bullet.sectionHeading}: ${bullet.rawNoteText.slice(0, 68)}`
      );
    }
  }

  // Chronological Diary Trap & Raw Bullet Copying Check
  const bodyLinesRaw = draftText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const rawBulletLines = bodyLinesRaw.filter((line) =>
    RAW_BULLET_LINE_RE.test(line)
  );
  const hasRawBulletCopying = rawBulletLines.length >= 3;

  const bodySentences = extraction.bodyText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
  const chronologicalDiarySentenceCount = bodySentences.filter((s) =>
    CHRONOLOGICAL_DIARY_OPENING_RE.test(s)
  ).length;
  const hasChronologicalDiaryTrap = chronologicalDiarySentenceCount >= 3;

  // Recipient Register & Lay-Translation Linter (EG-OET-01 & EG-OET-04)
  const layJargonMatches: string[] = [];
  const authoritarianImperativeMatches: string[] = [];
  const informalRegisterMatches: string[] = [];
  const judgmentalLabelMatches: string[] = [];
  const bureaucraticCalqueMatches: string[] = [];
  const subjectiveAdjectiveMatches: string[] = [];
  const thirdPersonRecipientAwarenessMatches: string[] = [];

  for (const m of draftText.matchAll(BUREAUCRATIC_CALQUE_RE)) {
    const clean = m[0].replace(/\s+/g, ' ').trim();
    if (
      clean &&
      !bureaucraticCalqueMatches.some(
        (existing) => existing.toLowerCase() === clean.toLowerCase()
      )
    ) {
      bureaucraticCalqueMatches.push(clean);
    }
  }

  for (const m of extraction.bodyText.matchAll(SUBJECTIVE_ADJECTIVE_RE)) {
    const clean = m[0].replace(/\s+/g, ' ').trim();
    if (
      clean &&
      !subjectiveAdjectiveMatches.some(
        (existing) => existing.toLowerCase() === clean.toLowerCase()
      )
    ) {
      subjectiveAdjectiveMatches.push(clean);
    }
  }

  if (packet.recipientAudience === 'known_clinician') {
    for (const m of extraction.bodyText.matchAll(
      THIRD_PERSON_RECIPIENT_TRAP_RE
    )) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (
        clean &&
        !thirdPersonRecipientAwarenessMatches.some(
          (existing) => existing.toLowerCase() === clean.toLowerCase()
        )
      ) {
        thirdPersonRecipientAwarenessMatches.push(clean);
      }
    }
  }

  if (packet.recipientAudience === 'lay_patient_or_carer') {
    const jargonWatchlist = Array.from(
      new Set([
        ...(packet.forbiddenJargonForLayLetter ?? []),
        ...UNIVERSAL_LAY_FORBIDDEN_JARGON,
      ])
    );
    for (const term of jargonWatchlist) {
      const cleanTerm = term.trim();
      if (!cleanTerm) continue;
      const re = new RegExp(
        `(?<![a-zA-Z])${escapeRegExp(cleanTerm)}(?![a-zA-Z])`,
        'i'
      );
      if (re.test(extraction.bodyText)) {
        layJargonMatches.push(cleanTerm);
      }
    }

    for (const m of extraction.bodyText.matchAll(AUTHORITARIAN_IMPERATIVE_RE)) {
      const clean = m[0].trim();
      if (!authoritarianImperativeMatches.includes(clean)) {
        authoritarianImperativeMatches.push(clean);
      }
    }
  } else {
    for (const m of extraction.bodyText.matchAll(INFORMAL_REGISTER_RE)) {
      const clean = m[0].trim();
      if (!informalRegisterMatches.includes(clean)) {
        informalRegisterMatches.push(clean);
      }
    }
    for (const m of extraction.bodyText.matchAll(JUDGMENTAL_LABEL_RE)) {
      const clean = m[0].trim();
      if (!judgmentalLabelMatches.includes(clean)) {
        judgmentalLabelMatches.push(clean);
      }
    }
  }

  // Pharmacology, SI Units & Clinical Timeline Grammar Linters
  const unsafeAbbreviationMatches = scanUnsafePharmacologyAndSI(
    extraction.bodyText
  );
  const clinicalGrammarSlips = scanClinicalGrammarSlips(extraction.bodyText);

  // Live pre-flight warnings for editor HUD
  const liveWarnings: string[] = [];
  if (extraction.bodyWordCount > 0) {
    if (buriedOrMissingPurpose) {
      liveWarnings.push(
        'Paragraph 1 purpose unclear: open Sentence 1 with the exact clinical action, patient name, and primary reason to avoid the 340 (C+) ceiling.'
      );
    }
    if (dumpedDistractorBulletIds.length > 0) {
      liveWarnings.push(
        `${dumpedDistractorBulletIds.length} omitted distractor case note${dumpedDistractorBulletIds.length === 1 ? '' : 's'} detected in draft — trim non-actionable details.`
      );
    }
    if (hasChronologicalDiaryTrap) {
      liveWarnings.push(
        'Chronological date-diary pattern detected — group notes thematically by clinical problem rather than listing raw visit dates.'
      );
    }
    if (hasRawBulletCopying) {
      liveWarnings.push(
        'Raw bullet-point copying detected — synthesize case notes into cohesive clinical prose paragraphs.'
      );
    }
    if (layJargonMatches.length > 0) {
      liveWarnings.push(
        `Biomedical jargon in lay letter (${layJargonMatches.slice(0, 3).join(', ')}): translate into warm, plain patient language.`
      );
    }
    if (authoritarianImperativeMatches.length > 0) {
      liveWarnings.push(
        `Authoritarian wording detected (${authoritarianImperativeMatches.slice(0, 2).join(', ')}): soften to supportive collaborative guidance.`
      );
    }
    if (informalRegisterMatches.length > 0) {
      liveWarnings.push(
        `Informal register detected (${informalRegisterMatches.slice(0, 3).join(', ')}): expand contractions and maintain formal clinical tone.`
      );
    }
    if (bureaucraticCalqueMatches.length > 0) {
      liveWarnings.push(
        `Bureaucratic calque detected (${bureaucraticCalqueMatches.slice(0, 3).join(', ')}): replace archaic phrasing with crisp international clinical English (e.g., "Please review..." or "I would appreciate your assessment").`
      );
    }
    if (subjectiveAdjectiveMatches.length > 0) {
      liveWarnings.push(
        `Avoid subjective personality labels like 'pleasant' in clinical referrals (${subjectiveAdjectiveMatches.slice(0, 2).join(', ')}): keep patient descriptions strictly objective and clinical.`
      );
    }
    if (thirdPersonRecipientAwarenessMatches.length > 0) {
      liveWarnings.push(
        `Recipient Awareness Trap (${thirdPersonRecipientAwarenessMatches.slice(0, 2).join(', ')}): You are writing directly to this clinician — use 'you / your practice' rather than third-person 'his/her GP'.`
      );
    }
    if (unsafeAbbreviationMatches.length > 0) {
      liveWarnings.push(
        `Unsafe medication/SI style (${unsafeAbbreviationMatches
          .slice(0, 2)
          .map((m) => m.matchedText)
          .join(', ')}): ${unsafeAbbreviationMatches[0]!.safeReplacementHint}`
      );
    }
    if (clinicalGrammarSlips.length > 0) {
      liveWarnings.push(
        `Clinical timeline/grammar slip ("${clinicalGrammarSlips[0]!.matchedText}"): ${clinicalGrammarSlips[0]!.fixHint}`
      );
    }
  }

  return {
    extraction,
    validBodyWordCount,
    gibberishWordCount,
    isNonAttemptOrGibberish,
    buriedOrMissingPurpose,
    matchedPurposeKeywords,
    hasPurposeOpeningCue,
    essentialTotalCount,
    essentialCoveredCount,
    essentialCoverageRatio,
    missingEssentialBulletIds,
    dumpedDistractorBulletIds,
    dumpedDistractorLabels,
    chronologicalDiarySentenceCount,
    hasChronologicalDiaryTrap,
    hasRawBulletCopying,
    layJargonMatches,
    authoritarianImperativeMatches,
    informalRegisterMatches,
    judgmentalLabelMatches,
    bureaucraticCalqueMatches,
    subjectiveAdjectiveMatches,
    thirdPersonRecipientAwarenessMatches,
    unsafeAbbreviationMatches,
    clinicalGrammarSlips,
    liveWarnings,
  };
}

function clampCriterionInt(raw: number, max: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(max, Math.max(0, Math.round(raw)));
}

/**
 * Enforces official OET Writing non-compensatory bounds across all 6 criteria
 * (Purpose 0..3 + five 0..7 criteria), computes 0–500 scaled score & grade,
 * and collects deduplicated Error-Genome tags.
 */
export function enforceOetWritingCeilings(params: {
  packet: OetProfessionWritingCasePacket;
  rawScores: OetWritingCriteriaScores;
  scan: OetWritingDraftScan;
  passScaledScore?: number;
}): {
  criteriaScores: OetWritingCriteriaScores;
  rawTotalOutOf38: number;
  scaledScore: number;
  grade: OetWritingEvaluationResult['grade'];
  passed: boolean;
  nmc300Ready: boolean;
  gmcAhpra350Ready: boolean;
  ceilingAlerts: string[];
  triggeredErrorGenomeIds: OetErrorGenomeId[];
} {
  const { packet, rawScores, scan, passScaledScore = 350 } = params;
  const triggered = new Set<OetErrorGenomeId>();
  const ceilingAlerts: string[] = [];

  if (scan.isNonAttemptOrGibberish || scan.validBodyWordCount < 25) {
    triggered.add('eg_oet_03_buried_letter_purpose');
    return {
      criteriaScores: {
        purpose: 0,
        content: 0,
        conciseness_clarity: 0,
        genre_style: 0,
        organisation_layout: 0,
        language: 0,
      },
      rawTotalOutOf38: 0,
      scaledScore: 0,
      grade: 'E',
      passed: false,
      nmc300Ready: false,
      gmcAhpra350Ready: false,
      ceilingAlerts: [
        'Non-assessable submission (Grade E · 0/500): write at least 180–200 original clinical body words addressing the Writing Task box.',
      ],
      triggeredErrorGenomeIds: Array.from(triggered),
    };
  }

  let purpose = clampCriterionInt(rawScores.purpose, 3);
  let content = clampCriterionInt(rawScores.content, 7);
  let conciseness_clarity = clampCriterionInt(rawScores.conciseness_clarity, 7);
  let genre_style = clampCriterionInt(rawScores.genre_style, 7);
  let organisation_layout = clampCriterionInt(rawScores.organisation_layout, 7);
  let language = clampCriterionInt(rawScores.language, 7);

  // Ceiling 1: Severely under-length (< 80 body words) or copied raw bullet list
  if (scan.hasRawBulletCopying || scan.extraction.bodyWordCount < 80) {
    content = Math.min(content, 3);
    organisation_layout = Math.min(organisation_layout, 3);
    purpose = Math.min(purpose, 1);
    triggered.add('eg_oet_02_chronological_case_dump');
    ceilingAlerts.push(
      scan.hasRawBulletCopying
        ? 'Raw case-note bullet list detected: Content (<= 3/7), Organisation (<= 3/7), and Purpose (<= 1/3) are capped. Convert notes into cohesive clinical paragraphs.'
        : `Severely under-length body (${scan.extraction.bodyWordCount} words vs. 180–200 target): Content (<= 3/7), Organisation (<= 3/7), and Purpose (<= 1/3) are capped.`
    );
  } else if (scan.extraction.bodyWordCount < 140) {
    content = Math.min(content, 4);
    ceilingAlerts.push(
      `Under-length letter body (${scan.extraction.bodyWordCount} body words): Content is capped at 4/7 until key clinical facts reach the 180–200 body-word window.`
    );
  }

  // Ceiling 2: Non-compensatory Paragraph-1 Purpose Gate (<= 1/3 -> 340 C+ max!)
  if (scan.buriedOrMissingPurpose) {
    purpose = Math.min(purpose, 1);
    triggered.add('eg_oet_03_buried_letter_purpose');
    ceilingAlerts.push(
      'Official OET 340 (Grade C+) Purpose Ceiling triggered: Paragraph 1 does not immediately state the clinical action and primary diagnosis/reason. Front-load purpose in Sentence 1.'
    );
  }

  // Ceiling 3: Distractor Dumping or Bloated Body (> 245 words)
  if (
    scan.dumpedDistractorBulletIds.length >= 2 ||
    scan.extraction.bodyWordCount > 245
  ) {
    conciseness_clarity = Math.min(conciseness_clarity, 4);
    triggered.add('eg_oet_02_chronological_case_dump');
    ceilingAlerts.push(
      scan.dumpedDistractorBulletIds.length >= 2
        ? `Distractor dumping detected (${scan.dumpedDistractorBulletIds.length} omitted case notes included): Conciseness & Clarity capped at 4/7.`
        : `Bloated body word count (${scan.extraction.bodyWordCount} body words > 245 limit): Conciseness & Clarity capped at 4/7.`
    );
  } else if (scan.dumpedDistractorBulletIds.length === 1) {
    conciseness_clarity = Math.min(conciseness_clarity, 5);
    triggered.add('eg_oet_02_chronological_case_dump');
  }

  // Ceiling 4: Chronological Diary Structure Trap
  if (scan.hasChronologicalDiaryTrap) {
    organisation_layout = Math.min(organisation_layout, 4);
    triggered.add('eg_oet_02_chronological_case_dump');
    ceilingAlerts.push(
      `Chronological date-diary structure (${scan.chronologicalDiarySentenceCount} date-led sentences): Organisation & Layout capped at 4/7. Group clinically by problem instead of visit sequence.`
    );
  }

  // Ceiling 5: Lay-Letter Biomedical Jargon Leakage & Authoritarian Tone
  if (
    packet.recipientAudience === 'lay_patient_or_carer' &&
    scan.layJargonMatches.length >= 2
  ) {
    genre_style = Math.min(genre_style, 4);
    triggered.add('eg_oet_01_jargon_leakage');
    ceilingAlerts.push(
      `Biomedical jargon leakage in a lay patient/carer letter (${scan.layJargonMatches.slice(0, 4).join(', ')}): Genre & Style capped at 4/7.`
    );
  } else if (scan.layJargonMatches.length === 1) {
    genre_style = Math.min(genre_style, 5);
    triggered.add('eg_oet_01_jargon_leakage');
  }

  if (scan.authoritarianImperativeMatches.length > 0) {
    genre_style = Math.min(genre_style, 5);
    triggered.add('eg_oet_04_direct_imperative_advice');
    ceilingAlerts.push(
      `Authoritarian directives detected (${scan.authoritarianImperativeMatches.join(', ')}): soften to supportive collaborative phrasing for patients and carers.`
    );
  }

  if (
    scan.informalRegisterMatches.length >= 2 ||
    scan.judgmentalLabelMatches.length >= 1
  ) {
    genre_style = Math.min(genre_style, 5);
    ceilingAlerts.push(
      'Clinical register alert: keep clinician-to-clinician letters formal, contraction-free, and strictly non-judgemental.'
    );
  }

  // Ceiling 5b: CBLA Graded-Booklet Calques, Subjective Labels & 3rd-Person Recipient Trap
  if (scan.bureaucraticCalqueMatches.length >= 1) {
    genre_style = Math.min(genre_style, 4);
    triggered.add('eg_oet_04_direct_imperative_advice');
    ceilingAlerts.push(
      `Bureaucratic calque detected (${scan.bureaucraticCalqueMatches.slice(0, 3).join(', ')}): Genre & Style capped at 4/7. Use modern, polite clinical English instead of archaic administrative phrasing.`
    );
  }

  if (scan.subjectiveAdjectiveMatches.length >= 1) {
    genre_style = Math.min(genre_style, 5);
    ceilingAlerts.push(
      `Avoid subjective personality labels like 'pleasant' in clinical referrals (${scan.subjectiveAdjectiveMatches.slice(0, 2).join(', ')}): Genre & Style capped at 5/7.`
    );
  }

  if (scan.thirdPersonRecipientAwarenessMatches.length >= 1) {
    genre_style = Math.min(genre_style, 4);
    conciseness_clarity = Math.min(conciseness_clarity, 4);
    triggered.add('eg_oet_02_chronological_case_dump');
    ceilingAlerts.push(
      `Recipient Awareness Trap (${scan.thirdPersonRecipientAwarenessMatches.slice(0, 2).join(', ')}): You are writing directly to this clinician — use 'you / your practice' rather than third-person 'his/her GP'. Genre & Style and Conciseness capped at 4/7.`
    );
  }

  // Ceiling 6: Unsafe Pharmacology / SI Orthography & Clinical Timeline Grammar
  if (scan.unsafeAbbreviationMatches.length >= 2) {
    language = Math.min(language, 4);
    triggered.add('eg_oet_09_drug_dosage_si_orthography');
    ceilingAlerts.push(
      `Patient-safety pharmacology orthography errors (${scan.unsafeAbbreviationMatches
        .slice(0, 3)
        .map((m) => m.matchedText)
        .join(', ')}): Language capped at 4/7.`
    );
  } else if (scan.unsafeAbbreviationMatches.length === 1) {
    language = Math.min(language, 5);
    triggered.add('eg_oet_09_drug_dosage_si_orthography');
  }

  if (scan.clinicalGrammarSlips.length >= 2) {
    language = Math.min(language, 4);
    triggered.add('eg_oet_08_tense_shift_timeline');
    ceilingAlerts.push(
      `Clinical timeline/grammar errors (${scan.clinicalGrammarSlips
        .slice(0, 2)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}): Language capped at 4/7.`
    );
  } else if (scan.clinicalGrammarSlips.length === 1) {
    language = Math.min(language, 5);
    triggered.add('eg_oet_08_tense_shift_timeline');
  }

  const criteriaScores: OetWritingCriteriaScores = {
    purpose,
    content,
    conciseness_clarity,
    genre_style,
    organisation_layout,
    language,
  };

  const rawTotalOutOf38 =
    purpose +
    content +
    conciseness_clarity +
    genre_style +
    organisation_layout +
    language;

  const scaledScore = mapWritingCriteriaToOetScaledScore(criteriaScores);
  const grade = mapOetScoreToGrade(scaledScore);
  const passed = scaledScore >= passScaledScore;

  return {
    criteriaScores,
    rawTotalOutOf38,
    scaledScore,
    grade,
    passed,
    nmc300Ready: scaledScore >= 300,
    gmcAhpra350Ready: scaledScore >= 350,
    ceilingAlerts,
    triggeredErrorGenomeIds: Array.from(triggered),
  };
}

/**
 * Deterministic 6-criterion OET Writing scorer (used when offline, during unit
 * tests, or as automatic resilience fallback if Groq LLM is unavailable).
 */
export function buildDeterministicOetWritingEvaluation(params: {
  packet: OetProfessionWritingCasePacket;
  draftText: string;
  triageDecisions?: Record<string, OetCaseNoteTriageDecision | undefined>;
  passScaledScore?: number;
}): OetWritingEvaluationResult {
  const { packet, draftText, triageDecisions, passScaledScore = 350 } = params;
  const scan = scanOetClinicalLetterDraft(packet, draftText);
  const triage =
    triageDecisions && Object.keys(triageDecisions).length > 0
      ? evaluateOetCaseNoteTriage(packet, triageDecisions)
      : null;

  if (scan.isNonAttemptOrGibberish || scan.validBodyWordCount < 25) {
    const emptyEnforced = enforceOetWritingCeilings({
      packet,
      rawScores: {
        purpose: 0,
        content: 0,
        conciseness_clarity: 0,
        genre_style: 0,
        organisation_layout: 0,
        language: 0,
      },
      scan,
      passScaledScore,
    });
    return {
      profession: packet.profession,
      criteriaScores: emptyEnforced.criteriaScores,
      criteriaNotes: {
        purpose:
          'No assessable clinical letter body was detected. Open Paragraph 1 with a clear purpose statement naming the patient and clinical action.',
        content:
          'No clinical case-note facts could be verified from this submission.',
        conciseness_clarity:
          'Draft a focused 180–200 body-word letter containing only facts relevant to the recipient.',
        genre_style:
          'Include a formal salutation, clear clinical tone calibrated to the recipient, and a professional sign-off.',
        organisation_layout:
          'Organize your clinical letter into 4 logical paragraphs grouped by active clinical priority.',
        language:
          'Write complete, accurate clinical sentences using safe SI spacing and unambiguous medication frequencies.',
      },
      rawTotalOutOf38: 0,
      scaledScore: 0,
      grade: 'E',
      passed: false,
      nmc300Ready: false,
      gmcAhpra350Ready: false,
      scan,
      triage,
      ceilingAlerts: emptyEnforced.ceilingAlerts,
      strengths: ['Submission received — complete a full 180–200 body-word clinical letter to generate a Grade B/A diagnostic profile.'],
      upgradeActions: [
        'Use the "Insert Formal Address & Re: Header" scaffold and front-load the exact referral or handover purpose in Sentence 1.',
        'Include every "Keep" and "Synthesize" clinical note while omitting low-value distractors.',
        'Aim for 180–200 body words across 4 cohesive thematic paragraphs.',
      ],
      triggeredErrorGenomeIds: emptyEnforced.triggeredErrorGenomeIds,
      evaluatedBy: 'deterministic_rubric',
    };
  }

  // 1. Purpose (0..3)
  let rawPurpose = 1;
  if (!scan.buriedOrMissingPurpose) {
    rawPurpose = scan.matchedPurposeKeywords.length >= 2 ? 3 : 2;
    if (
      rawPurpose === 2 &&
      scan.hasPurposeOpeningCue &&
      scan.matchedPurposeKeywords.length >= 1 &&
      scan.extraction.bodyWordCount >= 140
    ) {
      rawPurpose = 3;
    }
  }

  // 2. Content (0..7)
  let rawContent = 2;
  if (scan.essentialCoverageRatio >= 0.85) {
    rawContent = 7;
  } else if (scan.essentialCoverageRatio >= 0.72) {
    rawContent = 6;
  } else if (scan.essentialCoverageRatio >= 0.55) {
    rawContent = 5;
  } else if (scan.essentialCoverageRatio >= 0.4) {
    rawContent = 4;
  } else if (scan.essentialCoverageRatio >= 0.25) {
    rawContent = 3;
  }

  // 3. Conciseness & Clarity (0..7)
  let rawConciseness = 6;
  const bw = scan.extraction.bodyWordCount;
  if (bw >= 170 && bw <= 205 && scan.dumpedDistractorBulletIds.length === 0) {
    rawConciseness = 7;
  } else if (
    bw >= 155 &&
    bw <= 220 &&
    scan.dumpedDistractorBulletIds.length === 0
  ) {
    rawConciseness = 6;
  } else if (bw > 220 && bw <= 245) {
    rawConciseness = 5;
  } else if (bw > 245 || scan.dumpedDistractorBulletIds.length >= 2) {
    rawConciseness = 4;
  } else if (bw < 155) {
    rawConciseness = 5;
  }

  // 4. Genre & Style (0..7)
  let rawGenreStyle = 7;
  if (!scan.extraction.hasSalutation) rawGenreStyle -= 1;
  if (!scan.extraction.hasSignOff) rawGenreStyle -= 1;
  if (
    packet.recipientAudience !== 'lay_patient_or_carer' &&
    !scan.extraction.hasReferenceLine
  ) {
    rawGenreStyle -= 1;
  }
  if (scan.layJargonMatches.length > 0) {
    rawGenreStyle -= Math.min(3, scan.layJargonMatches.length + 1);
  }
  if (scan.authoritarianImperativeMatches.length > 0) {
    rawGenreStyle -= 2;
  }
  if (scan.informalRegisterMatches.length > 0) {
    rawGenreStyle -= Math.min(2, scan.informalRegisterMatches.length);
  }
  if (scan.judgmentalLabelMatches.length > 0) {
    rawGenreStyle -= 2;
  }
  if (scan.bureaucraticCalqueMatches.length > 0) {
    rawGenreStyle -= Math.min(3, scan.bureaucraticCalqueMatches.length + 1);
  }
  if (scan.subjectiveAdjectiveMatches.length > 0) {
    rawGenreStyle -= 1;
  }
  if (scan.thirdPersonRecipientAwarenessMatches.length > 0) {
    rawGenreStyle -= 2;
  }
  rawGenreStyle = Math.max(2, rawGenreStyle);

  // 5. Organisation & Layout (0..7)
  const paraCount = scan.extraction.bodyParagraphs.length;
  let rawOrganisation = 4;
  if (paraCount >= 4 && paraCount <= 6) {
    rawOrganisation = 7;
  } else if (paraCount === 3) {
    rawOrganisation = 6;
  } else if (paraCount === 2) {
    rawOrganisation = 5;
  } else if (paraCount > 6) {
    rawOrganisation = 5;
  }
  if (!scan.extraction.hasSalutation || !scan.extraction.hasSignOff) {
    rawOrganisation = Math.min(rawOrganisation, 5);
  }

  // 6. Language (0..7)
  const bodyWordsLower = scan.extraction.bodyText
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter(Boolean);
  const uniqueRatio =
    bodyWordsLower.length > 0
      ? new Set(bodyWordsLower).size / bodyWordsLower.length
      : 0;
  const subordinationCount = (
    scan.extraction.bodyText.match(SUBORDINATION_RE) ?? []
  ).length;

  let rawLanguage = 5;
  if (uniqueRatio >= 0.5 && subordinationCount >= 3) rawLanguage = 6;
  if (
    uniqueRatio >= 0.54 &&
    subordinationCount >= 5 &&
    scan.unsafeAbbreviationMatches.length === 0 &&
    scan.clinicalGrammarSlips.length === 0 &&
    bw >= 150
  ) {
    rawLanguage = 7;
  }
  if (scan.unsafeAbbreviationMatches.length > 0) {
    rawLanguage -= Math.min(2, scan.unsafeAbbreviationMatches.length);
  }
  if (scan.clinicalGrammarSlips.length > 0) {
    rawLanguage -= Math.min(2, scan.clinicalGrammarSlips.length);
  }
  rawLanguage = Math.max(2, rawLanguage);

  const enforced = enforceOetWritingCeilings({
    packet,
    rawScores: {
      purpose: rawPurpose,
      content: rawContent,
      conciseness_clarity: rawConciseness,
      genre_style: rawGenreStyle,
      organisation_layout: rawOrganisation,
      language: rawLanguage,
    },
    scan,
    passScaledScore,
  });

  const cs = enforced.criteriaScores;
  const criteriaNotes: OetWritingCriteriaNotes = {
    purpose: scan.buriedOrMissingPurpose
      ? 'Paragraph 1 does not immediately clarify why the recipient is receiving this letter. Front-load the action verb, urgency, and core clinical problem in Sentence 1.'
      : `Clear opening purpose detected in Paragraph 1 (${cs.purpose}/3) referencing ${scan.matchedPurposeKeywords.slice(0, 3).join(', ')}.`,
    content: `${scan.essentialCoveredCount}/${scan.essentialTotalCount} essential & synthesized clinical notes reflected (${Math.round(scan.essentialCoverageRatio * 100)}%). ${
      scan.missingEssentialBulletIds.length > 0
        ? 'Review any missed essential findings in the Case-Note Triage panel before redrafting.'
        : 'All high-priority case-note elements are accurately captured.'
    }`,
    conciseness_clarity:
      scan.dumpedDistractorBulletIds.length > 0
        ? `${scan.dumpedDistractorBulletIds.length} low-value distractor note(s) leaked into the letter (${bw} body words). Trim details that do not alter the recipient's clinical action.`
        : `Body length is ${bw} words (${scan.extraction.lengthStatus.replace('_', ' ')}) with zero irrelevant case-note distractors dumped.`,
    genre_style:
      packet.recipientAudience === 'lay_patient_or_carer'
        ? scan.layJargonMatches.length > 0
          ? `Replace biomedical terms (${scan.layJargonMatches.slice(0, 3).join(', ')}) with warm everyday patient phrasing.`
          : 'Warm, accessible lay register tailored appropriately to the patient or carer without clinical jargon.'
        : scan.thirdPersonRecipientAwarenessMatches.length > 0
          ? `Recipient Awareness Trap (${scan.thirdPersonRecipientAwarenessMatches[0]}): address this known clinician directly with "you / your practice" rather than third-person phrasing.`
          : scan.bureaucraticCalqueMatches.length > 0
            ? `Remove bureaucratic calques (${scan.bureaucraticCalqueMatches.slice(0, 2).join(', ')}) to achieve natural international clinical register.`
            : scan.subjectiveAdjectiveMatches.length > 0
              ? `Avoid subjective personality labels like 'pleasant' in clinical referrals (${scan.subjectiveAdjectiveMatches[0]}).`
              : scan.informalRegisterMatches.length > 0 ||
                  scan.judgmentalLabelMatches.length > 0
                ? 'Remove informal contractions or subjective wording to preserve crisp clinician-to-clinician register.'
                : 'Appropriately formal, objective healthcare correspondence calibrated to the named clinical recipient.',
    organisation_layout: scan.hasChronologicalDiaryTrap
      ? 'Avoid chronological date-by-date listing; regroup visits by active clinical problem, relevant background, and requested next steps.'
      : `${paraCount} coherent body paragraphs${scan.extraction.hasSalutation && scan.extraction.hasSignOff ? ' with standard OET letter framing (salutation, reference line, and sign-off).' : ' — include formal salutation, Re: patient line, and sign-off.'}`,
    language:
      scan.unsafeAbbreviationMatches.length > 0
        ? `Fix medication/SI orthography (${scan.unsafeAbbreviationMatches
            .slice(0, 2)
            .map((m) => m.matchedText)
            .join(', ')}): ${scan.unsafeAbbreviationMatches[0]!.safeReplacementHint}`
        : scan.clinicalGrammarSlips.length > 0
          ? `Repair clinical timeline/grammar slip ("${scan.clinicalGrammarSlips[0]!.matchedText}"): ${scan.clinicalGrammarSlips[0]!.fixHint}`
          : 'Accurate clinical syntax, timeline tense control, and patient-safe pharmacology/SI unit formatting.',
  };

  const strengths: string[] = [];
  if (!scan.buriedOrMissingPurpose) {
    strengths.push(
      'Front-loaded clinical purpose cleanly in Paragraph 1 so the recipient immediately knows the requested action.'
    );
  }
  if (scan.dumpedDistractorBulletIds.length === 0 && bw >= 160 && bw <= 220) {
    strengths.push(
      `Kept the body tight at ${bw} words with zero distractor case-note dumping.`
    );
  }
  if (scan.essentialCoverageRatio >= 0.75) {
    strengths.push(
      `Captured ${scan.essentialCoveredCount} of ${scan.essentialTotalCount} essential and synthesized clinical findings.`
    );
  }
  if (
    scan.unsafeAbbreviationMatches.length === 0 &&
    scan.clinicalGrammarSlips.length === 0
  ) {
    strengths.push(
      'Maintained patient-safe SI unit spacing, unambiguous frequencies, and accurate clinical tenses.'
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Completed a structured draft ready for targeted subtraction-first clinical refinement.'
    );
  }

  const upgradeActions: string[] = [];
  if (scan.buriedOrMissingPurpose) {
    upgradeActions.push(
      'Rewrite Sentence 1 of Paragraph 1 to state recipient action, patient name, and primary condition immediately.'
    );
  }
  if (scan.dumpedDistractorBulletIds.length > 0) {
    upgradeActions.push(
      `Delete ${scan.dumpedDistractorBulletIds.length} irrelevant distractor fact(s) that do not guide the recipient's clinical care.`
    );
  }
  if (scan.missingEssentialBulletIds.length > 0) {
    upgradeActions.push(
      `Integrate the ${scan.missingEssentialBulletIds.length} missing essential/synthesized clinical bullet(s) into the appropriate thematic paragraph.`
    );
  }
  if (scan.layJargonMatches.length > 0) {
    upgradeActions.push(
      `Translate biomedical jargon (${scan.layJargonMatches.slice(0, 3).join(', ')}) into plain patient English.`
    );
  }
  if (scan.bureaucraticCalqueMatches.length > 0) {
    upgradeActions.push(
      `Replace bureaucratic phrasing (${scan.bureaucraticCalqueMatches.slice(0, 2).join(', ')}) with concise modern clinical requests.`
    );
  }
  if (scan.subjectiveAdjectiveMatches.length > 0) {
    upgradeActions.push(
      `Remove subjective personality descriptors (${scan.subjectiveAdjectiveMatches[0]}) and keep patient summaries clinically objective.`
    );
  }
  if (scan.thirdPersonRecipientAwarenessMatches.length > 0) {
    upgradeActions.push(
      `Fix known-recipient awareness (${scan.thirdPersonRecipientAwarenessMatches[0]}): write "you / your clinic" when addressing a clinician already caring for the patient.`
    );
  }
  if (scan.unsafeAbbreviationMatches.length > 0) {
    upgradeActions.push(scan.unsafeAbbreviationMatches[0]!.safeReplacementHint);
  }
  if (scan.clinicalGrammarSlips.length > 0) {
    upgradeActions.push(scan.clinicalGrammarSlips[0]!.fixHint);
  }
  if (bw < 165 || bw > 215) {
    upgradeActions.push(
      `Calibrate your letter body from ${bw} words into the official 180–200 body-word sweet spot.`
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Compare your paragraph phrasing side-by-side against the Grade A (450+) Model Letter to sharpen clinical nominalizations.'
    );
  }

  return {
    profession: packet.profession,
    criteriaScores: enforced.criteriaScores,
    criteriaNotes,
    rawTotalOutOf38: enforced.rawTotalOutOf38,
    scaledScore: enforced.scaledScore,
    grade: enforced.grade,
    passed: enforced.passed,
    nmc300Ready: enforced.nmc300Ready,
    gmcAhpra350Ready: enforced.gmcAhpra350Ready,
    scan,
    triage,
    ceilingAlerts: enforced.ceilingAlerts,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
    evaluatedBy: 'deterministic_rubric',
  };
}

/* ============================================================================
 * Wave OET-D2 — Redline Surgery (310 C+ -> 450 A) & Blind OET Assessor Engine
 * ========================================================================== */

function normalizeForClinicalMatch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Evaluates a candidate's surgical edit of a flawed 310 (C+) draft against
 * embedded C+ defect substrings, mandatory clinical facts that must survive
 * compression, strict body-word budget, and full 6-criterion OET grading.
 */
export function evaluateOetRedlineSurgery(params: {
  packet: OetProfessionWritingCasePacket;
  challenge: OetRedlineSurgeryChallenge;
  editedDraftText: string;
}): OetRedlineSurgeryEvaluation {
  const { packet, challenge, editedDraftText } = params;
  const normalizedDraft = normalizeForClinicalMatch(editedDraftText);

  const removedDefectTagSet = new Set<OetRedlineDefectTag>();
  const remainingDefects: OetRedlineEmbeddedDefect[] = [];

  for (const defect of challenge.embeddedDefects) {
    const needle = normalizeForClinicalMatch(defect.offendingSubstring);
    const stillPresent = needle.length > 0 && normalizedDraft.includes(needle);
    if (stillPresent) {
      remainingDefects.push(defect);
    } else {
      removedDefectTagSet.add(defect.tag);
    }
  }

  const missingClinicalFacts: string[] = [];
  for (const requiredFact of challenge.mustPreserveClinicalFacts) {
    const alternatives = requiredFact
      .split('|')
      .map((alt) => alt.trim())
      .filter(Boolean);
    const preserved = alternatives.some((alt) =>
      matchesKeywordInText(normalizedDraft, alt)
    );
    if (!preserved) {
      missingClinicalFacts.push(requiredFact);
    }
  }

  const totalRequiredFacts = challenge.mustPreserveClinicalFacts.length;
  const preservedFactsCount = totalRequiredFacts - missingClinicalFacts.length;

  const upgradedWritingEvaluation = buildDeterministicOetWritingEvaluation({
    packet,
    draftText: editedDraftText,
    passScaledScore: 380,
  });

  const bodyWordCount = upgradedWritingEvaluation.scan.extraction.bodyWordCount;
  const withinWordBudget =
    bodyWordCount >= challenge.targetMinBodyWords &&
    bodyWordCount <= challenge.targetMaxBodyWords;

  const passedSurgery =
    remainingDefects.length === 0 &&
    missingClinicalFacts.length === 0 &&
    withinWordBudget &&
    upgradedWritingEvaluation.scaledScore >= 380;

  return {
    removedDefectTags: Array.from(removedDefectTagSet),
    remainingDefects,
    preservedFactsCount,
    totalRequiredFacts,
    missingClinicalFacts,
    bodyWordCount,
    withinWordBudget,
    upgradedWritingEvaluation,
    passedSurgery,
  };
}

const CALIBRATION_CRITERION_LIMITS: ReadonlyArray<{
  key: OetWritingCriterionId;
  max: number;
}> = [
  { key: 'purpose', max: 3 },
  { key: 'content', max: 7 },
  { key: 'conciseness_clarity', max: 7 },
  { key: 'genre_style', max: 7 },
  { key: 'organisation_layout', max: 7 },
  { key: 'language', max: 7 },
];

/**
 * Evaluates a learner's blind OET Writing assessor ratings against an official
 * anchor script (JOS-c self-monitoring cue + exact Purpose gate + MAE <= 0.85
 * + inflation/strictness bias detection).
 */
export function evaluateOetBlindAssessorCalibration(params: {
  anchor: OetBlindCalibrationAnchorScript;
  selectedJosOption: string;
  userScores: OetWritingCriteriaScores;
}): OetBlindCalibrationEvaluation {
  const { anchor, selectedJosOption, userScores } = params;
  const josCueCorrect =
    selectedJosOption.trim() === anchor.josCorrectOption.trim();

  const criterionDeltas = {} as Record<
    OetWritingCriterionId,
    OetBlindCalibrationCriterionDelta
  >;

  let sumAbsError = 0;
  let sumSignedDelta = 0;

  for (const { key, max } of CALIBRATION_CRITERION_LIMITS) {
    const userVal = clampCriterionInt(userScores[key], max);
    const officialVal = clampCriterionInt(anchor.officialScores[key], max);
    const delta = userVal - officialVal;
    sumAbsError += Math.abs(delta);
    sumSignedDelta += delta;
    criterionDeltas[key] = {
      user: userVal,
      official: officialVal,
      delta,
      note: anchor.assessorCommentaryByCriterion[key],
    };
  }

  const purposeExactMatch = criterionDeltas.purpose.delta === 0;
  const meanAbsoluteCriterionError = Number((sumAbsError / 6).toFixed(2));
  const meanSignedDelta = sumSignedDelta / 6;

  const calibrationAccuracyPct = Math.max(
    0,
    Math.min(100, Math.round(100 - meanAbsoluteCriterionError * 25))
  );

  const inflationBiasLabel: OetBlindCalibrationEvaluation['inflationBiasLabel'] =
    meanSignedDelta > 0.5
      ? 'over_generous_inflation'
      : meanSignedDelta < -0.5
        ? 'over_strict'
        : 'well_calibrated';

  const calibrated =
    josCueCorrect && purposeExactMatch && meanAbsoluteCriterionError <= 0.85;

  return {
    anchorId: anchor.id,
    josCueCorrect,
    purposeExactMatch,
    meanAbsoluteCriterionError,
    calibrationAccuracyPct,
    calibrated,
    criterionDeltas,
    inflationBiasLabel,
  };
}
