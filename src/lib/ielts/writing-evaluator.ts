import type {
  IeltsWritingTask1Genre,
  IeltsWritingTask2Genre,
} from '../../types/ielts.ts';

/**
 * Pure, zero-corpus, client-safe IELTS Writing Task 1 & Task 2 analyzer,
 * copied-prompt word discounter, Academic Overview detector, mechanical-linker
 * & register scanner, official ceiling enforcer, and deterministic fallback scorer.
 */

export type IeltsWritingKind = 'writing_task1' | 'writing_task2';

export type IeltsContrastiveSlipCategory =
  | 'double_conjunction'
  | 'verb_preposition_valency'
  | 'stative_or_duration_aspect'
  | 'missing_singular_determiner';

export interface IeltsContrastiveSlipMatch {
  category: IeltsContrastiveSlipCategory;
  matchedText: string;
  fixHint: string;
}

export interface IeltsWritingDraftScanParams {
  kind: IeltsWritingKind;
  track?: 'academic' | 'general_training';
  genre: IeltsWritingTask1Genre | IeltsWritingTask2Genre | string;
  promptText: string;
  draftText: string;
  minWords: 150 | 250;
  copiedPromptPhrases?: readonly string[];
  mechanicalLinkerWatchlist?: readonly string[];
}

export interface IeltsWritingDraftScan {
  rawWordCount: number;
  validWordCount: number;
  gibberishWordCount: number;
  copiedWordCount: number;
  matchedCopiedPhrases: string[];
  discountedWordCount: number;
  effectiveNetWords: number;
  uniqueValidWordCount: number;
  isNonAttemptOrGibberish: boolean;
  meetsNetWordMinimum: boolean;
  wordDeficit: number;
  paragraphCount: number;
  sentenceCount: number;
  hasClearOverview: boolean;
  missingOverviewAlert: boolean;
  detectedMechanicalLinkers: string[];
  toneWarning: string | null;
  subordinationCount: number;
  contrastiveSlips: IeltsContrastiveSlipMatch[];
  doubleConjunctionCount: number;
  valencySlipCount: number;
  ceilingWarnings: string[];
}

export interface IeltsWritingCriteriaBands {
  first: number;
  CC: number;
  LR: number;
  GRA: number;
}

export interface IeltsWritingCriteriaNotes {
  first: string;
  CC: string;
  LR: string;
  GRA: string;
}

export interface IeltsWritingEvaluationResult {
  firstCriterionKey: 'TA' | 'TR';
  criteriaBands: IeltsWritingCriteriaBands;
  criteriaNotes: IeltsWritingCriteriaNotes;
  overallBand: number;
  passed: boolean;
  scan: IeltsWritingDraftScan;
  ceilingAlerts: string[];
  strengths: string[];
  upgradeActions: string[];
  evaluatedBy: 'groq_llm' | 'deterministic_rubric';
}

const DEFAULT_MECHANICAL_LINKERS = [
  'Firstly',
  'Secondly',
  'Thirdly',
  'Moreover',
  'Furthermore',
  'In a nutshell',
  'Every coin has two sides',
  'Last but not least',
  'All in all',
] as const;

const OVERVIEW_CUE_REGEX =
  /\b(overall|in general|broadly speaking|as an overall trend|taken as a whole|looking at the overall|main trend|generally speaking|in summary)\b/i;

const MACRO_TREND_REGEX =
  /\b(trend|shift|transition|overtook|overtake|surged|declined|contracted|highest|lowest|majority|remained stable|flat|contrast|displaced)\b/i;

const SPECULATIVE_OPINION_REGEX =
  /\b(i think|i believe|in my opinion|because people want|because governments wanted)\b/i;

