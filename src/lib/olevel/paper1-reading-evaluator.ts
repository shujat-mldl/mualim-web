import { resolveOlevelTrackSummaryPolicy } from './mark-scheme-math.ts';
import type {
  OlevelCambridge1123Q2ItemResult,
  OlevelPaper1EvaluationResult,
  OlevelPaper1PointAnchor,
  OlevelPaper1StudioSpec,
  OlevelPaper1SubmissionPayload,
  OlevelPaper1SubQuestionResult,
  OlevelPaper1SummaryPointResult,
  OlevelPaper1SummaryResult,
  OlevelPaper1WritersEffectsResult,
  OlevelScriptSignalFinding,
  OlevelWritersEffectsSpec,
} from '../../types/olevel.ts';

/**
 * Deterministic Paper 1 Multi-Task Evaluation Kernel for:
 *  - Mode A: Comprehension, Own-Words Paraphrase Lock & Q3(b) 5-Mark Implicit Attitude
 *  - Mode B: Q2 / Q2(d) Writer's Language Effects 3-Step Connotation Zoom
 *  - Mode C: Q3(a) <=150w / <=120w Continuous Summary Cutoff & FBISE/BISE 1/3 Précis + Title
 *
 * Pure, client-safe & server-safe (<2ms). Strictly deterministic with zero privileged DB or external API calls.
 */

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'that',
  'with',
  'from',
  'this',
  'have',
  'has',
  'had',
  'were',
  'was',
  'are',
  'been',
  'being',
  'into',
  'onto',
  'they',
  'them',
  'their',
  'there',
  'then',
  'than',
  'when',
  'what',
  'which',
  'while',
  'where',
  'will',
  'would',
  'could',
  'should',
  'about',
  'after',
  'before',
  'under',
  'over',
  'through',
  'because',
  'his',
  'her',
  'its',
  'our',
  'your',
  'not',
  'but',
  'all',
  'she',
  'him',
  'who',
  'one',
  'also',
  'very',
  'just',
  'more',
  'most',
  'some',
  'such',
  'only',
  'even',
  'still',
  'yet',
  'into',
  'than',
  'too',
  'does',
  'did',
  'can',
  'may',
  'might',
]);

const GENERAL_ATTITUDE_LEXICON_RE =
  /\b(?:sceptic(?:al|ism)?|skeptic(?:al|ism)?|admir(?:ing|ation|es?)|respect(?:ful)?|ambivalent|ambivalence|cautionary|cautious|critical|critique|sympathetic|sympathy|apprehensive|wary|disapprov(?:ing|al)|ironic|uneasy|unease|reserved|measured|guarded|concerned|troubled|conflicted|alarmed|appreciative|understated|dismissive|reproachful|nostalgic)\b/i;

const IMPLICIT_WHY_CONNECTOR_RE =
  /\b(?:because|since|implies|suggests|reveals|exposes|despite|although|while|warns|highlights|demonstrates|underscores|indicates|shows\s+that|points\s+out|fears\s+that|recogni[sz]es\s+that|believes\s+that)\b/i;

const TECHNIQUE_TERMS_RE =
  /\b(?:metaphor|simile|personification|imagery|alliteration|onomatopoeia|sibilance|hyperbole|oxymoron|juxtaposition|pathetic\s+fallacy|verb|adjective|adverb|noun|phrase)\b/i;

const CONNOTATION_ANALYTICAL_RE =
  /\b(?:connot(?:es|ation|ations|ing)|associat(?:es|ed|ion)|suggests?|implies?|evokes?|undertone|echoes|hints?\s+at|signifies|mirrors|resembles|likens?|conjures?|symboli[sz]es?|intensifies?|reinforces?|emphasises?|emphasizes?|contrasts?\s+with|captures?|strips?\s+away|transforms?)\b/i;

const READER_EFFECT_RE =
  /\b(?:reader|audience|atmosphere|tension|dread|unease|uneasy|sympathy|sympathetic|vulnerab(?:le|ility)|awe|urgency|claustrophob(?:ia|ic)|isolation|isolated|menace|menacing|fragil(?:e|ity)|suspense|apprehension|apprehensive|relief|admiration|disquiet|overwhelm(?:ed|ing)|haunting|ominous|helpless(?:ness)?|anxiety|anxious|predatory|suffocating|melancholy|reverence|hostile|precarious|intimida(?:ting|tion)|foreboding|reverent|solemn)\b/i;

const BANNED_WRITERS_EFFECT_CLICHES: readonly {
  label: string;
  re: RegExp;
}[] = [
  {
    label: 'makes the reader want to read on',
    re: /\bmakes?\s+the\s+reader\s+want\s+to\s+read\s+(?:on|more|further)\b/i,
  },
  {
    label: 'keeps the reader hooked / interested',
    re: /\bkeeps?\s+the\s+reader\s+(?:hooked|interested|engaged)\b/i,
  },
  {
    label: 'creates a good/vivid picture in the reader’s mind',
    re: /\b(?:creates?|paints?|puts?)\s+a\s+(?:good|vivid|clear|nice|great|strong)?\s*picture\s+in\s+the\s+reader'?s?\s+mind\b/i,
  },
  {
    label: 'catches the reader’s eye / attention',
    re: /\bcatches?\s+the\s+reader'?s?\s+(?:eye|attention)\b/i,
  },
  {
    label: 'draws the reader in',
    re: /\bdraws?\s+the\s+reader\s+in\b/i,
  },
  {
    label: 'is very effective (unexplained)',
    re: /\b(?:is|looks?|sounds?)\s+(?:very|really|extremely)\s+effective(?:\s*[.,;]|$)/i,
  },
];

const SUMMARY_OPINION_INJECTION_RE =
  /\b(?:in\s+my\s+opinion|i\s+think|i\s+believe|personally|we\s+must\s+all|we\s+should\s+all|governments?\s+should\s+immediately|as\s+a\s+student|obviously\s+the\s+writer\s+is\s+right|i\s+agree\s+with)\b/i;

const SUMMARY_COHESION_MARKERS_RE =
  /\b(?:moreover|furthermore|meanwhile|consequently|however|although|whereas|while|beyond|additionally|similarly|therefore|thus|yet|despite|because|by\s+[a-z]+ing|which|enabling|reducing|preventing|causing|resulting\s+in|leading\s+to|rather\s+than)\b/gi;

