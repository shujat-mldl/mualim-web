/**
 * Pure, deterministic (<2ms), client-safe Retrieval-Induced 15-Second Spoken
 * Repair Evaluator (Wave DEPTH-4, Gap T1).
 *
 * Used across Career, OET, and IELTS Spaced Error-Genome Vaults to verify
 * that a learner can actively PRODUCE the repaired English phrasing aloud
 * (especially at the final 14-day mastery graduation rung) without relapsing
 * into vertical-specific L2 interference habits.
 */

export type SpokenRecallRepairVertical = 'career' | 'oet' | 'ielts' | 'olevel';

export interface SpokenRecallRepairInput {
  spokenTranscript: string;
  targetModelAnswer: string;
  durationSec?: number;
  vertical: SpokenRecallRepairVertical;
}

export interface SpokenRecallRepairResult {
  passed: boolean;
  coveragePct: number;
  matchedConcepts: string[];
  missingConcepts: string[];
  relapseAlerts: string[];
  coachingNote: string;
}

const STOP_WORDS = new Set<string>([
  'that',
  'this',
  'with',
  'from',
  'have',
  'been',
  'were',
  'what',
  'when',
  'where',
  'your',
  'their',
  'there',
  'they',
  'them',
  'then',
  'than',
  'about',
  'into',
  'onto',
  'over',
  'under',
  'will',
  'would',
  'could',
  'should',
  'shall',
  'some',
  'more',
  'most',
  'very',
  'just',
  'also',
  'only',
  'such',
  'make',
  'made',
  'does',
  'done',
  'doing',
  'which',
  'while',
  'after',
  'before',
  'because',
  'since',
  'through',
  'during',
  'between',
  'without',
  'within',
  'across',
  'being',
  'having',
  'other',
  'each',
  'both',
  'much',
  'many',
  'here',
  'these',
  'those',
  'option',
  'choice',
  'answer',
  'using',
]);

function stemToken(token: string): string {
  const clean = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length >= 5) return clean.slice(0, 5);
  return clean;
}

function isolateTargetRepairPhrase(rawTarget: string): string {
  const withoutPrefix = rawTarget
    .trim()
    .replace(/^\s*(?:option\s+[a-d]|[a-d])\s*[:.)-]\s*/i, '')
    .trim();

  // If the option wraps an explicit spoken example inside quotes, isolate it when substantial
  const quoted = withoutPrefix.match(/["“]([^"”]{12,})["”]/);
  const candidate = quoted && quoted[1] ? quoted[1] : withoutPrefix;

  const withoutParens = candidate
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const parenWordCount = withoutParens.split(/\s+/).filter(Boolean).length;
  return parenWordCount >= 3 ? withoutParens : candidate.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractTokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9']+/g) ?? [])
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter((t) => t.length > 0);
}

function extractSubstantiveConcepts(text: string): string[] {
  const tokens = extractTokens(text);
  const seenStems = new Set<string>();
  const concepts: string[] = [];

  for (const tok of tokens) {
    if (tok.length < 4 || STOP_WORDS.has(tok)) continue;
    const stem = stemToken(tok);
    if (!seenStems.has(stem)) {
      seenStems.add(stem);
      concepts.push(tok);
    }
  }

  // Fallback for ultra-short target answers with few >=4-char content words
  if (concepts.length === 0) {
    for (const tok of tokens) {
      if (tok.length >= 3 && !STOP_WORDS.has(tok) && !seenStems.has(tok)) {
        seenStems.add(tok);
        concepts.push(tok);
      }
    }
  }

  return concepts;
}

const CAREER_ACTION_WE_RE =
  /\bwe\s+(?:built|fixed|designed|decided|migrated|wrote|tested|solved|led|handled|deployed|investigated|checked|created|managed|changed|refactored|implemented)\b/gi;
const CAREER_PERSONAL_I_RE =
  /\bi\s+(?:built|fixed|designed|decided|migrated|wrote|tested|solved|led|handled|deployed|investigated|checked|created|managed|owned|architected|cut|reduced|ran|proposed|negotiated|escalated|refactored|implemented|recommend|chose|verified|delivered)\b/i;