const FORMAL_CONTRACTION_REGEX =
  /\b(don't|can't|won't|i'm|it's|didn't|couldn't|wouldn't|shouldn't|isn't|aren't|haven't|hasn't|we're|they're)\b/i;

const FORMAL_SLANG_REGEX = /\b(hey|hi there|cheers|what's up|gonna|wanna)\b/i;

const STIFF_PERSONAL_REGEX =
  /\b(dear sir or madam|to whom it may concern|yours faithfully|hereby)\b/i;

const SUBORDINATION_REGEX =
  /\b(although|whereas|while|because|unless|provided that|despite|even though|which|whose|whether|before\s+[a-z]+ing|after\s+[a-z]+ing)\b/gi;

interface ContrastiveRuleSpec {
  category: IeltsContrastiveSlipCategory;
  pattern: RegExp;
  fixHint: string;
  stripQuoted?: boolean;
}

const CONTRASTIVE_GRAMMAR_RULES: readonly ContrastiveRuleSpec[] = [
  // a) Paired double conjunctions
  {
    category: 'double_conjunction',
    pattern:
      /\b(although|though|even though)\b[^.?!;]{3,140}?,\s*\b(but|yet|still)\b/gi,
    fixHint:
      'Drop "but/yet" after "although/though" — one subordinator already links both clauses.',
    stripQuoted: true,
  },
  {
    category: 'double_conjunction',
    pattern:
      /\b(because|since)\b[^.?!;]{3,140}?,\s*\b(therefore|so|hence)\b/gi,
    fixHint:
      'Use either "because/since" or "therefore/so", never both in the same sentence.',
    stripQuoted: true,
  },

  // b) 15-pattern Pakistani verb-preposition valency & redundancy watchlist
  {
    category: 'verb_preposition_valency',
    pattern: /\bdiscuss(?:es|ed|ing)?\s+about\b/gi,
    fixHint: 'Use transitive "discuss [topic]" without "about".',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\bemphasi[sz](?:e|es|ed|ing)\s+on\b/gi,
    fixHint:
      'Use transitive "emphasize [point]" without "on" (or noun "place emphasis on").',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /\b(?:we|they|experts|governments|authorities|schools|cities|planners|researchers|studies|authors|officials)\s+stress(?:es|ed|ing)?\s+on\b/gi,
    fixHint: 'As a verb, use "stress [point]" without "on".',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /\b(?<!is\s)(?<!are\s)(?<!was\s)(?<!were\s)compris(?:e|es|ed|ing)\s+of\b/gi,
    fixHint:
      'Active "comprise" takes no preposition ("comprises three stages" or "consists of").',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\bcop(?:e|es|ed|ing)\s+up\s+with\b/gi,
    fixHint: 'Use "cope with" (drop "up").',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /(?<!\ba\s)(?<!\ban\s)(?<!\bthe\s)(?<!\bformal\s)(?<!\bwritten\s)\brequest(?:s|ed|ing)\s+for\b/gi,
    fixHint: 'As a verb, use "request [something]" without "for".',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /(?<!\ba\s)(?<!\ban\s)(?<!\bthe\s)(?<!\bgrowing\s)(?<!\bhigh\s)(?<!\bstrong\s)(?<!\brising\s)(?<!\bpublic\s)(?<!\bconsumer\s)(?<!\bpeak\s)\bdemand(?:s|ed|ing)\s+for\b/gi,
    fixHint: 'As a verb, use "demand [action]" without "for".',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /(?<!\ba\s)(?<!\ban\s)(?<!\bthe\s)\border(?:ed|ing)\s+for\b/gi,
    fixHint: 'As a verb, use "ordered [items]" without "for".',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\binvestigat(?:e|es|ed|ing)\s+into\b/gi,
    fixHint: 'Use transitive "investigate [the issue]" without "into".',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\bmarr(?:y|ies|ied|ying)\s+with\b/gi,
    fixHint: 'Active "marry" takes no preposition ("married someone").',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\breturn(?:s|ed|ing)?\s+back\b/gi,
    fixHint: 'Use "return" alone ("back" is redundant).',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\brevert(?:s|ed|ing)?\s+back\b/gi,
    fixHint: 'Use "revert to" without "back".',
  },
  {
    category: 'verb_preposition_valency',
    pattern: /\brepeat(?:s|ed|ing)?\s+again\b/gi,
    fixHint: 'Use "repeat" alone ("again" is redundant).',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /\b(?:cities|schools|students|workers|hospitals|systems|countries|governments|programmes|programs|policies|firms)\s+lack\s+in\b/gi,
    fixHint:
      'Transitive "lack" takes a direct object without "in" ("lack funding").',
  },
  {
    category: 'verb_preposition_valency',
    pattern:
      /\benter(?:s|ed|ing)?\s+into\s+(?:the\s+|a\s+|an\s+)?(?:room|hall|building|classroom|class|office|house|station|library|hospital)\b/gi,
    fixHint: 'Physical movement uses "enter [the building]" without "into".',
  },

  // c) Stative progressives & since/for durational aspect
  {
    category: 'stative_or_duration_aspect',
    pattern:
      /\b(?:am|is|are|was|were)\s+(?:agreeing|knowing|believing|understanding|owning|belonging|consisting|preferring)\b/gi,
    fixHint:
      'Stative verbs ("agree", "know", "believe", "consist") use simple rather than progressive aspect.',
  },
  {
    category: 'stative_or_duration_aspect',
    pattern:
      /\bsince\s+(?:\d+|two|three|four|five|six|seven|eight|nine|ten|many|several)\s+(?:years|months|weeks|days|decades)\b(?!\s+ago\b)/gi,
    fixHint:
      'Use "for [duration]" with a time span ("for ten years") and "since" only with a starting point.',
  },

  // d) Bare countable-singular determiner slips
  {
    category: 'missing_singular_determiner',
    pattern:
      /\b(?:is|becomes|remains|requires|builds|creates|provides|plays)\s+(?:affordable|viable|crucial|pivotal|major|severe|urgent|reliable|sustainable|effective)\s+(?:system|role|problem|solution|challenge|factor|step|policy|network|option)\b/gi,
    fixHint:
      'Singular countable English nouns require an article ("a crucial role", "an affordable system") or pluralization.',
  },
];

/**
 * Deterministic Urdu-transfer contrastive interlanguage grammar & valency scanner
 * shared across Writing and Speaking evaluators with strict false-positive guards.
 */
export function scanIeltsContrastiveGrammar(
  text: string
): IeltsContrastiveSlipMatch[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const unquotedText = trimmed
    .replace(/"[^"\n]{0,400}"/g, ' ')
    .replace(/\u201c[^\u201d\n]{0,400}\u201d/g, ' ');

  const seen = new Set<string>();
  const matches: IeltsContrastiveSlipMatch[] = [];

  for (const rule of CONTRASTIVE_GRAMMAR_RULES) {
    const target = rule.stripQuoted ? unquotedText : trimmed;
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m: RegExpExecArray | null = regex.exec(target);
    while (m !== null) {
      const matchedText = m[0].replace(/\s+/g, ' ').trim();
      const dedupeKey = `${rule.category}::${matchedText.toLowerCase()}`;
      if (matchedText.length > 0 && !seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        matches.push({
          category: rule.category,
          matchedText,
          fixHint: rule.fixHint,
        });
      }
      if (regex.lastIndex === m.index) {
        regex.lastIndex += 1;
      }
      m = regex.exec(target);
    }
  }

  return matches;
}

const COMPACT_VALID_ACRONYMS_AND_UNITS = new Set([
  'a',
  'i',
  'tv',
  'uk',
  'un',
  'eu',
  'us',
  'pm',
  'am',
  'dr',
  'mr',
  'ms',
  'st',
  'rd',
  'km',
  'kg',
  'hr',
  'id',
  'pc',
  'it',
  'ai',
  'co',
  'ph',
  'gdp',
  'ngo',
  'stem',
  'ielts',
  'unesco',
  'oecd',
]);

const KEYBOARD_SMASH_REGEX =
  /(qwerty|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|sdfd|fdsa|vcxz)/;

const LEGIT_LONG_CONSONANT_CLUSTER_REGEX =
  /(strengths|lengths|catchphr|watchstr|postscr|witchcr|birthpl|handstr|latchstr)/;

/**
 * Pure, deterministic check distinguishing plausible English words / numerals /
 * acronyms from keyboard smash or vowel-less gibberish (e.g., "sdfds").
 */
export function isPlausibleIeltsWordToken(rawToken: string): boolean {
  const cleaned = rawToken
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[^a-zA-Z0-9%]+|[^a-zA-Z0-9%]+$/g, '')
    .trim();
  if (!cleaned) return false;
  if (
    /^\d+(?:[.,:/-]\d+)*(?:%|st|nd|rd|th|km|kg|ml|mg|cm|mm|hr|hrs|am|pm)?$/i.test(
      cleaned
    )
  ) {
    return true;
  }

  const alpha = cleaned.toLowerCase().replace(/[^a-z]/g, '');
  if (!alpha) return false;
  if (COMPACT_VALID_ACRONYMS_AND_UNITS.has(alpha)) return true;
  if (alpha.length === 1 || alpha.length > 28) return false;
  if (/([a-z])\1\1/.test(alpha)) return false;
  if (KEYBOARD_SMASH_REGEX.test(alpha)) return false;
  if (!/[aeiouy]/.test(alpha)) return false;
  if (
    /[bcdfghjklmnpqrstvwxz]{6,}/.test(alpha) &&
    !LEGIT_LONG_CONSONANT_CLUSTER_REGEX.test(alpha)
  ) {
    return false;
  }
  return true;
}

/**
 * Counts words cleanly using whitespace separation.
 */
export function countIeltsDraftWords(draft: string): number {
  const trimmed = draft.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function normalizeToken(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .toLowerCase();
}

function tokenizeNormalized(text: string): string[] {
  const rawTokens = text.trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const tok of rawTokens) {
    const norm = normalizeToken(tok);
    if (norm.length > 0) {
      out.push(norm);
    }
  }
  return out;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function detectCopiedPromptSpans(
  draftText: string,
  promptText: string,
  explicitPhrases: readonly string[] = []
): { copiedWordCount: number; matchedCopiedPhrases: string[] } {
  const draftTokens = tokenizeNormalized(draftText);
  if (draftTokens.length === 0) {
    return { copiedWordCount: 0, matchedCopiedPhrases: [] };
  }

  const mask = new Array<boolean>(draftTokens.length).fill(false);
  const matchedSet = new Set<string>();

  // 1. Explicit high-risk copied prompt phrases
  for (const phrase of explicitPhrases) {
    const phraseTokens = tokenizeNormalized(phrase);
    if (phraseTokens.length < 2) continue;

    for (let i = 0; i <= draftTokens.length - phraseTokens.length; i += 1) {
      let allMatch = true;
      for (let k = 0; k < phraseTokens.length; k += 1) {
        if (draftTokens[i + k] !== phraseTokens[k]) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        for (let k = 0; k < phraseTokens.length; k += 1) {
          mask[i + k] = true;
        }
        matchedSet.add(phrase.trim());
      }
    }
  }

  // 2. Any contiguous >= 6-word verbatim n-gram lifted straight from promptText
  const promptTokens = tokenizeNormalized(promptText);
  const NGRAM_LEN = 6;
  if (promptTokens.length >= NGRAM_LEN && draftTokens.length >= NGRAM_LEN) {
    const promptIndex = new Map<string, number[]>();
    for (let j = 0; j <= promptTokens.length - NGRAM_LEN; j += 1) {
      const key = promptTokens.slice(j, j + NGRAM_LEN).join(' ');
      const list = promptIndex.get(key) ?? [];
      list.push(j);
      promptIndex.set(key, list);
    }

    let i = 0;
    while (i <= draftTokens.length - NGRAM_LEN) {
      const key = draftTokens.slice(i, i + NGRAM_LEN).join(' ');
      const positions = promptIndex.get(key);
      if (!positions) {
        i += 1;
        continue;
      }

      let bestLen = NGRAM_LEN;
      for (const startPos of positions) {
        let len = NGRAM_LEN;
        while (
          i + len < draftTokens.length &&
          startPos + len < promptTokens.length &&
          draftTokens[i + len] === promptTokens[startPos + len]
        ) {
          len += 1;
        }
        if (len > bestLen) {
          bestLen = len;
        }
      }

      let hadNewUncoveredToken = false;
      for (let k = 0; k < bestLen; k += 1) {
        if (!mask[i + k]) {
          hadNewUncoveredToken = true;
        }
        mask[i + k] = true;
      }

      if (hadNewUncoveredToken) {
        matchedSet.add(draftTokens.slice(i, i + bestLen).join(' '));
      }

      i += bestLen;
    }
  }

  let copiedWordCount = 0;
  for (const flag of mask) {
    if (flag) copiedWordCount += 1;
  }

  return {
    copiedWordCount,
    matchedCopiedPhrases: Array.from(matchedSet),
  };
}

/**
 * Performs live deterministic diagnostics on any IELTS Writing Task 1 or Task 2 draft.
 */
export function scanIeltsWritingDraft(
  params: IeltsWritingDraftScanParams
): IeltsWritingDraftScan {
  const {
    kind,
    track,
    genre,
    promptText,
    draftText,
    minWords,
    copiedPromptPhrases = [],
    mechanicalLinkerWatchlist = DEFAULT_MECHANICAL_LINKERS,
  } = params;

  const rawTokens = draftText.trim()
    ? draftText.trim().split(/\s+/).filter(Boolean)
    : [];
  const rawWordCount = rawTokens.length;
  let validWordCount = 0;
  let gibberishWordCount = 0;
  const uniqueValidSet = new Set<string>();
  for (const tok of rawTokens) {
    if (isPlausibleIeltsWordToken(tok)) {
      validWordCount += 1;
      const norm = normalizeToken(tok);
      if (norm) uniqueValidSet.add(norm);
    } else {
      gibberishWordCount += 1;
    }
  }
  const uniqueValidWordCount = uniqueValidSet.size;

  const { copiedWordCount, matchedCopiedPhrases } = detectCopiedPromptSpans(
    draftText,
    promptText,
    copiedPromptPhrases
  );
  const discountedWordCount = Math.max(0, rawWordCount - copiedWordCount);
  const effectiveNetWords = Math.max(
    0,
    Math.min(discountedWordCount, validWordCount)
  );
  const isNonAttemptOrGibberish =
    rawWordCount === 0 ||
    validWordCount === 0 ||
    (rawWordCount > 0 && validWordCount / rawWordCount < 0.5) ||
    (validWordCount < 5 && gibberishWordCount > 0);
  const meetsNetWordMinimum = effectiveNetWords >= minWords;
  const wordDeficit = Math.max(0, minWords - effectiveNetWords);

  const paragraphs = draftText
    .trim()
    .split(/\r?\n+/)
    .map((p) => p.trim())
    .filter((p) => countIeltsDraftWords(p) >= 3);
  const paragraphCount = paragraphs.length;

  const sentences = draftText
    .trim()
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => countIeltsDraftWords(s) >= 2);
  const sentenceCount = sentences.length;

  const isAcademicTask1 = kind === 'writing_task1' && track === 'academic';
  let hasClearOverview = true;
  if (isAcademicTask1) {
    const hasOverviewCue = OVERVIEW_CUE_REGEX.test(draftText);
    const hasZeroNumberSynthesisParagraph =
      paragraphs.length >= 3 &&
      [paragraphs[1], paragraphs[paragraphs.length - 1]].some(
        (para) =>
          Boolean(para) &&
          MACRO_TREND_REGEX.test(para!) &&
          !/\b\d+\s*%/.test(para!) &&
          !SPECULATIVE_OPINION_REGEX.test(para!)
      );
    hasClearOverview = hasOverviewCue || hasZeroNumberSynthesisParagraph;
  }

  const missingOverviewAlert =
    isAcademicTask1 && rawWordCount >= 40 && !hasClearOverview;

  const detectedMechanicalLinkers: string[] = [];
  for (const linker of mechanicalLinkerWatchlist) {
    const trimmed = linker.trim();
    if (!trimmed) continue;
    const pattern = new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, 'i');
    if (pattern.test(draftText) && !detectedMechanicalLinkers.includes(trimmed)) {
      detectedMechanicalLinkers.push(trimmed);
    }
  }

  let toneWarning: string | null = null;
  if (genre === 'gt_formal_letter') {
    const contractionMatch = draftText.match(FORMAL_CONTRACTION_REGEX);
    const slangMatch = draftText.match(FORMAL_SLANG_REGEX);
    if (contractionMatch || slangMatch) {
      const sample = contractionMatch?.[0] ?? slangMatch?.[0] ?? 'informal wording';
      toneWarning = `Formal GT letter register alert: avoid contractions or casual phrasing such as "${sample}".`;
    }
  } else if (genre === 'gt_personal_letter') {
    const stiffMatch = draftText.match(STIFF_PERSONAL_REGEX);
    if (stiffMatch) {
      toneWarning = `Personal GT letter register alert: "${stiffMatch[0]}" is overly bureaucratic for a personal letter to a friend or family member.`;
    }
  }

  const subordinationMatches = draftText.match(SUBORDINATION_REGEX) ?? [];
  const subordinationCount = subordinationMatches.length;

  const contrastiveSlips = scanIeltsContrastiveGrammar(draftText);
  const doubleConjunctionCount = contrastiveSlips.filter(
    (s) => s.category === 'double_conjunction'
  ).length;
  const valencySlipCount = contrastiveSlips.filter(
    (s) => s.category === 'verb_preposition_valency'
  ).length;

  const ceilingWarnings: string[] = [];
  if (isNonAttemptOrGibberish && rawWordCount > 0) {
    ceilingWarnings.push(
      'Non-assessable or gibberish text detected: official IELTS Writing awards Band 0.0 when no valid English prose is submitted.'
    );
  } else if (gibberishWordCount > 0) {
    ceilingWarnings.push(
      `${gibberishWordCount} unintelligible or non-word token${gibberishWordCount === 1 ? '' : 's'} excluded from your valid net word count.`
    );
  }
  if (copiedWordCount > 0) {
    ceilingWarnings.push(
      `${copiedWordCount} copied question words discounted from your net word count.`
    );
  }
  if (!meetsNetWordMinimum && rawWordCount > 0) {
    ceilingWarnings.push(
      `Under-length penalty risk: ${wordDeficit} more net words needed to reach the ${minWords}-word minimum.`
    );
  }
  if (missingOverviewAlert) {
    ceilingWarnings.push(
      'Missing Academic Macro Overview: Task Achievement (TA) is capped at Band 5.0 without a clear overarching trend summary.'
    );
  }
  if (rawWordCount >= 60 && paragraphCount < 2) {
    ceilingWarnings.push(
      'Single-block wall of text: Coherence & Cohesion (CC) is capped at Band 5.0 without clear paragraphing.'
    );
  }
  if (detectedMechanicalLinkers.length >= 3) {
    ceilingWarnings.push(
      `Mechanical linker overuse (${detectedMechanicalLinkers.join(', ')}): Coherence & Cohesion (CC) is capped at Band 6.0.`
    );
  }
  if (toneWarning) {
    ceilingWarnings.push(toneWarning);
  }
  if (contrastiveSlips.length > 0) {
    const sampleFixes = contrastiveSlips
      .slice(0, 2)
      .map((s) => `"${s.matchedText}" (${s.fixHint})`)
      .join(' ');
    ceilingWarnings.push(
      `Contrastive grammar/valency alert (${contrastiveSlips.length} slip${contrastiveSlips.length === 1 ? '' : 's'}): ${sampleFixes}`
    );
  }

  return {
    rawWordCount,
    validWordCount,
    gibberishWordCount,
    copiedWordCount,
    matchedCopiedPhrases,
    discountedWordCount,
    effectiveNetWords,
    uniqueValidWordCount,
    isNonAttemptOrGibberish,
    meetsNetWordMinimum,
    wordDeficit,
    paragraphCount,
    sentenceCount,
    hasClearOverview,
    missingOverviewAlert,
    detectedMechanicalLinkers,
    toneWarning,
    subordinationCount,
    contrastiveSlips,
    doubleConjunctionCount,
    valencySlipCount,
    ceilingWarnings,
  };
}