const PRECIS_SENTENCE_FINITE_VERBS_RE =
  /\b(?:is|are|was|were|has|have|had|will|shall|should|must|can|could|does|do|did|makes|causes|shows|explains|argues|destroys|reduces|harms)\b/i;

function normalizeForMatching(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[“”"]/g, ' ')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function extractContentTokens(text: string): string[] {
  const norm = normalizeForMatching(text).replace(/-/g, ' ');
  return norm
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MORPHOLOGICAL_SUFFIX_RE =
  /(?:izations?|isations?|ments?|ness|ities|ity|tions?|sions?|ingly|edly|able|ible|ful|less|ous|ive|ing|ied|ies|ed|es|ly|er|est|s)$/;

function toMorphologicalRoot(word: string): string {
  const clean = word.replace(/[^a-z]/g, '');
  if (clean.length < 5) return clean;
  const stripped = clean.replace(MORPHOLOGICAL_SUFFIX_RE, '');
  if (stripped.length >= 4) {
    return stripped.slice(0, Math.min(stripped.length, 6));
  }
  return clean.slice(0, Math.min(clean.length, 6));
}

function tokenMatchesNormalized(normText: string, token: string): boolean {
  const clean = normalizeForMatching(token);
  if (!clean) return false;
  if (clean.includes(' ')) {
    return normText.includes(clean);
  }
  if (clean.length >= 4 && normText.includes(clean)) {
    return true;
  }
  if (clean.length < 4) {
    const re = new RegExp(`\\b${escapeRegExp(clean)}\\b`, 'i');
    return re.test(normText);
  }
  // Safe morphological stem equivalence for valid inflections (e.g., sceptical/sceptically, exhausted/exhaustion)
  if (clean.length >= 5 && /^[a-z]+$/.test(clean)) {
    const targetRoot = toMorphologicalRoot(clean);
    if (targetRoot.length >= 4) {
      const candidateTokens = normText.split(/\s+/);
      for (const cand of candidateTokens) {
        if (cand.length < 4 || !/^[a-z]+$/.test(cand)) continue;
        if (
          toMorphologicalRoot(cand) === targetRoot ||
          (cand.startsWith(targetRoot) && cand.length <= targetRoot.length + 5)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

function matchesKeywordGroups(
  text: string,
  keywordGroups: readonly (readonly string[])[]
): boolean {
  const norm = normalizeForMatching(text);
  if (!norm) return false;
  return keywordGroups.some(
    (group) =>
      group.length > 0 &&
      group.every((token) => tokenMatchesNormalized(norm, token))
  );
}

/**
 * Detects >= minConsecutive (default 4) consecutive content-word verbatim lifts
 * from the source passage to enforce the Cambridge / IGCSE Own-Words Lock (EG-OB-01).
 */
export function detectConsecutiveContentWordLifts(
  answerText: string,
  sourceText: string,
  minConsecutive = 4
): string[] {
  const srcTokens = extractContentTokens(sourceText);
  const ansTokens = extractContentTokens(answerText);
  if (srcTokens.length < minConsecutive || ansTokens.length < minConsecutive) {
    return [];
  }

  const srcNgrams = new Set<string>();
  for (let i = 0; i <= srcTokens.length - minConsecutive; i += 1) {
    srcNgrams.add(srcTokens.slice(i, i + minConsecutive).join(' '));
  }

  const hits: string[] = [];
  const seen = new Set<string>();
  let idx = 0;
  while (idx <= ansTokens.length - minConsecutive) {
    const gram = ansTokens.slice(idx, idx + minConsecutive).join(' ');
    if (srcNgrams.has(gram)) {
      let end = idx + minConsecutive;
      while (
        end < ansTokens.length &&
        srcNgrams.has(
          ansTokens.slice(end - minConsecutive + 1, end + 1).join(' ')
        )
      ) {
        end += 1;
      }
      const span = ansTokens.slice(idx, end).join(' ');
      if (!seen.has(span)) {
        seen.add(span);
        hits.push(span);
      }
      idx = end;
      if (hits.length >= 4) break;
    } else {
      idx += 1;
    }
  }
  return hits;
}

/**
 * Splits a continuous summary / précis strictly at the examiner's hard word ceiling
 * (150w for Cambridge 1123 Q3a, 120w for IGCSE 0500, or ~1/3 limit for FBISE/BISE).
 */
export function splitTextAtWordCeiling(
  text: string,
  hardWordCeiling: number
): {
  totalWordCount: number;
  wordsOverCeiling: number;
  scoredSegmentText: string;
  cutoffOverflowText: string;
} {
  const words = tokenizeWords(text);
  const totalWordCount = words.length;
  const ceiling = Math.max(1, Math.round(hardWordCeiling));
  if (totalWordCount <= ceiling) {
    return {
      totalWordCount,
      wordsOverCeiling: 0,
      scoredSegmentText: words.join(' '),
      cutoffOverflowText: '',
    };
  }
  return {
    totalWordCount,
    wordsOverCeiling: totalWordCount - ceiling,
    scoredSegmentText: words.slice(0, ceiling).join(' '),
    cutoffOverflowText: words.slice(ceiling).join(' '),
  };
}

export function detectWritersEffectBannedCliches(text: string): string[] {
  const cleanText = text.replace(/[‘’`]/g, "'");
  const hits: string[] = [];
  for (const item of BANNED_WRITERS_EFFECT_CLICHES) {
    if (item.re.test(cleanText)) {
      hits.push(item.label);
    }
  }
  return hits;
}

/**
 * Detects full-sentence over-quoting (> maxQuotedWords, default 8 words) copied inside
 * quotation marks during Q2 Writer's Effects analysis.
 */
export function detectOverQuotedPassageSpans(
  analysisText: string,
  passageText: string,
  maxQuotedWords = 8
): string[] {
  const normPassage = normalizeForMatching(passageText);
  const hits: string[] = [];
  const quoteRe = /["“']([^"”']{20,})["”']/g;
  for (const m of analysisText.matchAll(quoteRe)) {
    const inner = (m[1] ?? '').trim();
    const wc = tokenizeWords(inner).length;
    if (wc > maxQuotedWords) {
      const normInner = normalizeForMatching(inner);
      if (normInner.length >= 20 && normPassage.includes(normInner.slice(0, 28))) {
        hits.push(inner.slice(0, 72) + (inner.length > 72 ? '…' : ''));
      }
    }
  }
  return hits;
}

/**
 * Validates an FBISE / BISE Précis Title: concise 3–8 word non-sentence heading,
 * free of first-person opinions or trailing full-stop clauses.
 */
export function validatePrecisTitle(rawTitle: string): {
  valid: boolean;
  wordCount: number;
  feedback: string;
} {
  const cleaned = rawTitle
    .replace(/^title\s*:\s*/i, '')
    .trim();
  const words = tokenizeWords(cleaned);
  const wordCount = words.length;

  if (wordCount === 0) {
    return {
      valid: false,
      wordCount: 0,
      feedback:
        'Missing Précis Title: add a concise 3–8 word noun-phrase heading capturing the central theme.',
    };
  }
  if (wordCount < 3 || wordCount > 8) {
    return {
      valid: false,
      wordCount,
      feedback: `Précis title has ${wordCount} words — keep it tightly inside 3–8 words.`,
    };
  }
  if (/[.!?]$/.test(cleaned) && PRECIS_SENTENCE_FINITE_VERBS_RE.test(cleaned)) {
    return {
      valid: false,
      wordCount,
      feedback:
        'Précis title reads like a full sentence — convert it into a crisp noun-phrase heading with no full stop.',
    };
  }
  if (/\b(?:i|my|we|our)\b/i.test(cleaned)) {
    return {
      valid: false,
      wordCount,
      feedback:
        'Remove first-person pronouns from the précis title; keep an objective third-person heading.',
    };
  }
  return {
    valid: true,
    wordCount,
    feedback: `Clean ${wordCount}-word objective précis title credited.`,
  };
}

function gradeLabelFromPct(pct: number): string {
  if (pct >= 85) return 'A* / A1 Band';
  if (pct >= 75) return 'Grade A Band';
  if (pct >= 65) return 'Grade B Band';
  if (pct >= 52) return 'Grade C Band';
  return 'Needs Repair (<75%)';
}

function evaluateModeAComprehension(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): OlevelPaper1EvaluationResult {
  const questions = spec.comprehensionQuestions ?? [];
  const subAnswers = submission.subAnswers ?? {};
  const fullPassageText = spec.paragraphs.map((p) => p.text).join(' ');

  const breakdown: OlevelPaper1SubQuestionResult[] = [];
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  let totalAwarded = 0;
  let totalMax = 0;

  for (const q of questions) {
    totalMax += q.maxMarks;
    const answer = (subAnswers[q.id] ?? '').trim();
    const targetParagraphText =
      q.targetParagraphs.length > 0
        ? spec.paragraphs
            .filter((p) => q.targetParagraphs.includes(p.number))
            .map((p) => p.text)
            .join(' ')
        : fullPassageText;

    const matchedAnchors: OlevelPaper1PointAnchor[] = [];
    const missedAnchors: OlevelPaper1PointAnchor[] = [];
    for (const anchor of q.pointAnchors) {
      if (matchesKeywordGroups(answer, anchor.keywordGroups)) {
        matchedAnchors.push(anchor);
      } else {
        missedAnchors.push(anchor);
      }
    }

    const liftedSpans = q.requiresOwnWords
      ? detectConsecutiveContentWordLifts(answer, targetParagraphText, 4)
      : [];

    const wc = tokenizeWords(answer).length;
    let marksAwarded = 0;
    let bundlingFlagged = false;
    let attitudeComponents:
      | {
          hasAttitudeLabel: boolean;
          hasTextualCue: boolean;
          hasImplicitWhy: boolean;
        }
      | undefined;

    if (q.questionType === 'attitude_q3b_5m') {
      const customAttitudeHit =
        (q.attitudeLexicon ?? []).some((term) =>
          tokenMatchesNormalized(normalizeForMatching(answer), term)
        ) || GENERAL_ATTITUDE_LEXICON_RE.test(answer);
      const isInRolePersona =
        /\b(?:speaking\s+as|as\s+(?:the|a|an)\s+[a-z\s-]{2,32},|from\s+my\s+(?:perspective|viewpoint)|as\s+someone\s+who)\b/i.test(
          answer
        );
      const hasTextualCue =
        /["“'][^"”']{3,}["”']|\b(?:paragraph|¶|describes?|refers?\s+to|calls?|phrase|wording|mentions?|contrasts?|departure\s+lounge|brochure|helicopter|express\s+package|deposit|quota|partner|witnessed|watched)\b/i.test(
          answer
        ) ||
        (isInRolePersona && matchedAnchors.length >= 2);
      const hasImplicitWhy =
        IMPLICIT_WHY_CONNECTOR_RE.test(answer) && matchedAnchors.length >= 1;

      attitudeComponents = {
        hasAttitudeLabel: customAttitudeHit,
        hasTextualCue,
        hasImplicitWhy,
      };

      const pillarMarks =
        (customAttitudeHit ? 1 : 0) +
        (hasTextualCue ? 1 : 0) +
        Math.min(3, matchedAnchors.length);
      marksAwarded = Math.min(q.maxMarks, pillarMarks);

      if (!customAttitudeHit && wc >= 6) {
        findings.push({
          genomeId: 'EG-OB-05',
          severity: 'high',
          label: `${q.code} Missing Explicit Attitude Adjective`,
          detail:
            'Name the writer’s stance directly (e.g., sceptical, quietly admiring, cautionary, ambivalent) before explaining why.',
        });
      }
      if (!hasImplicitWhy && wc >= 6) {
        findings.push({
          genomeId: 'EG-OB-09',
          severity: 'medium',
          label: `${q.code} Missing Implicit "Why" Explanation`,
          detail:
            'Connect your textual cue to the underlying reason the writer holds that attitude for full 5/5 marks.',
        });
      }
    } else {
      marksAwarded = Math.min(q.maxMarks, matchedAnchors.length);

      // Catch 1-mark point bundling (EG-OB-09): verbose answer repeating 1 idea on a >=2-mark item
      if (
        q.maxMarks >= 2 &&
        matchedAnchors.length === 1 &&
        missedAnchors.length >= 1 &&
        wc >= 16
      ) {
        bundlingFlagged = true;
        findings.push({
          genomeId: 'EG-OB-09',
          severity: 'medium',
          label: `${q.code} Single-Point Bundling (1/${q.maxMarks} Marks)`,
          detail:
            'You wrote a detailed answer around one mark-scheme point; examiners credit 1 mark per distinct idea, not rewordings of the same point.',
        });
      }
    }

    // Own-Words Paraphrase Lock (EG-OB-01)
    if (q.requiresOwnWords && liftedSpans.length > 0) {
      const penalty = Math.max(1, liftedSpans.length);
      marksAwarded =
        q.maxMarks === 1 ? 0 : Math.max(0, marksAwarded - penalty);
      criticalBlockers.push(
        `${q.code}: Own-words lock breached by verbatim lift (“${liftedSpans[0]}”).`
      );
      findings.push({
        genomeId: 'EG-OB-01',
        severity: 'high',
        label: `${q.code} Own-Words Lock Triggered`,
        detail:
          'Verbatim 4+ content-word copying from the target paragraph withholds paraphrase credit. Rebuild the meaning in fresh wording.',
        matchedSnippet: liftedSpans[0],
      });
    }

    totalAwarded += marksAwarded;

    const feedbackParts: string[] = [];
    if (!answer) {
      feedbackParts.push('No answer entered yet.');
    } else {
      feedbackParts.push(
        `Credited ${marksAwarded}/${q.maxMarks} mark${q.maxMarks === 1 ? '' : 's'}.`
      );
      if (liftedSpans.length > 0) {
        feedbackParts.push(
          `Paraphrase mark withheld due to lifted wording (“${liftedSpans[0]}”).`
        );
      }
      if (bundlingFlagged) {
        feedbackParts.push(
          'Add a second distinct point from the paragraph rather than elaborating only one idea.'
        );
      }
      if (missedAnchors.length > 0) {
        feedbackParts.push(
          `Still missing: ${missedAnchors.map((a) => a.label).join('; ')}.`
        );
      }
    }

    breakdown.push({
      id: q.id,
      code: q.code,
      marksAwarded,
      maxMarks: q.maxMarks,
      matchedPointLabels: matchedAnchors.map((a) => a.label),
      missedPointLabels: missedAnchors.map((a) => a.label),
      liftedSpans,
      bundlingFlagged,
      attitudeComponents,
      feedback: feedbackParts.join(' '),
    });
  }

  const overallPct =
    totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0;
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  return {
    mode: 'comprehension_and_attitude',
    marksAwarded: totalAwarded,
    maxMarks: totalMax,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    comprehensionBreakdown: breakdown,
  };
}

function evaluateModeBCambridge1123FivePart(
  spec: OlevelPaper1StudioSpec,
  weSpec: OlevelWritersEffectsSpec,
  submission: OlevelPaper1SubmissionPayload
): OlevelPaper1EvaluationResult {
  const subQuestions = weSpec.cambridge1123Q2SubQuestions ?? [];
  const q2Answers = submission.q2SubAnswers ?? {};
  const rawQ2ePhrase = (submission.q2eSelectedRawPhrase ?? '')
    .trim()
    .replace(/^["“'‘]+|["”'’]+$/g, '')
    .trim();

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];
  const bannedClicheMatches: string[] = [];
  const overQuotedSpans: string[] = [];
  const breakdown: OlevelCambridge1123Q2ItemResult[] = [];
  const distractorQuotes = weSpec.quoteBank
    .filter((q) => !q.isHighYield)
    .map((q) => normalizeForMatching(q.quoteText));

  let totalMarks = 0;
  let totalMax = 0;
  let anyTechniqueOnly = false;
  let validHighYieldSelections = 0;

  for (const sub of subQuestions) {
    totalMax += sub.maxMarks;
    const rawAnswer = (q2Answers[sub.id] ?? '').trim();
    const answerWc = tokenizeWords(rawAnswer).length;
    const itemCliches = detectWritersEffectBannedCliches(rawAnswer);
    const bannedClicheFlagged = itemCliches.length > 0;
    if (bannedClicheFlagged) {
      for (const c of itemCliches) {
        if (!bannedClicheMatches.includes(c)) bannedClicheMatches.push(c);
      }
      criticalBlockers.push(
        `${sub.code}: Banned generic examiner cliché detected (“${itemCliches[0]}”).`
      );
      findings.push({
        genomeId: 'EG-OB-06',
        severity: 'high',
        label: `${sub.code} Principal-Examiner Banned Cliché`,
        detail:
          'Remove empty generic praise (“creates a vivid picture in the reader’s mind”) and explain the exact connotation and impression.',
        matchedSnippet: itemCliches[0],
      });
    }

    const matchedAnchors = sub.pointAnchors.filter((anchor) =>
      matchesKeywordGroups(rawAnswer, anchor.keywordGroups)
    );
    const matchedLabels = matchedAnchors.map((a) => a.label);

    const hasTechniqueTerm = TECHNIQUE_TERMS_RE.test(rawAnswer);
    const hasConnotationOrEffect =
      CONNOTATION_ANALYTICAL_RE.test(rawAnswer) ||
      READER_EFFECT_RE.test(rawAnswer);

    if (sub.kind === 'given_quote_effect') {
      const techniqueOnlyFlagged =
        answerWc >= 5 &&
        hasTechniqueTerm &&
        matchedAnchors.length === 0 &&
        (!hasConnotationOrEffect || bannedClicheFlagged);

      if (techniqueOnlyFlagged) {
        anyTechniqueOnly = true;
        criticalBlockers.push(
          `${sub.code}: Feature-spotting without connotation or reader-impression explanation.`
        );
        findings.push({
          genomeId: 'EG-OB-03',
          severity: 'high',
          label: `${sub.code} Feature-Spotting Without Effect`,
          detail:
            'Naming a language technique earns 0 marks unless you unpack its exact connotation and impression.',
        });
      }

      let itemMarks = Math.min(sub.maxMarks, matchedAnchors.length);
      if (
        itemMarks === 0 &&
        answerWc >= 8 &&
        !techniqueOnlyFlagged &&
        !bannedClicheFlagged &&
        CONNOTATION_ANALYTICAL_RE.test(rawAnswer) &&
        READER_EFFECT_RE.test(rawAnswer)
      ) {
        itemMarks = 1;
      }
      if (bannedClicheFlagged) {
        itemMarks = Math.max(0, itemMarks - 1);
      }
      if (techniqueOnlyFlagged) {
        itemMarks = 0;
      }

      totalMarks += itemMarks;
      breakdown.push({
        id: sub.id,
        code: sub.code,
        marksAwarded: itemMarks,
        maxMarks: sub.maxMarks,
        matchedLabels,
        bannedClicheFlagged,
        techniqueOnlyFlagged,
        feedback:
          itemMarks >= sub.maxMarks
            ? `Full ${itemMarks}/${sub.maxMarks} mark${sub.maxMarks === 1 ? '' : 's'} credited.`
            : !rawAnswer
              ? 'No answer entered yet.'
              : `Credited ${itemMarks}/${sub.maxMarks}. ${sub.examinerNote}`,
      });
    } else {
      // 2(e) — Candidate-selected raw phrase from target Spotlight Paragraph (1m) + 2m explanation
      const targetPara = spec.paragraphs.find(
        (p) => p.number === sub.targetParagraphNumber
      );
      const normPara = normalizeForMatching(targetPara?.text ?? '');
      const normPhrase = normalizeForMatching(rawQ2ePhrase);
      const phraseWords = tokenizeWords(rawQ2ePhrase);
      const phraseWc = phraseWords.length;

      const isOverDump = phraseWc > 10;
      const isInTargetPara =
        normPhrase.length >= 4 && normPara.includes(normPhrase);
      const isDistractor =
        normPhrase.length > 0 &&
        distractorQuotes.some(
          (d) =>
            d === normPhrase ||
            (d.length >= 8 && (normPhrase.includes(d) || d.includes(normPhrase)))
        );

      const acceptedMatch = (sub.acceptedRawPhrases ?? []).find((entry) => {
        const normEntry = normalizeForMatching(entry.phrase);
        return (
          normPhrase === normEntry ||
          (normPhrase.length >= 8 &&
            (normPhrase.includes(normEntry) || normEntry.includes(normPhrase)))
        );
      });

      let selectedPhraseValid = false;
      let phraseBlockerMsg = '';
      if (!rawQ2ePhrase) {
        phraseBlockerMsg = `2(e): Copy a 2–6 word phrase directly from Paragraph [¶${sub.targetParagraphNumber}] before explaining its effect.`;
      } else if (isOverDump) {
        overQuotedSpans.push(rawQ2ePhrase.slice(0, 72));
        phraseBlockerMsg = `2(e): Over-quoted sentence dump (${phraseWc} words) — trim your chosen phrase to 2–6 loaded words.`;
      } else if (!isInTargetPara) {
        phraseBlockerMsg = `2(e): Selected phrase (“${rawQ2ePhrase}”) does not appear verbatim inside Spotlight Paragraph [¶${sub.targetParagraphNumber}].`;
      } else if (isDistractor) {
        phraseBlockerMsg = `2(e): “${rawQ2ePhrase}” is a flat literal detail — choose a rich sensory or figurative phrase from [¶${sub.targetParagraphNumber}].`;
      } else if (acceptedMatch || (phraseWc >= 2 && phraseWc <= 7)) {
        selectedPhraseValid = true;
        validHighYieldSelections += 1;
      } else {
        phraseBlockerMsg = `2(e): Keep your copied phrase tightly inside 2–7 words (currently ${phraseWc} words).`;
      }

      if (!selectedPhraseValid && phraseBlockerMsg) {
        criticalBlockers.push(phraseBlockerMsg);
        findings.push({
          genomeId: 'EG-OB-03',
          severity: 'high',
          label: '2(e) Invalid Raw-Extract Phrase Selection',
          detail: phraseBlockerMsg,
          matchedSnippet: rawQ2ePhrase || undefined,
        });
      }

      const normAnswer = normalizeForMatching(rawAnswer);
      const acceptedConnotationHit = Boolean(
        acceptedMatch?.connotationKeywords.some((kw) =>
          tokenMatchesNormalized(normAnswer, kw)
        )
      );
      const hasLiteralMeaning =
        matchedAnchors.length >= 1 ||
        /\b(?:literally|means|depicts|shows|describes)\b/i.test(rawAnswer);
      const hasConnotationDepth =
        acceptedConnotationHit ||
        (CONNOTATION_ANALYTICAL_RE.test(rawAnswer) &&
          READER_EFFECT_RE.test(rawAnswer));

      const techniqueOnlyFlagged =
        answerWc >= 5 &&
        ((hasTechniqueTerm && !hasConnotationDepth) ||
          (hasTechniqueTerm && bannedClicheFlagged));

      if (techniqueOnlyFlagged) {
        anyTechniqueOnly = true;
        criticalBlockers.push(
          '2(e): Bare technique-spotting without connotation and reader-effect explanation.'
        );
        findings.push({
          genomeId: 'EG-OB-03',
          severity: 'high',
          label: '2(e) Feature-Spotting Without Connotation & Effect',
          detail:
            'Unpack literal meaning -> exact word connotations -> specific reader emotion rather than naming a device.',
        });
      }

      let itemMarks = 0;
      if (selectedPhraseValid) {
        itemMarks += 1; // 1m for valid verbatim raw phrase from Spotlight Paragraph
        if (hasLiteralMeaning && !techniqueOnlyFlagged) {
          itemMarks += 1;
        }
        if (
          hasConnotationDepth &&
          (matchedAnchors.length >= 2 ||
            acceptedConnotationHit ||
            READER_EFFECT_RE.test(rawAnswer)) &&
          !bannedClicheFlagged &&
          !techniqueOnlyFlagged
        ) {
          itemMarks += 1;
        }
      }

      if (bannedClicheFlagged) {
        itemMarks = Math.min(itemMarks, selectedPhraseValid ? 1 : 0);
      }
      if (techniqueOnlyFlagged) {
        itemMarks = Math.min(itemMarks, selectedPhraseValid ? 1 : 0);
      }
      itemMarks = Math.max(0, Math.min(sub.maxMarks, itemMarks));

      totalMarks += itemMarks;
      breakdown.push({
        id: sub.id,
        code: sub.code,
        marksAwarded: itemMarks,
        maxMarks: sub.maxMarks,
        selectedPhraseValid,
        selectedPhraseMatched: selectedPhraseValid
          ? (acceptedMatch?.phrase ?? rawQ2ePhrase)
          : undefined,
        matchedLabels,
        bannedClicheFlagged,
        techniqueOnlyFlagged,
        feedback: !selectedPhraseValid
          ? phraseBlockerMsg
          : itemMarks >= sub.maxMarks
            ? `Full 3/3 marks: valid raw phrase (“${rawQ2ePhrase}”) + sharp literal & connotation impact.`
            : `Credited ${itemMarks}/3. Valid phrase selected; deepen literal meaning -> connotation -> reader emotion.`,
      });
    }
  }

  const maxMarks = Math.max(1, totalMax);
  const overallPct = Math.round((totalMarks / maxMarks) * 100);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const writersEffectsBreakdown: OlevelPaper1WritersEffectsResult = {
    marksAwarded: totalMarks,
    maxMarks,
    highYieldSelectedCount: validHighYieldSelections,
    distractorSelectedQuotes: [],
    overviewCredited: true,
    quoteZoomBreakdown: [],
    bannedClicheMatches,
    overQuotedSpans,
    techniqueOnlyFlagged: anyTechniqueOnly,
    variantEvaluated: 'cambridge_1123_5part',
    q2SubQuestionBreakdown: breakdown,
  };

  return {
    mode: 'writers_effects_zoom',
    marksAwarded: totalMarks,
    maxMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    writersEffectsBreakdown,
  };
}

function evaluateModeBWritersEffects(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): OlevelPaper1EvaluationResult {
  const weSpec = spec.writersEffectsSpec;
  if (!weSpec) {
    return {
      mode: 'writers_effects_zoom',
      marksAwarded: 0,
      maxMarks: 9,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing Writer’s Effects mark-scheme specification.'],
      triggeredGenomeIds: ['EG-OB-03'],
      findings: [],
    };
  }

  if (
    submission.writersEffectsVariant === 'cambridge_1123_5part' &&
    (weSpec.cambridge1123Q2SubQuestions?.length ?? 0) > 0
  ) {
    return evaluateModeBCambridge1123FivePart(spec, weSpec, submission);
  }

  const fullPassage = spec.paragraphs.map((p) => p.text).join(' ');
  const selectedIds = Array.from(new Set(submission.selectedQuoteIds ?? []));
  const overview = (submission.overviewText ?? '').trim();
  const analysis = (submission.zoomAnalysisText ?? '').trim();
  const combinedResponse = `${overview} ${analysis}`.trim();

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  const selectedOptions = selectedIds
    .map((id) => weSpec.quoteBank.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const highYieldSelected = selectedOptions.filter((q) => q.isHighYield);
  const distractorSelected = selectedOptions.filter((q) => !q.isHighYield);

  if (distractorSelected.length > 0) {
    findings.push({
      genomeId: 'EG-OB-03',
      severity: 'high',
      label: `Flat / Literal Distractor Quote Selected (${distractorSelected.length})`,
      detail: distractorSelected
        .map(
          (d) =>
            `“${d.quoteText}” — ${d.distractorReason ?? 'literal plot statement with weak figurative connotation.'}`
        )
        .join(' '),
    });
  }

  const normCombined = normalizeForMatching(combinedResponse);
  const overviewCredited =
    overview.length >= 16 &&
    (weSpec.overviewTargetKeywords.some((kw) =>
      tokenMatchesNormalized(normalizeForMatching(overview), kw)
    ) ||
      READER_EFFECT_RE.test(overview));

  const quoteZoomBreakdown = selectedOptions.map((opt) => {
    const quoteTokens = extractContentTokens(opt.quoteText);
    const hasQuoteMention =
      quoteTokens.some((tok) => normCombined.includes(tok)) ||
      normCombined.includes(normalizeForMatching(opt.quoteText));
    const hasMeaningCue =
      /\b(?:literally|means|refers\s+to|describes|depicts|portrays|shows)\b/i.test(
        analysis
      );
    const hasMeaningOrQuoteRef = hasQuoteMention && (hasMeaningCue || analysis.length >= 80);

    const hasConnotationKeyword = opt.connotationKeywords.some((kw) =>
      tokenMatchesNormalized(normCombined, kw)
    );
    const hasConnotationDepth =
      opt.isHighYield &&
      hasQuoteMention &&
      (hasConnotationKeyword || CONNOTATION_ANALYTICAL_RE.test(analysis));

    const hasReaderEffect =
      opt.isHighYield && hasQuoteMention && READER_EFFECT_RE.test(analysis);

    return {
      quoteId: opt.id,
      quoteText: opt.quoteText,
      isHighYield: opt.isHighYield,
      hasMeaningOrQuoteRef,
      hasConnotationDepth,
      hasReaderEffect,
    };
  });

  const bannedClicheMatches = detectWritersEffectBannedCliches(combinedResponse);
  if (bannedClicheMatches.length > 0) {
    criticalBlockers.push(
      `Banned generic examiner cliché detected (“${bannedClicheMatches[0]}”).`
    );
    findings.push({
      genomeId: 'EG-OB-06',
      severity: 'high',
      label: 'Principal-Examiner Banned Generic Praise',
      detail:
        'Replace empty phrases like “makes the reader want to read on” or “creates a vivid picture” with exact emotional/sensory reader effects.',
      matchedSnippet: bannedClicheMatches[0],
    });
  }

  const overQuotedSpans = detectOverQuotedPassageSpans(analysis, fullPassage, 8);
  if (overQuotedSpans.length > 0) {
    findings.push({
      genomeId: 'EG-OB-03',
      severity: 'high',
      label: 'Full-Sentence Over-Quoting (>8 Words)',
      detail:
        'Trim long copied quotes down to surgical 2–5 word imagery anchors so the examiner sees which exact word creates the effect.',
      matchedSnippet: overQuotedSpans[0],
    });
  }

  const hasTechniqueTerm = TECHNIQUE_TERMS_RE.test(analysis);
  const deepQuoteCount = quoteZoomBreakdown.filter(
    (q) => q.isHighYield && q.hasConnotationDepth && q.hasReaderEffect
  ).length;
  const techniqueOnlyFlagged =
    tokenizeWords(analysis).length >= 12 &&
    ((hasTechniqueTerm &&
      !CONNOTATION_ANALYTICAL_RE.test(analysis) &&
      !READER_EFFECT_RE.test(analysis)) ||
      (hasTechniqueTerm && deepQuoteCount === 0));

  if (techniqueOnlyFlagged) {
    criticalBlockers.push(
      'Technique-spotting without connotation or emotional reader-effect depth.'
    );
    findings.push({
      genomeId: 'EG-OB-03',
      severity: 'high',
      label: 'Feature-Spotting Without Connotation & Effect',
      detail:
        'Naming “metaphor” or “verb” earns Band 2 at best. Unpack literal meaning -> precise connotations -> specific reader emotion.',
    });
  }

  // Raw 0..1 score across Selection (20%), Overview (15%), and 3-Step Zoom Depth (65%)
  const reqCount = Math.max(1, weSpec.requiredQuoteCount);
  const selectionRatio = Math.max(
    0,
    Math.min(1, (highYieldSelected.length - distractorSelected.length * 0.45) / reqCount)
  );

  let zoomPoints = 0;
  for (const item of quoteZoomBreakdown) {
    if (!item.isHighYield) continue;
    if (item.hasMeaningOrQuoteRef) zoomPoints += 0.3;
    if (item.hasConnotationDepth) zoomPoints += 0.4;
    if (item.hasReaderEffect) zoomPoints += 0.3;
  }
  const zoomRatio = Math.min(1, zoomPoints / reqCount);
  const overviewRatio = overviewCredited ? 1 : 0;

  let rawRatio =
    selectionRatio * 0.22 + overviewRatio * 0.13 + zoomRatio * 0.65;
  if (bannedClicheMatches.length > 0) rawRatio -= 0.22;
  if (overQuotedSpans.length > 0) rawRatio -= 0.14;
  if (techniqueOnlyFlagged) rawRatio = Math.min(rawRatio, 0.45);
  if (tokenizeWords(analysis).length < 35) rawRatio = Math.min(rawRatio, 0.5);

  const clampedRatio = Math.max(0, Math.min(1, rawRatio));
  const marksAwarded = Math.round(clampedRatio * weSpec.maxMarks);
  const overallPct = Math.round((marksAwarded / weSpec.maxMarks) * 100);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const writersEffectsBreakdown: OlevelPaper1WritersEffectsResult = {
    marksAwarded,
    maxMarks: weSpec.maxMarks,
    highYieldSelectedCount: highYieldSelected.length,
    distractorSelectedQuotes: distractorSelected.map((d) => d.quoteText),
    overviewCredited,
    quoteZoomBreakdown,
    bannedClicheMatches,
    overQuotedSpans,
    techniqueOnlyFlagged,
    variantEvaluated: 'igcse_0500_holistic',
  };

  return {
    mode: 'writers_effects_zoom',
    marksAwarded,
    maxMarks: weSpec.maxMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed:
      overallPct >= 75 &&
      criticalBlockers.length === 0 &&
      distractorSelected.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    writersEffectsBreakdown,
  };
}

function evaluateModeCSummaryPrecis(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): OlevelPaper1EvaluationResult {
  const sumSpec = spec.summaryPrecisSpec;
  if (!sumSpec) {
    return {
      mode: 'summary_and_precis_compression',
      marksAwarded: 0,
      maxMarks: 20,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing Summary / Précis mark-scheme specification.'],
      triggeredGenomeIds: ['EG-OB-02'],
      findings: [],
    };
  }

  const trackSummaryPolicy = submission.activeExamTrack
    ? resolveOlevelTrackSummaryPolicy(
        submission.activeExamTrack,
        sumSpec.hardWordCeiling,
        sumSpec.requiresPrecisTitle
      )
    : null;
  const effectiveCeiling =
    trackSummaryPolicy?.effectiveCeiling ?? sumSpec.hardWordCeiling;
  const effectiveRequiresTitle =
    trackSummaryPolicy?.requiresTitle ?? sumSpec.requiresPrecisTitle;

  const fullPassageText = spec.paragraphs.map((p) => p.text).join(' ');
  const rawSummary = (submission.summaryText ?? '').trim();
  const explicitTitle = (submission.precisTitle ?? '').trim();

  // If candidate wrote "Title: ..." inside summaryText on precis task, extract cleanly
  let resolvedTitle = explicitTitle;
  let bodyForScoring = rawSummary;
  if (effectiveRequiresTitle && !resolvedTitle) {
    const titleLineMatch = rawSummary.match(/^title\s*:\s*([^\n]+)\n+([\s\S]+)$/i);
    if (titleLineMatch) {
      resolvedTitle = (titleLineMatch[1] ?? '').trim();
      bodyForScoring = (titleLineMatch[2] ?? '').trim();
    }
  }

  const split = splitTextAtWordCeiling(bodyForScoring, effectiveCeiling);
  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  // Score content points strictly BEFORE effectiveCeiling! Points only after cutoff score 0.
  const pointBreakdown: OlevelPaper1SummaryPointResult[] = [];
  let pointsCapturedBeforeCutoff = 0;
  let pointsLostAfterCutoff = 0;

  for (const pt of sumSpec.contentPoints) {
    const hitBefore = matchesKeywordGroups(
      split.scoredSegmentText,
      pt.keywordGroups
    );
    if (hitBefore) {
      pointsCapturedBeforeCutoff += 1;
      pointBreakdown.push({
        id: pt.id,
        label: pt.label,
        paragraphNumber: pt.paragraphNumber,
        status: 'captured_before_cutoff',
      });
    } else if (
      split.wordsOverCeiling > 0 &&
      matchesKeywordGroups(bodyForScoring, pt.keywordGroups)
    ) {
      pointsLostAfterCutoff += 1;
      pointBreakdown.push({
        id: pt.id,
        label: pt.label,
        paragraphNumber: pt.paragraphNumber,
        status: 'lost_after_cutoff',
      });
    } else {
      pointBreakdown.push({
        id: pt.id,
        label: pt.label,
        paragraphNumber: pt.paragraphNumber,
        status: 'missed',
      });
    }
  }

  const readingContentMarks = Math.min(
    sumSpec.maxReadingMarks,
    pointsCapturedBeforeCutoff
  );

  // Cutoff overflow penalty & blocker (EG-OB-02)
  if (split.wordsOverCeiling > 0) {
    const lostMsg =
      pointsLostAfterCutoff > 0
        ? ` — ${pointsLostAfterCutoff} content point${pointsLostAfterCutoff === 1 ? '' : 's'} lost past ${effectiveCeiling}w Examiner Cutoff Line!`
        : '.';
    criticalBlockers.push(
      `Summary exceeded ${effectiveCeiling}-word hard ceiling by +${split.wordsOverCeiling} words${lostMsg}`
    );
    findings.push({
      genomeId: 'EG-OB-02',
      severity: 'high',
      label: `Lost Past ${effectiveCeiling}w Examiner Cutoff Line (+${split.wordsOverCeiling}w)`,
      detail: `Excess material past ${effectiveCeiling} words triggers Cambridge Table R (R5 excess-material cap) & Table W (W2 concision) penalties; Mualim enforces a strict ${effectiveCeiling}-word cutoff so points after word ${effectiveCeiling} score 0 marks.`,
      matchedSnippet: split.cutoffOverflowText.slice(0, 72),
    });
  }

  // Bullet-point format check (EG-OB-02)
  const hasBulletFormatting = /^\s*(?:[-*•]|\d+[.)])\s+/m.test(bodyForScoring);
  if (hasBulletFormatting) {
    criticalBlockers.push(
      'Bullet-point or numbered notes are disqualified from top Writing Concision bands — write continuous connected prose.'
    );
    findings.push({
      genomeId: 'EG-OB-02',
      severity: 'high',
      label: 'Bullet / List Format Used Instead of Continuous Prose',
      detail:
        'Convert bulleted notes into one cohesive, continuous own-words paragraph.',
    });
  }

  // Own-words verbatim lift audit (EG-OB-01)
  const liftedSpans = detectConsecutiveContentWordLifts(
    split.scoredSegmentText,
    fullPassageText,
    4
  );
  if (liftedSpans.length > 0) {
    if (liftedSpans.length >= 2) {
      criticalBlockers.push(
        `Repeated verbatim lifting from passage (${liftedSpans.length} copied spans).`
      );
    }
    findings.push({
      genomeId: 'EG-OB-01',
      severity: 'high',
      label: `Verbatim Passage Lifting (${liftedSpans.length} span${liftedSpans.length === 1 ? '' : 's'})`,
      detail:
        'Paraphrase source sentences into fresh compressed syntax instead of lifting 4+ consecutive content words.',
      matchedSnippet: liftedSpans[0],
    });
  }

  // Distractor / anecdote / stat traps (EG-OB-11)
  const normBody = normalizeForMatching(bodyForScoring);
  const distractorTrapHits: string[] = [];
  for (const trap of sumSpec.distractorTraps) {
    if (
      trap.triggerKeywords.some((kw) => tokenMatchesNormalized(normBody, kw))
    ) {
      distractorTrapHits.push(`${trap.label} (${trap.explanation})`);
    }
  }
  if (distractorTrapHits.length > 0) {
    findings.push({
      genomeId: 'EG-OB-11',
      severity: 'medium',
      label: `Unnecessary Example / Distractor Included (${distractorTrapHits.length})`,
      detail: distractorTrapHits.join(' '),
    });
  }

  // Personal opinion / first-person injection (EG-OB-11)
  const hasOpinionInjection = SUMMARY_OPINION_INJECTION_RE.test(bodyForScoring);
  if (hasOpinionInjection) {
    criticalBlockers.push(
      'First-person opinion or personal commentary injected into an objective summary/précis.'
    );
    findings.push({
      genomeId: 'EG-OB-11',
      severity: 'high',
      label: 'Personal Opinion Injected Into Objective Summary',
      detail:
        'Keep strict third-person objectivity — never add “I think”, “in my opinion”, or policy advice outside the passage.',
    });
  }

  // FBISE / BISE 1/3 Précis Title validation
  let precisTitleValid: boolean | null = null;
  let precisTitleFeedback: string | undefined;
  if (effectiveRequiresTitle) {
    const titleAudit = validatePrecisTitle(resolvedTitle);
    precisTitleValid = titleAudit.valid;
    precisTitleFeedback = titleAudit.feedback;
    if (!titleAudit.valid) {
      criticalBlockers.push(titleAudit.feedback);
      findings.push({
        genomeId: 'EG-OB-11',
        severity: 'high',
        label: 'Invalid or Missing FBISE/BISE Précis Title',
        detail: titleAudit.feedback,
      });
    }
  }

  // Compute Writing Concision & Cohesion Marks (/maxWritingMarks, typically /10)
  const cohesionHits = (
    split.scoredSegmentText.match(SUMMARY_COHESION_MARKERS_RE) ?? []
  ).length;
  let writingMarks =
    split.totalWordCount < Math.max(25, Math.round(sumSpec.recommendedMinWords * 0.45))
      ? 2
      : readingContentMarks >= 8
        ? 9
        : readingContentMarks >= 6
          ? 8
          : readingContentMarks >= 4
            ? 6
            : 4;

  if (cohesionHits >= 3 && liftedSpans.length === 0 && !hasBulletFormatting) {
    writingMarks += 1;
  }
  if (split.wordsOverCeiling > 0) {
    writingMarks -= split.wordsOverCeiling > 15 ? 3 : 2;
  }
  if (hasBulletFormatting) writingMarks -= 4;
  if (liftedSpans.length > 0) writingMarks -= Math.min(4, liftedSpans.length * 2);
  if (distractorTrapHits.length > 0) writingMarks -= Math.min(2, distractorTrapHits.length);
  if (hasOpinionInjection) writingMarks -= 2;
  if (effectiveRequiresTitle && precisTitleValid === false) writingMarks -= 2;

  const writingConcisionMarks = Math.max(
    0,
    Math.min(sumSpec.maxWritingMarks, writingMarks)
  );
  const maxTotalMarks = sumSpec.maxReadingMarks + sumSpec.maxWritingMarks;
  const totalMarks = readingContentMarks + writingConcisionMarks;
  const overallPct =
    maxTotalMarks > 0 ? Math.round((totalMarks / maxTotalMarks) * 100) : 0;
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const summaryBreakdown: OlevelPaper1SummaryResult = {
    readingContentMarks,
    maxReadingMarks: sumSpec.maxReadingMarks,
    writingConcisionMarks,
    maxWritingMarks: sumSpec.maxWritingMarks,
    totalMarks,
    maxTotalMarks,
    totalWordCount: split.totalWordCount,
    hardWordCeiling: effectiveCeiling,
    wordsOverCeiling: split.wordsOverCeiling,
    scoredSegmentText: split.scoredSegmentText,
    cutoffOverflowText: split.cutoffOverflowText,
    pointsCapturedBeforeCutoff,
    pointsLostAfterCutoff,
    pointBreakdown,
    distractorTrapHits,
    liftedSpans,
    hasBulletFormatting,
    hasOpinionInjection,
    precisTitleValid,
    precisTitleFeedback,
  };

  return {
    mode: 'summary_and_precis_compression',
    marksAwarded: totalMarks,
    maxMarks: maxTotalMarks,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed: overallPct >= 75 && criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    summaryBreakdown,
  };
}

export function evaluateOlevelPaper1Submission(
  spec: OlevelPaper1StudioSpec,
  submission: OlevelPaper1SubmissionPayload
): OlevelPaper1EvaluationResult {
  if (spec.mode === 'comprehension_and_attitude') {
    return evaluateModeAComprehension(spec, submission);
  }
  if (spec.mode === 'writers_effects_zoom') {
    return evaluateModeBWritersEffects(spec, submission);
  }
  return evaluateModeCSummaryPrecis(spec, submission);
}