const OET_CLINICAL_JARGON_TERMS = [
  'hypertension',
  'myocardial infarction',
  'dyspnoea',
  'dyspnea',
  'hyperglycaemia',
  'hyperglycemia',
  'nephropathy',
  'analgesia',
  'anticoagulant',
  'contraindicated',
  'tachycardia',
  'oedema',
  'edema',
];
const OET_LAY_EXPLAINER_RE =
  /\b(?:means|in\s+plain\s+terms|which\s+is|high\s+blood\s+pressure|heart\s+attack|shortness\s+of\s+breath|blood\s+thinner|pain\s+relief|swelling|fast\s+heartbeat)\b/i;

function detectVerticalRelapses(
  spoken: string,
  target: string,
  vertical: SpokenRecallRepairVertical
): string[] {
  const alerts: string[] = [];

  if (vertical === 'career') {
    if (/\brespected\s+(?:sir|madam)\b/i.test(spoken)) {
      alerts.push(
        'Drop legacy honorifics ("Respected Sir/Madam") — speak as an executive peer.'
      );
    }
    if (
      /\bsorry\s+(?:to\s+bother|for\s+bothering|to\s+disturb|for\s+asking|to\s+ask)\b/i.test(
        spoken
      )
    ) {
      alerts.push(
        'Remove pre-apologies ("sorry to bother") that weaken executive parity.'
      );
    }
    if (/\bmistakes\s+were\s+made\b/i.test(spoken)) {
      alerts.push(
        'Replace passive evasion ("mistakes were made") with direct active first-person ownership.'
      );
    }
    CAREER_ACTION_WE_RE.lastIndex = 0;
    const weActionMatches = spoken.match(CAREER_ACTION_WE_RE) ?? [];
    const targetRequiresWe = /\bwe\b/i.test(target) && !/\bi\b/i.test(target);
    if (
      weActionMatches.length > 0 &&
      !CAREER_PERSONAL_I_RE.test(spoken) &&
      !targetRequiresWe
    ) {
      alerts.push(
        'Action-clause "we"-masking detected — own the key decision or execution step with "I".'
      );
    }
  } else if (vertical === 'oet') {
    if (/\byou\s+(?:won'?t|will\s+not|wouldn'?t)\s+understand\b/i.test(spoken)) {
      alerts.push(
        'Avoid dismissive bedside phrasing ("you won’t understand") — explain gently in plain English.'
      );
    }
    if (
      /\b(?:just\s+comply|you\s+must\s+comply|non-?compliant)\b/i.test(spoken)
    ) {
      alerts.push(
        'Avoid authoritarian compliance phrasing ("just comply" / "non-compliant") — use collaborative options.'
      );
    }
    const lowerSpoken = spoken.toLowerCase();
    const jargonHits = OET_CLINICAL_JARGON_TERMS.filter((term) =>
      lowerSpoken.includes(term)
    );
    if (jargonHits.length >= 2 && !OET_LAY_EXPLAINER_RE.test(spoken)) {
      alerts.push(
        `Unexplained clinical jargon cluster (${jargonHits.slice(0, 2).join(', ')}) — translate into plain lay English.`
      );
    }
  } else if (vertical === 'olevel') {
    if (
      /\brespected\s+(?:sir|madam)\b|\bi\s+beg\s+to\s+state\b|\bkindly\s+do\s+the\s+needful\b/i.test(
        spoken
      )
    ) {
      alerts.push(
        'Drop colonial petition formulas ("Respected Sir", "I beg to state", "kindly do the needful") — use crisp modern Cambridge/Board register.'
      );
    }
    if (
      /\bcope\s+up\s+with\b|\bdiscuss(?:ed|ing|es)?\s+about\b|\breturn(?:ed|ing|s)?\s+back\b|\bgiv(?:e|ing|es|en)\s+an?\s+exam\b/i.test(
        spoken
      )
    ) {
      alerts.push(
        'Replace Pakistani L1 calques ("cope up with", "discuss about", "return back", "give an exam") with natural English ("cope with", "discuss", "return", "sit/take an exam").'
      );
    }
    if (
      /\bcreates?\s+a\s+vivid\s+picture\s+in\s+the\s+reader'?s?\s+mind\b|\bbolt\s+from\s+the\s+blue\b|\bcried\s+rivers\s+of\s+tears\b/i.test(
        spoken
      )
    ) {
      alerts.push(
        'Replace stock examiner-report clichés ("creates a vivid picture...", "bolt from the blue", "cried rivers of tears") with specific connotation or physical restraint.'
      );
    }
  } else {
    if (/\bin\s+a\s+nutshell\b/i.test(spoken)) {
      alerts.push(
        'Avoid memorized filler cliché ("in a nutshell") — synthesize directly in natural academic English.'
      );
    }
    if (/\bevery\s+coin\s+has\s+two\s+sides\b/i.test(spoken)) {
      alerts.push(
        'Avoid memorized cliché ("every coin has two sides") — frame the specific nuanced trade-off directly.'
      );
    }
    if (/\bfrom\s+the\s+dawn\s+of\s+(?:civilization|time|humanity)\b/i.test(spoken)) {
      alerts.push(
        'Avoid memorized cliché ("from the dawn of civilization") — anchor your opening in a concrete modern context.'
      );
    }
  }

  return alerts;
}