/**
 * Clamps a numeric band score to the nearest 0.5 step within [min, max].
 */
export function clampHalfBand(raw: number, min = 0.0, max = 9.0): number {
  if (!Number.isFinite(raw)) return min;
  const clamped = Math.min(max, Math.max(min, raw));
  return Math.round(clamped * 2) / 2;
}

/**
 * Authoritatively enforces official IELTS Writing ceiling rules on top of raw
 * deterministic or LLM criterion sub-bands and computes the single-task band.
 */
export function enforceIeltsWritingRubricCeilings(params: {
  kind: IeltsWritingKind;
  minWords: 150 | 250;
  rawBands: IeltsWritingCriteriaBands;
  scan: IeltsWritingDraftScan;
}): {
  criteriaBands: IeltsWritingCriteriaBands;
  overallBand: number;
  passed: boolean;
  ceilingAlerts: string[];
} {
  const { kind, minWords, rawBands, scan } = params;
  const firstLabel = kind === 'writing_task1' ? 'TA' : 'TR';

  if (
    scan.isNonAttemptOrGibberish ||
    scan.validWordCount === 0 ||
    (scan.effectiveNetWords === 0 && scan.copiedWordCount === 0)
  ) {
    return {
      criteriaBands: { first: 0.0, CC: 0.0, LR: 0.0, GRA: 0.0 },
      overallBand: 0.0,
      passed: false,
      ceilingAlerts: [
        'Official IELTS Band 0.0: no assessable English writing was submitted. Write full original sentences addressing the task question to receive a band rating.',
      ],
    };
  }

  let first = clampHalfBand(rawBands.first);
  let CC = clampHalfBand(rawBands.CC);
  let LR = clampHalfBand(rawBands.LR);
  let GRA = clampHalfBand(rawBands.GRA);

  const ceilingAlerts: string[] = [];

  if (scan.effectiveNetWords === 0 && scan.copiedWordCount > 0) {
    first = Math.min(first, 1.0);
    CC = Math.min(CC, 1.0);
    LR = Math.min(LR, 1.0);
    GRA = Math.min(GRA, 1.0);
    ceilingAlerts.push(
      'All criteria capped at Band 1.0: wholly copied task question text contains zero original language and cannot be rated above Band 1.0.'
    );
  } else if (scan.effectiveNetWords <= 20) {
    first = Math.min(first, 1.0);
    CC = Math.min(CC, 1.0);
    LR = Math.min(LR, 1.0);
    GRA = Math.min(GRA, 1.0);
    ceilingAlerts.push(
      'All criteria capped at Band 1.0: under official IELTS Writing descriptors, responses of 20 net words or fewer cannot be rated above Band 1.0.'
    );
  } else if (scan.effectiveNetWords < 50) {
    first = Math.min(first, 3.0);
    LR = Math.min(LR, 3.5);
    GRA = Math.min(GRA, 3.5);
    if (scan.paragraphCount < 2) {
      CC = Math.min(CC, 3.5);
    }
    ceilingAlerts.push(
      `${firstLabel} capped at Band 3.0: severely fragmentary draft (${scan.effectiveNetWords} net words) falls well below the ${minWords}-word minimum.`
    );
  } else if (scan.effectiveNetWords < Math.round(minWords * 0.3)) {
    first = Math.min(first, 4.0);
    CC = Math.min(CC, 4.5);
    LR = Math.min(LR, 4.5);
    GRA = Math.min(GRA, 4.5);
    ceilingAlerts.push(
      `${firstLabel} capped at Band 4.0: net length (${scan.effectiveNetWords} words) is far below the ${minWords}-word minimum.`
    );
  } else if (scan.effectiveNetWords < minWords * 0.75) {
    first = Math.min(first, 5.0);
    ceilingAlerts.push(
      `${firstLabel} capped at Band 5.0: net length (${scan.effectiveNetWords} words) is severely below the ${minWords}-word minimum.`
    );
  } else if (scan.effectiveNetWords < minWords) {
    first = Math.min(first, 5.5);
    ceilingAlerts.push(
      `${firstLabel} capped at Band 5.5: net length (${scan.effectiveNetWords} words) falls below the ${minWords}-word minimum.`
    );
  }

  if (scan.missingOverviewAlert) {
    first = Math.min(first, 5.0);
    ceilingAlerts.push(
      'TA capped at Band 5.0: Academic Writing Task 1 requires a clear Macro Overview synthesizing overarching trends.'
    );
  }

  if (scan.paragraphCount < 2) {
    CC = Math.min(CC, 5.0);
    ceilingAlerts.push(
      'CC capped at Band 5.0: organize your response into distinct logical paragraphs rather than a single block of text.'
    );
  }

  if (scan.detectedMechanicalLinkers.length >= 3) {
    CC = Math.min(CC, 6.0);
    ceilingAlerts.push(
      `CC capped at Band 6.0: over-reliance on mechanical linkers (${scan.detectedMechanicalLinkers.join(', ')}) reduces cohesion naturalness.`
    );
  }

  if (scan.toneWarning) {
    first = Math.min(first, 6.0);
    ceilingAlerts.push(scan.toneWarning);
  }

  if (scan.doubleConjunctionCount >= 2 || scan.contrastiveSlips.length >= 4) {
    GRA = Math.min(GRA, 6.0);
    ceilingAlerts.push(
      `GRA capped at Band 6.0: recurring clause-conjunction or verb-valency errors (${scan.contrastiveSlips
        .slice(0, 3)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}) prevent Band 6.5+ Grammatical Range and Accuracy under official descriptors.`
    );
  } else if (
    scan.doubleConjunctionCount >= 1 ||
    scan.contrastiveSlips.length >= 2
  ) {
    GRA = Math.min(GRA, 6.5);
    ceilingAlerts.push(
      `GRA capped at Band 6.5: frequent error-free sentences are required to clear Band 7.0 GRA — repair ${scan.contrastiveSlips
        .slice(0, 2)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}.`
    );
  }

  if (scan.valencySlipCount >= 2) {
    LR = Math.min(LR, 6.5);
    ceilingAlerts.push(
      `LR capped at Band 6.5: repeated verb-preposition collocation slips (${scan.contrastiveSlips
        .filter((s) => s.category === 'verb_preposition_valency')
        .slice(0, 2)
        .map((s) => `"${s.matchedText}"`)
        .join(', ')}) reduce lexical precision.`
    );
  }

  const mean = (first + CC + LR + GRA) / 4;
  // Official IELTS single-task criterion average truncated to nearest lower/exact 0.5
  const overallBand = Math.floor(mean * 2 + 1e-9) / 2;
  const passed = overallBand >= 6.5 && scan.meetsNetWordMinimum;

  return {
    criteriaBands: { first, CC, LR, GRA },
    overallBand,
    passed,
    ceilingAlerts,
  };
}

/**
 * Deterministic 4-criterion IELTS Writing scorer (used directly when offline
 * or when Groq LLM failover is unavailable, and as a transparent baseline).
 */
export function buildDeterministicIeltsWritingEvaluation(
  params: IeltsWritingDraftScanParams & {
    requiredOverviewTrends?: readonly string[];
  }
): IeltsWritingEvaluationResult {
  const scan = scanIeltsWritingDraft(params);
  const firstCriterionKey: 'TA' | 'TR' =
    params.kind === 'writing_task1' ? 'TA' : 'TR';

  if (scan.isNonAttemptOrGibberish || scan.validWordCount === 0) {
    return {
      firstCriterionKey,
      criteriaBands: { first: 0.0, CC: 0.0, LR: 0.0, GRA: 0.0 },
      criteriaNotes: {
        first: `No assessable English writing was detected (${scan.validWordCount} valid words). Write a complete ${params.minWords}+ word ${params.kind === 'writing_task1' ? 'Task 1 report or letter' : 'Task 2 essay'} addressing the task question.`,
        CC: 'No paragraph progression or cohesive structure can be assessed until full English sentences are submitted.',
        LR: 'No valid English lexical range could be evaluated from this submission.',
        GRA: 'No grammatical sentence structures were detected for assessment.',
      },
      overallBand: 0.0,
      passed: false,
      scan,
      ceilingAlerts: [
        'Official IELTS Band 0.0: no assessable English writing was submitted. Write full original sentences addressing the task question to receive a band rating.',
      ],
      strengths: [
        'No assessable English writing was detected in this submission.',
      ],
      upgradeActions: [
        `Write at least ${params.minWords} original English words directly answering every part of the task question.`,
        params.kind === 'writing_task1'
          ? 'Structure your Task 1 response into clear paragraphs: Introduction, Macro Overview (or Opening Purpose), and 2 Body Paragraphs.'
          : 'Structure your Task 2 essay into 4 clear paragraphs: Introduction with thesis, Body 1, Body 2, and Conclusion.',
        'Avoid placeholder text, single fragments, or copying the task question verbatim.',
      ],
      evaluatedBy: 'deterministic_rubric',
    };
  }

  const validTokens = (params.draftText.trim().split(/\s+/).filter(Boolean))
    .filter((tok) => isPlausibleIeltsWordToken(tok))
    .map((tok) => normalizeToken(tok))
    .filter((tok) => tok.length > 0);
  const uniqueValidRatio =
    validTokens.length > 0
      ? new Set(validTokens).size / validTokens.length
      : 0;
  const advancedWordCount = validTokens.filter((t) => t.length >= 7).length;
  const advancedRatio =
    validTokens.length > 0 ? advancedWordCount / validTokens.length : 0;
  const avgWordsPerSentence =
    scan.sentenceCount > 0 ? scan.validWordCount / scan.sentenceCount : 0;

  const baseScale =
    scan.effectiveNetWords <= 20
      ? 1.0
      : scan.effectiveNetWords < 50
        ? 3.0
        : scan.effectiveNetWords < Math.floor(params.minWords * 0.6)
          ? 4.0
          : scan.effectiveNetWords < Math.floor(params.minWords * 0.75)
            ? 5.0
            : 5.5;

  // Estimate baseline TA / TR
  let rawFirst = baseScale;
  if (scan.meetsNetWordMinimum) rawFirst += 1.0;
  if (
    scan.effectiveNetWords >= 50 &&
    params.kind === 'writing_task1' &&
    params.track === 'academic' &&
    scan.hasClearOverview
  ) {
    rawFirst += 0.5;
  }
  if (scan.copiedWordCount === 0 && scan.meetsNetWordMinimum) {
    rawFirst += 0.5;
  }
  if (
    scan.effectiveNetWords >= 60 &&
    params.kind === 'writing_task1' &&
    /\d/.test(params.draftText) &&
    scan.paragraphCount >= 3
  ) {
    rawFirst += 0.5;
  }
  if (
    params.kind === 'writing_task2' &&
    scan.paragraphCount >= 4 &&
    scan.effectiveNetWords >= 265
  ) {
    rawFirst += 0.5;
  }

  // Estimate baseline CC
  let rawCC = baseScale;
  if (scan.effectiveNetWords >= 50 && scan.paragraphCount >= 3) rawCC += 1.0;
  if (scan.effectiveNetWords >= 80 && scan.paragraphCount >= 4) rawCC += 0.5;
  if (
    scan.effectiveNetWords >= 60 &&
    scan.detectedMechanicalLinkers.length === 0 &&
    scan.paragraphCount >= 3
  ) {
    rawCC += 0.5;
  }

  // Estimate baseline LR (only award lexical variety bonuses at >= 60 net words)
  let rawLR = baseScale;
  if (scan.effectiveNetWords >= 60) {
    if (uniqueValidRatio >= 0.48) rawLR += 0.5;
    if (uniqueValidRatio >= 0.56) rawLR += 0.5;
    if (advancedRatio >= 0.24) rawLR += 0.5;
    if (advancedRatio >= 0.31 && scan.copiedWordCount === 0) rawLR += 0.5;
  }

  // Estimate baseline GRA
  let rawGRA = baseScale;
  if (scan.effectiveNetWords >= 50) {
    if (scan.subordinationCount >= 3) rawGRA += 0.5;
    if (scan.subordinationCount >= 6) rawGRA += 0.5;
    if (avgWordsPerSentence >= 14 && avgWordsPerSentence <= 28) rawGRA += 0.5;
    if (scan.sentenceCount >= 8 && scan.subordinationCount >= 8) rawGRA += 0.5;
  }

  // Lexical repetition spam guard (e.g., repeating the same word to pad length)
  if (validTokens.length >= 20 && uniqueValidRatio < 0.2) {
    rawFirst = Math.min(rawFirst, 2.0);
    rawCC = Math.min(rawCC, 2.0);
    rawLR = Math.min(rawLR, 2.0);
    rawGRA = Math.min(rawGRA, 2.0);
  }

  const enforced = enforceIeltsWritingRubricCeilings({
    kind: params.kind,
    minWords: params.minWords,
    rawBands: {
      first: clampHalfBand(rawFirst, 0.0, 8.5),
      CC: clampHalfBand(rawCC, 0.0, 8.5),
      LR: clampHalfBand(rawLR, 0.0, 8.5),
      GRA: clampHalfBand(rawGRA, 0.0, 8.5),
    },
    scan,
  });

  const { first, CC, LR, GRA } = enforced.criteriaBands;

  const criteriaNotes: IeltsWritingCriteriaNotes = {
    first:
      params.kind === 'writing_task1'
        ? scan.missingOverviewAlert
          ? 'No clear Macro Overview detected—insert a zero-number "Overall," paragraph immediately after your introduction to lift TA above Band 5.0.'
          : scan.meetsNetWordMinimum
            ? `Net length (${scan.discountedWordCount} words) meets the ${params.minWords}-word target with macro trend synthesis present. Verify every key peak, boundary, and comparison figure.`
            : `Add ${scan.wordDeficit} more net original words while keeping comparisons anchored to the visual data.`
        : scan.meetsNetWordMinimum
          ? `Net length (${scan.discountedWordCount} original words${scan.copiedWordCount > 0 ? ` after -${scan.copiedWordCount} copied question words` : ''}) satisfies the ${params.minWords}-word floor. Ensure your thesis position remains explicit across both body paragraphs and the conclusion.`
          : `Expand your analytical reasoning by ${scan.wordDeficit} net words (avoiding verbatim question copying) so Task Response clears Band 6.5+.`,
    CC:
      scan.paragraphCount < 2
        ? 'Your draft is a single block of text. Separate into 4 focused paragraphs (Intro, Overview/Body 1, Body 2, Conclusion) to unlock Band 6.5+ Cohesion.'
        : scan.detectedMechanicalLinkers.length >= 3
          ? `Reduce mechanical linkers (${scan.detectedMechanicalLinkers.join(', ')}) and use natural referential phrases ("this shift", "such policies") between sentences.`
          : `${scan.paragraphCount} structured paragraphs detected with clean progression. Strengthen inter-sentence flow by linking each topic sentence back to the core argument or trend.`,
    LR:
      scan.valencySlipCount > 0
        ? `Repair verb-preposition collocation slips (${scan.contrastiveSlips
            .filter((s) => s.category === 'verb_preposition_valency')
            .slice(0, 2)
            .map((s) => `"${s.matchedText}"`)
            .join(', ')}): ${
            scan.contrastiveSlips.find(
              (s) => s.category === 'verb_preposition_valency'
            )?.fixHint ?? 'Use transitive verbs without redundant prepositions.'
          }`
        : scan.copiedWordCount > 0
          ? `Rebuild the ${scan.copiedWordCount} copied question words in fresh syntactic structures and precise academic collocations to raise Lexical Resource.`
          : enforced.overallBand < 5.0
            ? `Draft length (${scan.effectiveNetWords} net words) is too limited to demonstrate reliable Band 5.0+ lexical range. Expand with precise topic-specific vocabulary and collocations.`
            : `Solid lexical variety (${Math.round(uniqueValidRatio * 100)}% unique tokens, ${Math.round(advancedRatio * 100)}% multi-syllable academic words). Keep collocations natural and domain-specific.`,
    GRA:
      scan.contrastiveSlips.length > 0
        ? `Detected ${scan.contrastiveSlips.length} contrastive grammar slip(s) including "${scan.contrastiveSlips[0]!.matchedText}". ${scan.contrastiveSlips[0]!.fixHint}`
        : scan.subordinationCount >= 4
          ? `Good complex sentence range (${scan.subordinationCount} subordinate/contrastive clauses detected). Audit verb tenses, subject-verb agreement, and articles during your final check.`
          : 'Increase grammatical range by blending contrastive clauses ("whereas", "although", "while") and participial phrases alongside crisp simple sentences.',
  };

  const strengths: string[] = [];
  if (scan.meetsNetWordMinimum) {
    strengths.push(
      `Met the ${params.minWords}-word floor with ${scan.discountedWordCount} net original words.`
    );
  }
  if (
    params.kind === 'writing_task1' &&
    params.track === 'academic' &&
    scan.hasClearOverview
  ) {
    strengths.push(
      'Included a recognizable Macro Overview summarizing overarching chart trajectories.'
    );
  }
  if (scan.paragraphCount >= 4) {
    strengths.push(
      `Organized clearly across ${scan.paragraphCount} logical paragraphs.`
    );
  }
  if (scan.copiedWordCount === 0 && scan.rawWordCount >= 40) {
    strengths.push(
      'Avoided verbatim question copying so 100% of your draft counts toward your net word score.'
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      enforced.overallBand < 5.0
        ? `Submitted ${scan.effectiveNetWords} valid original word${scan.effectiveNetWords === 1 ? '' : 's'} — expand to ${params.minWords}+ net words across distinct paragraphs to reach a competitive IELTS band.`
        : 'Completed an initial timed draft ready for targeted structural and rubric revision.'
    );
  }

  const upgradeActions: string[] = [];
  if (scan.contrastiveSlips.length > 0) {
    for (const slip of scan.contrastiveSlips.slice(0, 2)) {
      upgradeActions.push(
        `Fix "${slip.matchedText}": ${slip.fixHint}`
      );
    }
  }
  if (scan.missingOverviewAlert) {
    upgradeActions.push(
      'Add a 2-sentence "Overall," paragraph right after your introduction naming the main upward/downward trajectories without listing raw numbers.'
    );
  }
  if (!scan.meetsNetWordMinimum) {
    upgradeActions.push(
      `Develop your body paragraphs with ${scan.wordDeficit}+ additional original words explaining exact comparisons or causal mechanisms.`
    );
  }
  if (scan.copiedWordCount > 0) {
    upgradeActions.push(
      'Paraphrase flagged question strings using clause restructuring so zero words are subtracted from your net count.'
    );
  }
  if (scan.detectedMechanicalLinkers.length > 0) {
    upgradeActions.push(
      `Replace formulaic starters (${scan.detectedMechanicalLinkers.slice(0, 3).join(', ')}) with referential ties like "this transition" or "by contrast".`
    );
  }
  if (scan.subordinationCount < 4) {
    upgradeActions.push(
      'Combine related short sentences using contrastive subordinators ("whereas", "although", "while") to push GRA toward Band 7.5+.'
    );
  }
  while (upgradeActions.length < 3) {
    const fallbackTips = [
      'Compare your paragraph progression against the Band 8.0 Examiner Model after submitting to spot higher-precision collocations.',
      'Reserve the final 3 minutes strictly for auditing articles, plural nouns, and tense consistency across time markers.',
      'Anchor every body paragraph around one clear controlling trend or causal mechanism rather than listing multiple undeveloped points.',
    ];
    upgradeActions.push(fallbackTips[upgradeActions.length] ?? fallbackTips[0]!);
  }

  return {
    firstCriterionKey,
    criteriaBands: { first, CC, LR, GRA },
    criteriaNotes,
    overallBand: enforced.overallBand,
    passed: enforced.passed,
    scan,
    ceilingAlerts: enforced.ceilingAlerts,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    evaluatedBy: 'deterministic_rubric',
  };
}