export function evaluateSpokenRecallRepair(
  input: SpokenRecallRepairInput
): SpokenRecallRepairResult {
  const cleanSpoken = input.spokenTranscript.trim();
  const isolatedTarget = isolateTargetRepairPhrase(input.targetModelAnswer);

  const spokenTokens = extractTokens(cleanSpoken);
  const targetTokens = extractTokens(isolatedTarget);
  const spokenWordCount = spokenTokens.length;
  const targetWordCount = targetTokens.length;

  const minRequiredWords =
    targetWordCount < 9 ? Math.max(3, Math.ceil(targetWordCount * 0.7)) : 6;
  const meetsWordFloor = spokenWordCount >= minRequiredWords;

  const targetConcepts = extractSubstantiveConcepts(isolatedTarget);
  const spokenStems = new Set(spokenTokens.map(stemToken));

  const matchedConcepts: string[] = [];
  const missingConcepts: string[] = [];

  for (const concept of targetConcepts) {
    const stem = stemToken(concept);
    if (spokenStems.has(stem)) {
      matchedConcepts.push(concept);
    } else {
      missingConcepts.push(concept);
    }
  }

  const conceptCoverageRatio =
    targetConcepts.length > 0
      ? matchedConcepts.length / targetConcepts.length
      : 0;
  const coveragePct = Math.round(conceptCoverageRatio * 100);
  const relapseAlerts = detectVerticalRelapses(
    cleanSpoken,
    isolatedTarget,
    input.vertical
  );

  const passed =
    meetsWordFloor &&
    conceptCoverageRatio >= 0.62 &&
    relapseAlerts.length === 0;

  let coachingNote =
    'Clean retrieval-induced spoken repair verified — ready to lock in long-term mastery!';
  if (relapseAlerts.length > 0) {
    coachingNote = relapseAlerts[0]!;
  } else if (!meetsWordFloor) {
    coachingNote = `Speak the complete repaired line aloud (${spokenWordCount}/${minRequiredWords} words minimum) so muscle memory replaces the old habit.`;
  } else if (conceptCoverageRatio < 0.62) {
    const missingPreview = missingConcepts.slice(0, 3).join(', ');
    coachingNote = missingPreview
      ? `Coverage at ${coveragePct}% (need >= 62%). Re-speak aloud including key anchor words: ${missingPreview}.`
      : `Coverage at ${coveragePct}% (need >= 62%). Re-speak the target repair line clearly.`;
  }

  return {
    passed,
    coveragePct,
    matchedConcepts,
    missingConcepts,
    relapseAlerts,
    coachingNote,
  };
}
