import { detectConsecutiveContentWordLifts } from './paper1-reading-evaluator.ts';
import type {
  OlevelPaper2CalibrationBreakdown,
  OlevelPaper2CalibrationScript,
  OlevelPaper2CompositionBreakdown,
  OlevelPaper2CompositionGenre,
  OlevelPaper2DirectedBreakdown,
  OlevelPaper2DirectedGenre,
  OlevelPaper2EvaluationResult,
  OlevelPaper2RedlineBreakdown,
  OlevelPaper2StudioSpec,
  OlevelPaper2SubmissionPayload,
  OlevelScriptSignalFinding,
} from '../../types/olevel.ts';

/**
 * Deterministic Paper 2 Evaluation Kernel for Cambridge 1123, IGCSE 0500/0510 & FBISE/BISE:
 *  - Mode A: Directed Writing (Dual-Stimulus R3 Counter-Evaluation, Genre Locks, Anti-Lifting, Calque Guard)
 *  - Mode B: Composition & Board Discursive Essay (Descriptive Plot-Drift Guard, Cliché Guard, Tense/SPaG Audit)
 *  - Mode C: Band 3 -> Band 5 Redline Surgery + 6-Script Blind Examiner Calibration Lab
 *
 * Pure, client-safe & server-safe (<2ms). Strictly deterministic with zero privileged DB or external API calls.
 */

const COLONIAL_AND_L1_CALQUES: readonly { label: string; re: RegExp }[] = [
  { label: 'Respected Sir / Madam', re: /\brespected\s+(?:sir|madam)\b/i },
  {
    label: 'I beg to state / humbly request',
    re: /\b(?:most\s+respectfully\s+)?i\s+beg\s+to\s+state\b/i,
  },
  {
    label: 'thanking you in anticipation',
    re: /\bthanking\s+you\s+in\s+anticipation\b/i,
  },
  { label: 'kindly do the needful', re: /\b(?:kindly\s+)?do\s+the\s+needful\b/i },
  { label: 'grant me leave / oblige me', re: /\b(?:grant\s+me\s+leave|highly\s+obliged)\b/i },
  { label: 'cope up with', re: /\bcope\s+up\s+with\b/i },
  { label: 'give an exam', re: /\bgive\s+(?:an?|my|our|the)\s+exam/i },
  { label: 'revert back / return back', re: /\b(?:revert|return)\s+back\b/i },
  { label: 'discuss about', re: /\bdiscuss(?:ed|ing)?\s+about\b/i },
  { label: 'your obedient student', re: /\byour\s+obedient(?:ly)?\s+(?:student|pupil)\b/i },
];

const MELODRAMA_CLICHES: readonly { label: string; re: RegExp }[] = [
  { label: 'bolt from the blue', re: /\bbolt\s+from\s+the\s+blue\b/i },
  { label: 'tears rolled down like pearls', re: /\btears\s+rolled\s+down\s+like\s+pearls\b/i },
  { label: 'blood froze in my veins', re: /\bblood\s+froze\s+in\s+(?:my|his|her)\s+veins\b/i },
  { label: 'it was all a dream', re: /\b(?:realized|realised)\s+it\s+was\s+all\s+a\s+dream\b|\ball\s+a\s+dream\b/i },
  { label: 'alarm rang and I woke up', re: /\balarm\s+(?:rang|went\s+off)\s+and\s+i\s+woke\s+up\b/i },
  { label: 'dark and stormy night', re: /\bdark\s+and\s+stormy\s+night\b/i },
  { label: 'heart skipped a beat', re: /\bheart\s+skipped\s+a\s+beat\b/i },
  { label: 'in the blink of an eye', re: /\bin\s+the\s+blink\s+of\s+an\s+eye\b/i },
  { label: 'pin-drop silence', re: /\bpin[-\s]drop\s+silence\b/i },
  { label: 'cry rivers of tears', re: /\b(?:cried|shed)\s+rivers\s+of\s+tears\b/i },
  { label: 'butterflies in my stomach', re: /\bbutterflies\s+in\s+(?:my|his|her)\s+stomach\b/i },
];

const DESCRIPTIVE_PLOT_DRIFT_PATTERNS: readonly RegExp[] = [
  /\bfirst\s+(?:i|we)\s+(?:woke\s+up|arrived|drove|went)\b/i,
  /\bsuddenly\s+a\s+(?:thief|stranger|robber|car|man)\s+(?:ran|grabbed|jumped|hit|attacked)\b/i,
  /\b(?:the\s+)?police\s+(?:chased|arrived|caught|arrested)\b/i,
  /\bfinally\s+(?:i|we)\s+(?:went|returned|drove)\s+home\b/i,
  /\band\s+then\s+(?:he|she|we|they)\s+(?:ran|chased|fought|escaped|drove|called\s+the\s+police)\b/i,
  /\bhours\s+later\s+(?:we|i)\s+(?:packed|left|celebrated)\b/i,
];

const COMMA_SPLICE_RE =
  /[a-z]{3,},\s+(?:he|she|they|we|it|this|that|there|however|therefore|moreover|furthermore|instead|meanwhile|finally|suddenly)\s+(?:is|are|was|were|has|have|had|can|could|will|would|did|does|made|went|came|said|felt|seemed|shows|causes|creates|became|remained)\b/gi;

const COUNTER_EVALUATION_RE =
  /\b(?:however|although|whereas|while\s+(?:text|some|supporters|critics|proponents)|overlooks?|ignores?|flawed|unrealistic|shortsighted|naive|fails?\s+to\s+(?:account|consider|address)|underestimates?|misleading|weakness|drawback|questionable|concede|nevertheless|despite\s+(?:its|this|these|the)|yet\s+(?:this|such|the)|on\s+closer\s+inspection|outweighs?)\b/i;

const SENSORY_IMAGERY_RE =
  /\b(?:amber|bleach(?:ed|ing)?|brass|cardamom|chalk|chill(?:ed|y)?|clatter(?:ed|ing)?|cool(?:ing)?|crackl(?:ed|ing)?|damp|dripp(?:ed|ing)?|echo(?:ed|ing)?|flicker(?:ed|ing)?|fragrance|fragrant|glare|gleam(?:ed|ing)?|gritty|hiss(?:ed|ing)?|humm(?:ed|ing)?|lanterns?|murmur(?:ed|ing)?|pewter|rattl(?:ed|ing)?|rustl(?:ed|ing)?|scent(?:ed|s)?|shadow(?:ed|s)?|shimmer(?:ed|ing)?|slant(?:ed|ing)?|smoke|spiced|steam(?:ed|ing)?|tang|velvet(?:y)?|warmth|whisper(?:ed|ing)?|drizzle|citrus|saffron|metallic|ash|cedar|tarpaulin|puddles?|glisten(?:ed|ing)?|glint(?:ed|ing)?|glow(?:ed|ing)?|crimson|scarlet|vermilion|ivory|ochre|indigo|pale|muted|hazy|mist(?:y)?|dew(?:y)?|crisp|brisk|humid|drenched|soaked|moist|slippery|weathered|calloused|knotted|braided|woven|stacked|piled|overflowing|cobblestones?|flagstones?|awnings?|canvas|stalls?|crates?|baskets?|petals?|blossoms?|blooms?|stems?|foliage|garlands?|bouquets?|pungent|earthy|perfume|aroma|bruised|crushed|mutter(?:ed|ing)?|barter(?:ed|ing)?|haggl(?:ed|ing)?|clink(?:ed|ing)?|scrap(?:ed|ing)?|splash(?:ed|ing)?|snipp(?:ed|ing)?|clipp(?:ed|ing)?|creak(?:ed|ing)?|rumbl(?:ed|ing)?|drumm(?:ed|ing)?|chim(?:ed|ing)?|daybreak|dawn|twilight|dusk|horizon|balconies|shutters?|archways?|silhouettes?|polished|tarnished|splintered|frayed|taut|delicate|fragile|waxy|glossy|translucent|stillness|hush|rhythm|bustle|hustle)\b/gi;

const OLD_GENERIC_SENSORY_TOKENS = new Set([
  'amber',
  'bleached',
  'bleach',
  'brass',
  'cardamom',
  'chalk',
  'chill',
  'clatter',
  'clattered',
  'clattering',
  'cool',
  'cooling',
  'crackle',
  'crackled',
  'crackling',
  'damp',
  'drip',
  'dripped',
  'dripping',
  'echo',
  'echoed',
  'echoing',
  'flicker',
  'flickered',
  'flickering',
  'fragrance',
  'glare',
  'gleam',
  'gleamed',
  'gleaming',
  'gritty',
  'hiss',
  'hissed',
  'hissing',
  'hum',
  'hummed',
  'humming',
  'lantern',
  'lanterns',
  'murmur',
  'murmured',
  'murmuring',
  'pewter',
  'rattle',
  'rattled',
  'rattling',
  'rustle',
  'rustled',
  'rustling',
  'scent',
  'shadow',
  'shadows',
  'shadowed',
  'shimmer',
  'shimmered',
  'shimmering',
  'slant',
  'slanted',
  'slanting',
  'smoke',
  'spiced',
  'steam',
  'steamed',
  'steaming',
  'tang',
  'velvet',
  'warmth',
  'whisper',
  'whispered',
  'whispering',
  'drizzle',
  'citrus',
  'saffron',
  'metallic',
  'ash',
  'cedar',
  'tarpaulin',
  'puddle',
  'puddles',
]);

const TOPIC_STOP_WORDS = new Set([
  'about',
  'above',
  'across',
  'after',
  'again',
  'against',
  'almost',
  'alone',
  'along',
  'already',
  'also',
  'although',
  'always',
  'among',
  'another',
  'around',
  'because',
  'become',
  'before',
  'began',
  'begin',
  'behind',
  'being',
  'below',
  'beneath',
  'beside',
  'between',
  'beyond',
  'both',
  'bring',
  'brought',
  'called',
  'cannot',
  'choose',
  'chosen',
  'clear',
  'close',
  'closer',
  'come',
  'comes',
  'coming',
  'compose',
  'composition',
  'control',
  'could',
  'describe',
  'descriptive',
  'detail',
  'details',
  'disciplined',
  'does',
  'doing',
  'done',
  'down',
  'during',
  'each',
  'early',
  'either',
  'enough',
  'even',
  'every',
  'everyone',
  'everything',
  'example',
  'first',
  'from',
  'full',
  'further',
  'give',
  'given',
  'going',
  'good',
  'great',
  'have',
  'having',
  'here',
  'hers',
  'herself',
  'high',
  'himself',
  'hold',
  'hour',
  'hours',
  'however',
  'include',
  'inside',
  'instead',
  'into',
  'itself',
  'just',
  'keep',
  'kept',
  'know',
  'known',
  'large',
  'last',
  'later',
  'least',
  'less',
  'like',
  'line',
  'little',
  'long',
  'look',
  'looked',
  'looking',
  'made',
  'make',
  'making',
  'many',
  'mark',
  'marks',
  'might',
  'moment',
  'more',
  'most',
  'move',
  'moved',
  'much',
  'must',
  'narrative',
  'near',
  'need',
  'never',
  'next',
  'none',
  'nothing',
  'notice',
  'often',
  'once',
  'only',
  'open',
  'option',
  'other',
  'others',
  'ours',
  'outside',
  'over',
  'paragraph',
  'part',
  'past',
  'people',
  'piece',
  'place',
  'plan',
  'point',
  'points',
  'possible',
  'present',
  'punctuation',
  'quiet',
  'quite',
  'rather',
  'really',
  'right',
  'said',
  'same',
  'scene',
  'second',
  'seem',
  'seemed',
  'seen',
  'sensory',
  'sentence',
  'several',
  'shall',
  'should',
  'show',
  'shown',
  'side',
  'since',
  'single',
  'slow',
  'slowly',
  'small',
  'some',
  'someone',
  'something',
  'soon',
  'still',
  'story',
  'such',
  'sure',
  'take',
  'taken',
  'target',
  'task',
  'tell',
  'tense',
  'text',
  'texts',
  'than',
  'that',
  'their',
  'them',
  'themselves',
  'then',
  'there',
  'these',
  'they',
  'thing',
  'things',
  'think',
  'this',
  'those',
  'though',
  'three',
  'through',
  'time',
  'title',
  'today',
  'together',
  'told',
  'took',
  'toward',
  'towards',
  'turn',
  'turned',
  'under',
  'until',
  'upon',
  'used',
  'using',
  'very',
  'want',
  'water',
  'well',
  'went',
  'were',
  'what',
  'when',
  'where',
  'whether',
  'which',
  'while',
  'white',
  'whole',
  'whom',
  'whose',
  'wide',
  'will',
  'with',
  'within',
  'without',
  'word',
  'words',
  'work',
  'would',
  'write',
  'writing',
  'written',
  'year',
  'years',
  'your',
  'yours',
  'zero',
  'zone',
]);

const DOMAIN_SEMANTIC_FIELDS: readonly {
  triggers: readonly string[];
  expansion: readonly string[];
}[] = [
  {
    triggers: ['flower', 'marigold', 'jasmine', 'florist', 'wholesale', 'market', 'bazaar', 'fruit', 'spice'],
    expansion: [
      'flower', 'bloom', 'blossom', 'petal', 'florist', 'market', 'bazaar',
      'wholesale', 'sunrise', 'daybreak', 'dawn', 'twilight', 'morning',
      'vendor', 'trader', 'seller', 'merchant', 'stall', 'kiosk', 'awning',
      'canopy', 'garland', 'bouquet', 'wreath', 'jasmine', 'marigold', 'rose',
      'lily', 'tulip', 'carnation', 'orchid', 'stem', 'foliage', 'thorn',
      'basket', 'crate', 'bucket', 'barrow', 'cart', 'porter', 'alley',
      'cobble', 'pavement', 'lane', 'auction', 'haggling', 'bargain',
      'customer', 'buyer', 'dew', 'perfume', 'aroma', 'bunch', 'bundle',
      'shears', 'twine', 'boulevard', 'kerb', 'wicker', 'ribbon',
      'fruit', 'spice', 'mango', 'citrus', 'cardamom', 'cinnamon', 'saffron',
      'turmeric', 'ginger', 'sack', 'scale', 'scales', 'weighing',
    ],
  },
  {
    triggers: ['monsoon', 'rain', 'courtyard', 'thunder', 'storm', 'power', 'blackout', 'dust'],
    expansion: [
      'monsoon', 'rain', 'downpour', 'storm', 'thunder', 'lightning', 'cloud',
      'courtyard', 'veranda', 'verandah', 'rooftop', 'parapet', 'gutter',
      'drainpipe', 'brick', 'pavement', 'umbrella', 'blackout', 'outage',
      'power', 'candle', 'match', 'breeze', 'gust', 'flood', 'soaked',
      'drenched', 'bougainvillea', 'ceiling', 'transformer', 'teapot',
      'dust', 'shutter', 'window', 'gale', 'darkness', 'lantern', 'torch',
    ],
  },
  {
    triggers: ['parcel', 'doorstep', 'station', 'platform', 'train', 'ferry', 'harbour', 'harbor', 'letter', 'departure', 'journey', 'promise', 'gesture'],
    expansion: [
      'parcel', 'package', 'doorstep', 'envelope', 'address', 'courier',
      'letter', 'seal', 'handwriting', 'porch', 'veranda', 'neighbour',
      'neighbor', 'postmark', 'string', 'cardboard', 'station', 'platform',
      'train', 'carriage', 'whistle', 'conductor', 'ticket', 'luggage',
      'suitcase', 'departure', 'arrival', 'harbour', 'harbor', 'ferry',
      'pier', 'dock', 'tide', 'vessel', 'voyage', 'boat', 'port', 'fishing',
      'journey', 'coach', 'highway', 'passenger', 'promise', 'apology',
      'forgive', 'forgiveness', 'brother', 'sister', 'family', 'passport',
      'folder', 'document', 'gesture', 'kindness', 'stranger', 'headlight',
      'lights', 'curve', 'road', 'silence', 'spoke',
    ],
  },
  {
    triggers: ['pottery', 'kiln', 'clay', 'bridge', 'river', 'mist', 'commuter'],
    expansion: [
      'pottery', 'potter', 'kiln', 'kilns', 'clay', 'brick', 'earthenware',
      'terracotta', 'vessel', 'pitcher', 'wheel', 'glaze', 'ash', 'ember',
      'chimney', 'smoke', 'courtyard', 'yard', 'twilight', 'dusk', 'cooling',
      'bridge', 'girder', 'steel', 'river', 'current', 'waterfront', 'mist',
      'fog', 'commuter', 'bicycle', 'headlamp', 'traffic', 'railing', 'arch',
    ],
  },
  {
    triggers: ['bookshop', 'library', 'clock', 'watchmaker', 'workshop', 'repair', 'key', 'clinic', 'school', 'campus', 'canteen', 'phone', 'pouch', 'solar', 'water', 'team', 'object'],
    expansion: [
      'bookshop', 'shelf', 'shelves', 'volume', 'spine', 'paperback', 'ink',
      'manuscript', 'workshop', 'clock', 'watchmaker', 'gear', 'spring',
      'key', 'lock', 'workbench', 'tool', 'clinic', 'ward', 'corridor',
      'classroom', 'campus', 'school', 'library', 'exam', 'hall',
      'auditorium', 'student', 'teacher', 'principal', 'canteen', 'mobile',
      'phone', 'pouch', 'commuter', 'parent', 'bus', 'traffic', 'helmet',
      'solar', 'electricity', 'energy', 'community', 'volunteer', 'water',
      'conservation', 'rainwater', 'rooftop', 'generator', 'midnight', 'repair',
      'wrench', 'cable', 'team', 'effort', 'borrowed', 'misunderstanding',
      'forgotten', 'returned', 'returning', 'smartphone', 'reader', 'reading',
    ],
  },
];

const HARD_OFF_DOMAIN_TECHNICAL_RE =
  /\b(?:titration|burette|pipette|hydrochloric|molarity|reagent|stoichiometry|precipitate|alkali|sulfuric|sulphuric|electrolyte|beaker|conical\s+flask|chemistry|laboratory|catalyst|hydroxide|ph\s+meter|sql|database|javascript|typescript|kubernetes|docker|compiler|algorithm|polynomial|quadratic|mitosis|meiosis|chromosome|photosynthesis|electromagnetic|thermodynamics|resistor|capacitor|voltage|microprocessor|boolean|recursion)\b/gi;

const KNOWN_NONSENSE_WORD_RE =
  /^(?:blorp\w*|zibbl\w*|florp\w*|glorp\w*|snorf\w*|snarg\w*|vlorp\w*|klorg\w*|zorf\w*|fribbl\w*|wuzzl\w*|splorf\w*|plonk\w*|quux\w*|asdf\w*|qwerty\w*|zxcv\w*|lorem|ipsum|dolor|consectetur|adipiscing|gibber\w*|blarg\w*|flurb\w*|zog\w*|glimb\w*|snazzl\w*|quibbl\w*)$/i;

const IMPOSSIBLE_ENGLISH_BIGRAM_RE =
  /(?:qx|qz|zx|zj|jq|vq|wq|xj|zk|bx|cf|cj|cv|cx|fb|fg|fj|fp|fv|fx|fz|gc|gj|gv|gx|gz|hb|hc|hf|hg|hj|hk|hp|hq|hv|hx|hz|jb|jc|jd|jf|jg|jh|jk|jl|jm|jn|jp|jr|js|jt|jv|jw|jx|jz|kc|kf|kg|kj|kp|kq|kv|kx|kz|mx|mz|pb|pc|pd|pf|pg|pj|pk|pq|pv|pw|px|pz|qb|qc|qd|qf|qg|qh|qj|qk|ql|qm|qn|qp|qr|qs|qt|qv|qw|qy|vb|vc|vd|vf|vg|vh|vj|vk|vl|vm|vn|vp|vq|vr|vs|vt|vw|vx|vz|wc|wd|wf|wg|wj|wk|wm|wp|wq|wv|wx|wz|xb|xd|xf|xg|xj|xk|xl|xm|xn|xq|xr|xs|xv|xw|xz|zb|zc|zd|zf|zg|zj|zk|zm|zn|zp|zq|zr|zs|zt|zv|zw|zx)/i;

const REAL_DOUBLE_B_Z_LE_WORDS = new Set([
  'bubble', 'bubbles', 'bubbled', 'bubbling',
  'pebble', 'pebbles', 'pebbled',
  'cobble', 'cobbles', 'cobbled', 'cobblestone', 'cobblestones',
  'rubble', 'stubble', 'nibble', 'nibbles', 'nibbled', 'nibbling',
  'scribble', 'scribbles', 'scribbled', 'scribbling',
  'dribble', 'dribbles', 'dribbled', 'dribbling',
  'wobble', 'wobbles', 'wobbled', 'wobbling',
  'gobble', 'gobbles', 'gobbled', 'gobbling',
  'hobble', 'hobbles', 'hobbled', 'hobbling',
  'puzzle', 'puzzles', 'puzzled', 'puzzling',
  'muzzle', 'muzzles', 'muzzled',
  'nozzle', 'nozzles',
  'drizzle', 'drizzles', 'drizzled', 'drizzling',
  'fizzle', 'fizzles', 'fizzled', 'fizzling',
  'sizzle', 'sizzles', 'sizzled', 'sizzling',
  'dazzle', 'dazzles', 'dazzled', 'dazzling',
  'guzzle', 'guzzles', 'guzzled', 'guzzling',
  'nuzzle', 'nuzzles', 'nuzzled', 'nuzzling',
  'embezzle', 'embezzled',
]);

function isSuspiciousGibberishWord(rawWord: string): boolean {
  const w = rawWord.toLowerCase();
  if (w.length < 4) return false;
  if (KNOWN_NONSENSE_WORD_RE.test(w)) return true;
  if (!/[aeiouy]/.test(w)) return true;
  if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(w)) return true;
  if (/[aeiou]{4,}/.test(w)) return true;
  if (/(.)\1\1/.test(w)) return true;
  if (IMPOSSIBLE_ENGLISH_BIGRAM_RE.test(w)) return true;
  if (/(?:bb|zz)l(?:e|es|ed|ing)$/.test(w) && !REAL_DOUBLE_B_Z_LE_WORDS.has(w)) {
    return true;
  }
  if (/(?:orp|orf|urb|ulg|onk|arg|org)(?:s|ed|ing)?$/.test(w) && !/^(?:corps?|absorb|suburb|curb|disturb|perturb|turban|urban|cargo|target|margin|large|charge|barge|organ|forget|forgive|forged?|gorge|morgan|sorghum|stork|work|monk|honk)/.test(w)) {
    return true;
  }
  return false;
}

function toTopicStem(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length < 4) return clean;
  const stripped = clean.replace(/(?:ings?|ies|ied|ed|es|ly|s)$/, '');
  const base = stripped.length >= 4 ? stripped : clean;
  return base.slice(0, Math.min(base.length, 5));
}

/**
 * Pure Tier-1 anti-gaming detector evaluating gibberish / lexical collapse and
 * prompt-domain topic coherence against the task prompt, stimulus texts, planner
 * cues, and domain semantic fields (excluding generic sensory tokens so keyword
 * stuffing alone cannot spoof topic relevance).
 */
export function assessPromptCoherenceAndGibberish(
  draftText: string,
  referenceTexts: readonly string[]
): {
  gibberishRatio: number;
  isGibberish: boolean;
  topicOverlapCount: number;
  hasReferenceDomain: boolean;
  isOffTopic: boolean;
  isOffTopicOrGibberish: boolean;
} {
  const alphaWords = (draftText.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    Boolean
  );
  const totalAlpha = alphaWords.length;
  const words4Plus = alphaWords.filter((w) => w.length >= 4);

  let suspiciousCount = 0;
  for (const w of words4Plus) {
    if (isSuspiciousGibberishWord(w)) {
      suspiciousCount += 1;
    }
  }
  const gibberishRatio =
    words4Plus.length > 0
      ? Number((suspiciousCount / words4Plus.length).toFixed(3))
      : 0;

  const uniqueAlphaCount = new Set(alphaWords).size;
  const uniqueLexicalRatio = totalAlpha > 0 ? uniqueAlphaCount / totalAlpha : 1;

  const isGibberish =
    (words4Plus.length >= 8 && gibberishRatio > 0.16) ||
    (totalAlpha >= 40 && uniqueLexicalRatio < 0.28);

  // Build prompt-domain stems from reference texts + matched semantic fields
  const combinedRef = referenceTexts.join(' ');
  const refAlpha = (combinedRef.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    (w) =>
      w.length >= 4 &&
      !TOPIC_STOP_WORDS.has(w) &&
      !OLD_GENERIC_SENSORY_TOKENS.has(w)
  );

  const domainStems = new Set<string>();
  for (const w of refAlpha) {
    domainStems.add(toTopicStem(w));
  }

  const refLower = combinedRef.toLowerCase();
  for (const field of DOMAIN_SEMANTIC_FIELDS) {
    const matchedTrigger = field.triggers.some((trig) =>
      refLower.includes(trig)
    );
    if (matchedTrigger) {
      for (const word of field.expansion) {
        if (!OLD_GENERIC_SENSORY_TOKENS.has(word)) {
          domainStems.add(toTopicStem(word));
        }
      }
    }
  }

  const hasReferenceDomain = domainStems.size >= 5;

  const draftContentStems = new Set<string>();
  for (const w of words4Plus) {
    if (TOPIC_STOP_WORDS.has(w) || OLD_GENERIC_SENSORY_TOKENS.has(w)) continue;
    if (isSuspiciousGibberishWord(w)) continue;
    draftContentStems.add(toTopicStem(w));
  }

  let topicOverlapCount = 0;
  for (const stem of draftContentStems) {
    if (domainStems.has(stem)) {
      topicOverlapCount += 1;
    }
  }

  // Hard off-domain technical intrusions not present in the reference prompt
  const refTechMatches = new Set(
    (combinedRef.toLowerCase().match(HARD_OFF_DOMAIN_TECHNICAL_RE) ?? []).map(
      (m) => m.toLowerCase()
    )
  );
  const draftTechMatches = (
    draftText.toLowerCase().match(HARD_OFF_DOMAIN_TECHNICAL_RE) ?? []
  ).filter((m) => !refTechMatches.has(m.toLowerCase()));
  const hardIntrusionCount = new Set(draftTechMatches).size;

  const isOffTopic =
    totalAlpha >= 35 &&
    hasReferenceDomain &&
    (topicOverlapCount < 2 ||
      (hardIntrusionCount >= 3 && topicOverlapCount < 6));

  return {
    gibberishRatio,
    isGibberish,
    topicOverlapCount,
    hasReferenceDomain,
    isOffTopic,
    isOffTopicOrGibberish: isGibberish || isOffTopic,
  };
}

const PAST_NARRATION_VERBS_RE =
  /\b(?:walked|stepped|looked|watched|whispered|glanced|heard|felt|knew|stood|turned|opened|closed|rushed|waited|grabbed|dropped|checked|held|sat|moved|climbed|paused|stared|reached)\b/gi;

const PRESENT_NARRATION_VERBS_RE =
  /\b(?:walks|steps|looks|watches|whispers|glances|hears|feels|knows|stands|turns|opens|closes|rushes|runs|waits|grabs|drops|checks|holds|sits|moves|climbs|pauses|stares|reaches)\b|\b(?:i|we)\s+(?:walk|step|look|watch|whisper|glance|hear|feel|know|stand|turn|open|close|rush|run|wait|grab|drop|check|hold|sit|move|climb|pause|stare|reach)\b/gi;

export const OLEVEL_PAPER2_CALIBRATION_SCRIPTS: readonly OlevelPaper2CalibrationScript[] = [
  {
    id: 'cal-dw-d',
    category: 'directed_writing',
    examLabel: 'Cambridge 1123 Paper 2 Sec A · Assembly Speech (25 Marks)',
    taskSummary:
      'Deliver a persuasive school-assembly speech evaluating whether schools should replace competitive prize days with community engineering sprints.',
    candidateExcerpt:
      'Dear Sir and Respected Principal, I beg to state that both articles have good points and bad points. Text 1 says competitive prize days celebrate high academic excellence and motivate disciplined scholars to study hard. Text 2 says community engineering sprints teach teamwork and help local neighbourhoods solve water problems. Therefore both ideas are nice and maybe schools can think about both of them. Thanking you in anticipation, your obedient student.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 4,
    officialWritingOrStyleMarks: 7,
    officialTotalMarks: 11,
    officialGradeLabel: 'Grade D (11/25)',
    rationaleOptions: [
      'Wrong genre format (colonial letter instead of speech), heavy verbatim lifting, and neutral fence-sitting with zero R3 counter-evaluation.',
      'Band 5 authoritative speech that challenges hidden assumptions in both stimulus texts cleanly.',
      'Only loses 2 marks for being slightly above 350 words.',
    ],
    correctRationale:
      'Wrong genre format (colonial letter instead of speech), heavy verbatim lifting, and neutral fence-sitting with zero R3 counter-evaluation.',
    examinerCommentary:
      'Opening an assembly speech with "Dear Sir... I beg to state... your obedient student" destroys W4 register, while "both ideas are nice" leaves R3 evaluation completely untouched (EG-OB-05 + EG-OB-08).',
  },
  {
    id: 'cal-dw-b',
    category: 'directed_writing',
    examLabel: 'Cambridge 1123 Paper 2 Sec A · Formal Letter to Municipal Director (25 Marks)',
    taskSummary:
      'Write a formal letter evaluating two contrasting proposals on morning school-bus corridors and parking bans outside campus gates.',
    candidateExcerpt:
      'Respected Sir, I am writing to share concerns about morning traffic congestion outside city schools. Shopkeepers worry that banning kerbside parking between 7:15 and 8:15 a.m. will reduce walk-in customers, however parents point out that double-parked cars force twelve-year-olds into fast bus lanes. Students cannot cope up with arriving exhausted after sitting in gridlock for forty minutes. I request you to review both sides fairly and build safe drop-off zones soon. Yours sincerely, Amina Tariq.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 6,
    officialWritingOrStyleMarks: 10,
    officialTotalMarks: 16,
    officialGradeLabel: 'Grade B (16/25)',
    rationaleOptions: [
      'Competent paraphrase of both viewpoints, but capped at Band 3 by colonial/L1 calques ("Respected Sir", "cope up with"), a comma splice, and shallow evaluation.',
      'Fails completely because it mentions shopkeepers.',
      'Scores 24/25 A* because it uses modern diplomatic register and deep statistical evaluation.',
    ],
    correctRationale:
      'Competent paraphrase of both viewpoints, but capped at Band 3 by colonial/L1 calques ("Respected Sir", "cope up with"), a comma splice, and shallow evaluation.',
    examinerCommentary:
      'Solid mid-band script: understands both texts in own words, yet "Respected Sir", "cope up with", the comma splice before "however", and lack of sharp rebuttal against shopkeepers’ off-peak hours cap it at 16/25.',
  },
  {
    id: 'cal-dw-astar',
    category: 'directed_writing',
    examLabel: 'Cambridge 1123 Paper 2 Sec A · Structured Formal Report (25 Marks)',
    taskSummary:
      'Write a Principal-commissioned formal report evaluating canteen nutrition reforms and a single-use plastic bottle ban.',
    candidateExcerpt:
      'Report on Campus Canteen Reform and Plastic Reduction\n\nPurpose and Scope\nThis report evaluates two competing proposals regarding school canteen menus and bottled drinks for the upcoming term.\n\nEvaluation of Vendor Objections\nWhile kiosk contractors warn that replacing sugary bottled sodas with filtered steel dispensers will depress daily margins, their estimate overlooks a crucial pattern from the parent survey: over seventy percent of families currently send home-packed drinks solely because healthy campus options are unavailable. Offering chilled lemon-mint dispensers and whole-grain wraps would recapture lost custom rather than shrink revenue.\n\nPractical Risks and Phased Recommendations\nAdmittedly, an abrupt overnight ban without installing maintenance filters would invite student frustration; consequently, the committee recommends a four-week transition: installing four audited water stations first, renegotiating stall rent modestly during Term 1, and banning disposable plastic bottles from Week 5.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 9,
    officialWritingOrStyleMarks: 14,
    officialTotalMarks: 23,
    officialGradeLabel: 'Grade A* (23/25)',
    rationaleOptions: [
      'Band 5 mastery: crisp report subheadings, incisive R3 exposure of the vendors’ flawed revenue assumption, practical concession, and disciplined semicolon/colon control.',
      'Weak Grade C script because formal reports must never use subheadings.',
      'Loses 10 marks because it fails to start with "Respected Principal".',
    ],
    correctRationale:
      'Band 5 mastery: crisp report subheadings, incisive R3 exposure of the vendors’ flawed revenue assumption, practical concession, and disciplined semicolon/colon control.',
    examinerCommentary:
      'Textbook Band 5 Directed Writing: authentic objective report register, directly dismantles a hidden assumption in Text 1, concedes a practical transition risk, and showcases mature punctuation.',
  },
  {
    id: 'cal-comp-d',
    category: 'composition',
    examLabel: 'Cambridge 1123 Paper 2 Sec B · Descriptive Composition (25 Marks)',
    taskSummary: 'Describe a busy marketplace at dawn before the heat rises.',
    candidateExcerpt:
      'First I woke up early at five o’clock and drove with my cousin to the fruit market. We bought two kilos of mangoes from an old vendor, he was very kind. Suddenly a thief grabbed a lady’s purse and ran past the spice stalls! Everybody shouted loudly and the police chased him down the street until they caught him behind a truck. Finally we went home safely and drank cold juice. It was an unforgettable adventure.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 4,
    officialWritingOrStyleMarks: 7,
    officialTotalMarks: 11,
    officialGradeLabel: 'Grade D (11/25)',
    rationaleOptions: [
      'Severe Descriptive-to-Narrative Plot Drift (EG-OB-04): turns an atmospheric scene into a thief-chase action story with flat sensory detail and comma splices.',
      'Band 5 atmospheric description anchored across four shifting sensory zones.',
      'Loses marks only because it did not mention weather.',
    ],
    correctRationale:
      'Severe Descriptive-to-Narrative Plot Drift (EG-OB-04): turns an atmospheric scene into a thief-chase action story with flat sensory detail and comma splices.',
    examinerCommentary:
      'Cambridge examiners cap Descriptive essays that collapse into sequential action plots ("First I woke up... suddenly a thief... finally we went home") in Band 2 (EG-OB-04).',
  },
  {
    id: 'cal-comp-b',
    category: 'composition',
    examLabel: 'Cambridge 1123 Paper 2 Sec B · Narrative Composition (25 Marks)',
    taskSummary: 'Write a story about a moment when a quiet decision changed everything.',
    candidateExcerpt:
      'I stepped onto the crowded platform clutching the sealed letter. Suddenly, like a bolt from the blue, the departure whistle echoed through the hall. Tears rolled down like pearls as my blood froze in my veins. I run toward the blue carriage and hand the conductor my ticket, while my brother watched from the gate. Then my alarm rang and I woke up realizing it was all a dream.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 6,
    officialWritingOrStyleMarks: 10,
    officialTotalMarks: 16,
    officialGradeLabel: 'Grade B (16/25)',
    rationaleOptions: [
      'Readable premise undermined by stacked academy clichés ("bolt from the blue", "all a dream") and an abrupt past-to-present tense slide ("stepped" -> "run/hand").',
      'Pure Band 5 A* narrative with restrained emotion and spotless tense control.',
      'Fails because narratives must always be written in the third person.',
    ],
    correctRationale:
      'Readable premise undermined by stacked academy clichés ("bolt from the blue", "all a dream") and an abrupt past-to-present tense slide ("stepped" -> "run/hand").',
    examinerCommentary:
      'Crammed clichés (EG-OB-06), an unearned dream ending, and finite-verb tense sliding (EG-OB-10) keep a decent premise locked out of Band 4–5.',
  },
  {
    id: 'cal-comp-astar',
    category: 'composition',
    examLabel: 'Cambridge 1123 / IGCSE 0500 · Descriptive Composition (25 Marks)',
    taskSummary: 'Describe a courtyard during the first minutes of a monsoon power cut.',
    candidateExcerpt:
      'For three seconds after the ceiling fan died, the courtyard held an expectant stillness; only the distant transformer hummed its fading note before surrendering to thunder. Overhead, slate-grey clouds sagged low above the terracotta parapet, draining colour from the bougainvillea until every petal looked dipped in ink. Down on the washed brickwork, fat drops began drumming against inverted brass trays—slow at first, then tightening into a silver curtain that smelled sharply of wet lime plaster and bruised mint. Inside the verandah doorway, Grandmother struck a single wooden match. A brief amber bloom caught the brass rim of her teapot, turning the darkened veranda into a quiet, sheltered island while the drainpipe sang along the alley wall.',
    maxReadingOrContentMarks: 10,
    maxWritingOrStyleMarks: 15,
    officialReadingOrContentMarks: 9,
    officialWritingOrStyleMarks: 14,
    officialTotalMarks: 23,
    officialGradeLabel: 'Grade A* (23/25)',
    rationaleOptions: [
      'Band 5 mastery: 4-zone spatial zoom (sky -> brickwork -> rain curtain -> matchlit doorway), exact sensory verbs, varied sentence rhythms, and zero plot drift or clichés.',
      'Grade D because nothing dramatic like a robbery happens in the courtyard.',
      'Weak punctuation because it uses a semicolon and an em-dash.',
    ],
    correctRationale:
      'Band 5 mastery: 4-zone spatial zoom (sky -> brickwork -> rain curtain -> matchlit doorway), exact sensory verbs, varied sentence rhythms, and zero plot drift or clichés.',
    examinerCommentary:
      'Exemplary Band 5 Descriptive craft: holds steady spatial movement, blends auditory/olfactory/visual precision without purple prose, and closes on one earned quiet image.',
  },
];

function normalizeText(text: string): string {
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

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenMatches(normText: string, token: string): boolean {
  const clean = normalizeText(token);
  if (!clean) return false;
  if (clean.includes(' ') || clean.length >= 4) {
    return normText.includes(clean);
  }
  return new RegExp(`\\b${escapeRegExp(clean)}\\b`, 'i').test(normText);
}

function matchesKeywordGroups(
  text: string,
  groups: readonly (readonly string[])[]
): boolean {
  const norm = normalizeText(text);
  if (!norm) return false;
  return groups.some(
    (grp) => grp.length > 0 && grp.every((tok) => tokenMatches(norm, tok))
  );
}

export function detectColonialCalques(text: string): string[] {
  const hits: string[] = [];
  for (const item of COLONIAL_AND_L1_CALQUES) {
    if (item.re.test(text)) hits.push(item.label);
  }
  return hits;
}

export function detectMelodramaCliches(text: string): string[] {
  const hits: string[] = [];
  for (const item of MELODRAMA_CLICHES) {
    if (item.re.test(text)) hits.push(item.label);
  }
  return hits;
}

export function detectDescriptivePlotDrift(text: string): boolean {
  let hits = 0;
  for (const re of DESCRIPTIVE_PLOT_DRIFT_PATTERNS) {
    if (re.test(text)) hits += 1;
  }
  const hasChronoChain =
    /\bfirst\b[\s\S]{0,180}\bsuddenly\b[\s\S]{0,220}\bfinally\b/i.test(text);
  return hits >= 1 || hasChronoChain;
}

function computeSentenceMetrics(text: string): {
  sentenceCount: number;
  stdDev: number;
  sophisticatedPunctuationCount: number;
} {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => tokenizeWords(s).length >= 2);
  const lengths = sentences.map((s) => tokenizeWords(s).length);
  const sentenceCount = lengths.length;
  let stdDev = 0;
  if (sentenceCount >= 2) {
    const mean = lengths.reduce((a, b) => a + b, 0) / sentenceCount;
    const variance =
      lengths.reduce((acc, n) => acc + (n - mean) ** 2, 0) / sentenceCount;
    stdDev = Number(Math.sqrt(variance).toFixed(1));
  }
  const sophisticatedPunctuationCount = (text.match(/[;:]|—|\s--\s/g) ?? [])
    .length;
  return { sentenceCount, stdDev, sophisticatedPunctuationCount };
}

function checkDirectedGenreConvention(
  genre: OlevelPaper2DirectedGenre,
  draft: string
): { passed: boolean; feedback: string } {
  const trimmed = draft.trim();
  const hasLetterSalutation =
    /^\s*(?:dear\s+(?:sir|madam|principal|director|editor|mr|ms|mrs)|respected\s+(?:sir|madam))/im.test(
      trimmed
    );
  const hasLetterSignoff =
    /\b(?:yours\s+(?:sincerely|faithfully)|kind\s+regards|regards|sincerely,)\b/i.test(
      trimmed
    );

  if (genre === 'speech') {
    if (hasLetterSalutation || hasLetterSignoff) {
      return {
        passed: false,
        feedback:
          'Speech genre breach: remove letter salutations/sign-offs ("Dear Sir / Yours sincerely") and address listeners directly.',
      };
    }
    const hasAudienceAddress =
      /\b(?:fellow\s+students|good\s+(?:morning|afternoon|evening)|teachers|governors|committee|everyone|friends|colleagues|ladies\s+and\s+gentlemen|ask\s+yourselves|imagine\s+walking|today\s+i|thank\s+you\s+for\s+listening)\b/i.test(
        trimmed
      );
    return hasAudienceAddress
      ? {
          passed: true,
          feedback:
            'Authentic oral speech cadence with direct audience engagement.',
        }
      : {
          passed: false,
          feedback:
            'Add a direct spoken audience hook ("Good morning, fellow students...", "Ask yourselves...") to establish speech register.',
        };
  }

  if (genre === 'formal_letter') {
    const hasModernOpening =
      /^\s*dear\s+(?:principal|director|editor|chair|sir|madam|mr|ms|mrs|dr|[A-Z][a-z]+)/im.test(
        trimmed
      );
    if (!hasModernOpening || !hasLetterSignoff) {
      return {
        passed: false,
        feedback:
          'Formal letter requires a modern salutation ("Dear Director / Principal,") and appropriate sign-off ("Yours sincerely / Yours faithfully").',
      };
    }
    return {
      passed: true,
      feedback: 'Modern formal letter salutation and sign-off verified.',
    };
  }

  if (genre === 'formal_report') {
    const lines = trimmed
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const shortHeadingLines = lines.filter(
      (l) =>
        tokenizeWords(l).length <= 10 &&
        !/[.!?]$/.test(l) &&
        /^[A-Z]/.test(l)
    );
    const hasSubheadingLabels =
      /\b(?:introduction|purpose|overview|findings|key\s+findings|risks|challenges|evaluation|recommendations|conclusion|proposed\s+actions)\b/i.test(
        trimmed
      );
    if (shortHeadingLines.length >= 2 && hasSubheadingLabels) {
      return {
        passed: true,
        feedback:
          'Clear formal report heading and section subheadings verified.',
      };
    }
    return {
      passed: false,
      feedback:
        'Format as a structured formal report with a crisp title and at least two clear section subheadings (e.g., Findings, Risks, Recommendations).',
    };
  }

  if (genre === 'magazine_article') {
    const firstLine = trimmed.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
    const hasHeadline =
      tokenizeWords(firstLine).length >= 3 &&
      tokenizeWords(firstLine).length <= 15;
    const hasReaderEngagement =
      /\b(?:you|your|readers|imagine|consider|ask\s+yourself|next\s+weekend|look\s+around|we)\b/i.test(
        trimmed
      );
    const hasBareBullets = /^\s*(?:[-*•]|\d+\.)\s+/m.test(trimmed);
    if (!hasHeadline || !hasReaderEngagement || hasBareBullets) {
      return {
        passed: false,
        feedback:
          'Magazine articles require a sharp headline, lively reader-facing prose ("you / imagine"), and continuous paragraphs (no raw bullet lists).',
      };
    }
    return {
      passed: true,
      feedback: 'Engaging magazine headline and reader-oriented angle verified.',
    };
  }

  if (genre === 'persona_journal') {
    const hasFirstPerson = /\b(?:i|my|me|myself)\b/i.test(trimmed);
    const hasReflectiveVoice =
      /\b(?:today|tonight|field|journal|entry|diary|notebook|camp|still\s+remember|realized|realised|wondered|felt)\b/i.test(
        trimmed
      );
    return hasFirstPerson && hasReflectiveVoice
      ? {
          passed: true,
          feedback: 'Authentic first-person reflective persona voice verified.',
        }
      : {
          passed: false,
          feedback:
            'Inhabit the character’s authentic first-person journal/interview voice ("I / my", reflective field perspective).',
        };
  }

  if (genre === 'directed_email_1123') {
    const hasChatSlang =
      /\b(?:hey\s+guys|lol|btw|omg|gonna|wanna|u\s+guys)\b/i.test(trimmed);
    if (hasChatSlang) {
      return {
        passed: false,
        feedback:
          'Policy email register breach: remove informal chat slang ("hey guys / lol / btw") and maintain calm formal authority.',
      };
    }
    const hasEmailHeader = /(?:^|\n)\s*(?:to|subject)\s*:\s*\S+/im.test(
      trimmed
    );
    const hasFormalGreeting =
      /(?:^|\n)\s*dear\s+(?:chair|director|principal|committee|council|sir|madam|mr|ms|mrs|dr|[A-Z][a-z]+)/im.test(
        trimmed
      );
    const hasProfessionalSignoff =
      /\b(?:kind\s+regards|warm\s+regards|yours\s+(?:sincerely|faithfully)|regards,|sincerely,)\b/i.test(
        trimmed
      );
    if ((hasEmailHeader || hasFormalGreeting) && hasProfessionalSignoff) {
      return {
        passed: true,
        feedback:
          'Modern Cambridge 1123 policy email headers, salutation, and professional sign-off verified.',
      };
    }
    return {
      passed: false,
      feedback:
        'Cambridge 1123 formal policy emails require a To:/Subject: header (or formal "Dear ..." greeting) paired with a professional sign-off ("Kind regards / Yours sincerely").',
    };
  }

  // igcse_0510_email
  const hasEmailOpen = /^\s*(?:subject:|dear\s+|hi\s+|hello\s+)/im.test(trimmed);
  const hasClosing =
    /\b(?:best\s+wishes|kind\s+regards|warm\s+regards|see\s+you|take\s+care|yours|regards|sincerely)\b/i.test(
      trimmed
    );
  return hasEmailOpen && hasClosing
    ? {
        passed: true,
        feedback: 'Clean IGCSE 0510 email/article opening and closing verified.',
      }
    : {
        passed: false,
        feedback:
          'Include a clear email greeting ("Dear / Hi ...") and natural closing ("Best wishes / Kind regards").',
      };
}

function gradeLabelFromPct(pct: number): string {
  if (pct >= 84) return 'A* / Band 5';
  if (pct >= 74) return 'Grade A / Band 4';
  if (pct >= 62) return 'Grade B / Band 3';
  if (pct >= 50) return 'Grade C / Band 2';
  return 'Needs Repair (<75%)';
}

function evaluateDirectedWriting(
  spec: OlevelPaper2StudioSpec,
  draftText: string,
  directedFormatVariant?: 'primary' | 'alternate_email_1123'
): OlevelPaper2EvaluationResult {
  const dirSpec =
    directedFormatVariant === 'alternate_email_1123' &&
    spec.alternateDirectedSpec
      ? spec.alternateDirectedSpec
      : spec.directedSpec;
  if (!dirSpec) {
    return {
      activeTab: 'timed_studio',
      marksAwarded: 0,
      maxMarks: 25,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing Directed Writing specification.'],
      triggeredGenomeIds: ['EG-OB-05'],
      findings: [],
    };
  }

  const trimmed = draftText.trim();
  const wordCount = tokenizeWords(trimmed).length;
  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const combinedStimulus = dirSpec.stimulusTexts.map((s) => s.text).join(' ');

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  // 0. Prompt-domain coherence & gibberish guard
  const directedRefTexts: string[] = [
    dirSpec.taskInstruction,
    dirSpec.audienceLabel,
    ...dirSpec.stimulusTexts.map((s) => `${s.label} ${s.text}`),
    ...dirSpec.synthesisAnchors.map(
      (a) => `${a.label} ${a.keywordGroups.flat().join(' ')}`
    ),
    dirSpec.modelBand5Script,
  ];
  const coherence = assessPromptCoherenceAndGibberish(trimmed, directedRefTexts);
  const offTopicOrGibberishDetected =
    coherence.isGibberish || coherence.isOffTopic;

  if (offTopicOrGibberishDetected) {
    const reasonMsg = coherence.isGibberish
      ? 'Unintelligible or gibberish phrasing detected — write clear, coherent English addressing the prompt.'
      : 'Off-topic prompt drift detected — your response does not engage with the stimulus texts or required Directed Writing task.';
    criticalBlockers.push(reasonMsg);
    findings.push({
      genomeId: 'EG-OB-05',
      severity: 'high',
      label: coherence.isGibberish
        ? 'Unintelligible / Gibberish Draft Detected'
        : 'Off-Topic Prompt Drift Detected',
      detail: reasonMsg,
    });
  }

  // 1. Genre & audience convention lock
  const genreCheck = checkDirectedGenreConvention(dirSpec.genre, trimmed);
  if (!genreCheck.passed) {
    criticalBlockers.push(genreCheck.feedback);
    findings.push({
      genomeId: 'EG-OB-08',
      severity: 'high',
      label: `Genre & Audience Convention Breach (${dirSpec.genre.replace(/_/g, ' ')})`,
      detail: genreCheck.feedback,
    });
  }

  // 2. Synthesis anchors across both stimulus texts
  const matchedLabels: string[] = [];
  const missedLabels: string[] = [];
  for (const anchor of dirSpec.synthesisAnchors) {
    if (matchesKeywordGroups(trimmed, anchor.keywordGroups)) {
      matchedLabels.push(anchor.label);
    } else {
      missedLabels.push(anchor.label);
    }
  }

  // 3. Explicit R3 Counter-Evaluation (prevent neutral fence-sitting EG-OB-05)
  const hasCounterEvaluation = COUNTER_EVALUATION_RE.test(trimmed);
  if (!hasCounterEvaluation && wordCount >= 40) {
    criticalBlockers.push(
      'Neutral fence-sitting detected: explicitly weigh or challenge at least one flawed assumption in the stimulus texts.'
    );
    findings.push({
      genomeId: 'EG-OB-05',
      severity: 'high',
      label: 'Neutral Fence-Sitting Without R3 Counter-Evaluation',
      detail:
        'Use evaluative pivots ("While Text 1 argues..., it overlooks...") to expose hidden assumptions rather than summarizing neutrally.',
    });
  }

  // 4. >= 5 consecutive content-word verbatim stimulus lift lock (EG-OB-01)
  const liftedSpans = detectConsecutiveContentWordLifts(
    trimmed,
    combinedStimulus,
    5
  );
  if (liftedSpans.length > 0) {
    criticalBlockers.push(
      `Verbatim stimulus lifting detected (“${liftedSpans[0]}”). Rebuild in your own words.`
    );
    findings.push({
      genomeId: 'EG-OB-01',
      severity: 'high',
      label: `Verbatim Stimulus Lifting (${liftedSpans.length} span${liftedSpans.length === 1 ? '' : 's'})`,
      detail:
        'Copying 5+ consecutive content words from Text 1 or Text 2 strips Reading & Evaluation marks.',
      matchedSnippet: liftedSpans[0],
    });
  }

  // 5. Colonial / Pakistani L1 Calques (EG-OB-08)
  const colonialCalqueHits = detectColonialCalques(trimmed);
  if (colonialCalqueHits.length > 0) {
    criticalBlockers.push(
      `Colonial / L1 register calque detected (“${colonialCalqueHits[0]}”).`
    );
    findings.push({
      genomeId: 'EG-OB-08',
      severity: 'high',
      label: 'Archaic Colonial / Pakistani L1 Register Calque',
      detail:
        'Replace archaic petition clichés and literal Urdu-English calques with crisp modern international formal English.',
      matchedSnippet: colonialCalqueHits[0],
    });
  }

  // 6. Comma splices (EG-OB-07) & Sentence variety
  const commaSpliceMatches = trimmed.match(COMMA_SPLICE_RE) ?? [];
  const commaSpliceCount = commaSpliceMatches.length;
  if (commaSpliceCount > 0) {
    findings.push({
      genomeId: 'EG-OB-07',
      severity: 'medium',
      label: `Comma Splice Detected (${commaSpliceCount})`,
      detail:
        'Replace bare commas joining two independent clauses with a full stop, semicolon, or subordinating conjunction.',
      matchedSnippet: commaSpliceMatches[0],
    });
  }

  const metrics = computeSentenceMetrics(trimmed);
  const sentenceVarietyScore = Math.min(
    10,
    Math.round(
      (metrics.stdDev >= 4 ? 5 : metrics.stdDev >= 2.5 ? 3 : 1) +
        Math.min(3, metrics.sophisticatedPunctuationCount) +
        (paragraphs.length >= 3 ? 2 : 0)
    )
  );

  // Word-window check
  const minFloor = Math.round(dirSpec.minWords * 0.85);
  const maxCeil = Math.round(dirSpec.maxWords * 1.15);
  const outOfWordWindow = wordCount < minFloor || wordCount > maxCeil;
  if (outOfWordWindow) {
    findings.push({
      genomeId: 'EG-OB-02',
      severity: wordCount < Math.round(dirSpec.minWords * 0.65) ? 'high' : 'medium',
      label: `Outside Recommended Word Window (${wordCount}w vs. ${dirSpec.minWords}–${dirSpec.maxWords}w)`,
      detail: `Keep Directed Writing tightly inside ${dirSpec.minWords}–${dirSpec.maxWords} words for optimal exam pacing and density.`,
    });
    if (wordCount < Math.round(dirSpec.minWords * 0.65)) {
      criticalBlockers.push(
        `Draft is significantly under length (${wordCount}w vs. ${dirSpec.minWords}w minimum).`
      );
    }
  }

  // Reading & Evaluation marks (/maxReadingMarks)
  const totalAnchors = Math.max(1, dirSpec.synthesisAnchors.length);
  const anchorRatio = matchedLabels.length / totalAnchors;
  let readingRatio =
    anchorRatio * 0.68 +
    (hasCounterEvaluation ? 0.32 : 0.05) -
    liftedSpans.length * 0.22;
  if (wordCount < minFloor) readingRatio -= 0.15;
  let readingEvaluationMarks = Math.max(
    0,
    Math.min(
      dirSpec.maxReadingMarks,
      Math.round(Math.max(0, Math.min(1, readingRatio)) * dirSpec.maxReadingMarks)
    )
  );

  // Writing & Style marks (/maxWritingMarks)
  let writingRatio =
    0.58 +
    (genreCheck.passed ? 0.18 : -0.22) +
    (sentenceVarietyScore >= 7 ? 0.18 : sentenceVarietyScore >= 4 ? 0.1 : 0) +
    (paragraphs.length >= 3 ? 0.06 : -0.08) -
    colonialCalqueHits.length * 0.16 -
    commaSpliceCount * 0.08 -
    liftedSpans.length * 0.12 -
    (outOfWordWindow ? 0.1 : 0);
  if (wordCount < 60) writingRatio = Math.min(writingRatio, 0.35);
  let writingStyleMarks = Math.max(
    0,
    Math.min(
      dirSpec.maxWritingMarks,
      Math.round(Math.max(0, Math.min(1, writingRatio)) * dirSpec.maxWritingMarks)
    )
  );

  if (offTopicOrGibberishDetected) {
    readingEvaluationMarks = Math.min(
      readingEvaluationMarks,
      coherence.isGibberish ? 1 : 2
    );
    writingStyleMarks = Math.min(
      writingStyleMarks,
      coherence.isGibberish ? 2 : 3
    );
  }

  const maxMarks = dirSpec.maxReadingMarks + dirSpec.maxWritingMarks;
  const marksAwarded = readingEvaluationMarks + writingStyleMarks;
  const overallPct = Math.round((marksAwarded / Math.max(1, maxMarks)) * 100);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const directedBreakdown: OlevelPaper2DirectedBreakdown = {
    genre: dirSpec.genre,
    readingEvaluationMarks,
    maxReadingMarks: dirSpec.maxReadingMarks,
    writingStyleMarks,
    maxWritingMarks: dirSpec.maxWritingMarks,
    wordCount,
    minWords: dirSpec.minWords,
    maxWords: dirSpec.maxWords,
    genreConventionPassed: genreCheck.passed,
    genreConventionFeedback: genreCheck.feedback,
    matchedSynthesisLabels: matchedLabels,
    missedSynthesisLabels: missedLabels,
    hasCounterEvaluation,
    liftedSpans,
    colonialCalqueHits,
    commaSpliceCount,
    sentenceVarietyScore,
    offTopicOrGibberishDetected,
  };

  return {
    activeTab: 'timed_studio',
    marksAwarded,
    maxMarks,
    overallPct,
    estimatedGradeLabel: offTopicOrGibberishDetected
      ? 'Ungraded / Off-Topic (Band 1)'
      : gradeLabelFromPct(overallPct),
    passed:
      !offTopicOrGibberishDetected &&
      overallPct >= 75 &&
      criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    directedBreakdown,
    promptRelevance: offTopicOrGibberishDetected ? 'off_topic' : 'on_topic',
    offTopicOrGibberishDetected,
  };
}

function evaluateComposition(
  spec: OlevelPaper2StudioSpec,
  draftText: string,
  selectedTitleId?: string,
  plannerNotes?: Record<string, string>
): OlevelPaper2EvaluationResult {
  const compSpec = spec.compositionSpec;
  if (!compSpec) {
    return {
      activeTab: 'timed_studio',
      marksAwarded: 0,
      maxMarks: 25,
      overallPct: 0,
      estimatedGradeLabel: 'Needs Repair (<75%)',
      passed: false,
      criticalBlockers: ['Missing Composition specification.'],
      triggeredGenomeIds: ['EG-OB-04'],
      findings: [],
    };
  }

  const selectedOption = selectedTitleId
    ? compSpec.titleOptions.find((t) => t.id === selectedTitleId)
    : undefined;
  const genre: OlevelPaper2CompositionGenre =
    selectedOption?.genre ?? compSpec.primaryGenre;

  const trimmed = draftText.trim();
  const wordCount = tokenizeWords(trimmed).length;
  const paragraphs = trimmed
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const plannerBoxesCompleted = Object.values(plannerNotes ?? {}).filter(
    (v) => v.trim().length >= 6
  ).length;

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  // 0. Prompt-domain coherence & gibberish guard:
  // Prioritize the selected title option cleanly when specified (so choosing Option 2/3/4
  // Narrative or Descriptive titles evaluates against that option's domain without false drift!).
  const isPrimaryTitleSelected =
    !selectedOption || selectedOption.id === compSpec.titleOptions[0]?.id;
  const compRefTexts: string[] = [
    ...(selectedOption
      ? [selectedOption.titleText, selectedOption.label]
      : compSpec.titleOptions.map((t) => t.titleText)),
    compSpec.taskInstruction,
    ...(isPrimaryTitleSelected ? [compSpec.modelBand5Title] : []),
  ];
  const coherence = assessPromptCoherenceAndGibberish(trimmed, compRefTexts);
  const offTopicOrGibberishDetected = coherence.isOffTopicOrGibberish;

  if (offTopicOrGibberishDetected) {
    const reasonMsg = coherence.isGibberish
      ? 'Unintelligible or gibberish text detected — write clear, coherent English prose addressing the chosen composition title.'
      : 'Off-topic composition detected — your draft drifts away from the chosen prompt subject and cannot earn Band 2+ marks.';
    criticalBlockers.push(reasonMsg);
    findings.push({
      genomeId: 'EG-OB-04',
      severity: 'high',
      label: coherence.isGibberish
        ? 'Unintelligible / Gibberish Draft Detected'
        : 'Off-Topic Composition Detected',
      detail: reasonMsg,
    });
  }

  // 1. Descriptive Plot Drift guard (EG-OB-04)
  const plotDriftDetected =
    genre === 'descriptive' && detectDescriptivePlotDrift(trimmed);
  if (plotDriftDetected) {
    criticalBlockers.push(
      'Descriptive-into-Narrative Plot Drift detected: hold steady on 4-zone sensory atmosphere rather than sequential action events.'
    );
    findings.push({
      genomeId: 'EG-OB-04',
      severity: 'high',
      label: 'Descriptive-to-Narrative Plot Drift',
      detail:
        'Excise chronological plot jumps ("First we woke up... suddenly a thief... finally we went home") and keep the camera on light, sound, and texture.',
    });
  }

  // 2. Memorized academy clichés & melodrama (EG-OB-06)
  const clicheHits = detectMelodramaCliches(trimmed);
  if (clicheHits.length > 0) {
    criticalBlockers.push(
      `Memorized cliché / melodrama detected (“${clicheHits[0]}”).`
    );
    findings.push({
      genomeId: 'EG-OB-06',
      severity: 'high',
      label: `Memorized Cliché / Melodrama (${clicheHits.length})`,
      detail:
        'Replace pre-memorized stock phrases ("bolt from the blue", "all a dream") with grounded physical observation.',
      matchedSnippet: clicheHits[0],
    });
  }

  // 3. Colonial / Pakistani L1 Calques on FBISE essays (EG-OB-08)
  const calqueHits = detectColonialCalques(trimmed);
  if (calqueHits.length > 0) {
    findings.push({
      genomeId: 'EG-OB-08',
      severity: 'high',
      label: 'Pakistani Board L1 Calque Detected',
      detail:
        'Replace literal calques ("cope up with", "give an exam", "discuss about") with natural academic English.',
      matchedSnippet: calqueHits[0],
    });
    if (genre === 'fbise_discursive_essay') {
      criticalBlockers.push(`L1 calque detected (“${calqueHits[0]}”).`);
    }
  }

  // 4. Past/Present Tense Sliding outside quoted speech (EG-OB-10)
  const narrationOnly = trimmed.replace(/["“][^"”]{2,240}["”]/g, ' ');
  const pastCount = (narrationOnly.match(PAST_NARRATION_VERBS_RE) ?? []).length;
  const presentCount = (narrationOnly.match(PRESENT_NARRATION_VERBS_RE) ?? [])
    .length;
  const tenseShiftDetected =
    (genre === 'narrative' || genre === 'descriptive') &&
    pastCount >= 3 &&
    presentCount >= 2;
  if (tenseShiftDetected) {
    criticalBlockers.push(
      'Erratic past/present narration tense sliding detected — lock one anchor tense across narration.'
    );
    findings.push({
      genomeId: 'EG-OB-10',
      severity: 'high',
      label: 'Past / Present Narration Tense Shift',
      detail: `Found ${pastCount} past-tense and ${presentCount} present-tense narration verbs outside dialogue quotes. Audit every finite verb.`,
    });
  }

  // 5. Comma splices (EG-OB-07)
  const commaSpliceMatches = trimmed.match(COMMA_SPLICE_RE) ?? [];
  const commaSpliceCount = commaSpliceMatches.length;
  if (commaSpliceCount > 0) {
    findings.push({
      genomeId: 'EG-OB-07',
      severity: commaSpliceCount >= 2 ? 'high' : 'medium',
      label: `Comma Splice Detected (${commaSpliceCount})`,
      detail:
        'Replace bare commas separating independent clauses with semicolons, colons, or full stops.',
      matchedSnippet: commaSpliceMatches[0],
    });
    if (commaSpliceCount >= 2) {
      criticalBlockers.push(
        `Multiple comma splices (${commaSpliceCount}) weaken Band 5 W5 accuracy.`
      );
    }
  }

  // 6. Sensory craft, lexical sophistication, discursive stance & syntactic variance
  const sensoryVerbCount = (trimmed.match(SENSORY_IMAGERY_RE) ?? []).length;
  const metrics = computeSentenceMetrics(trimmed);
  const hasDiscursiveBalance = COUNTER_EVALUATION_RE.test(trimmed);

  const alphaTokens = (trimmed.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    Boolean
  );
  const uniqueLexicalRatio =
    alphaTokens.length > 0
      ? new Set(alphaTokens).size / alphaTokens.length
      : 0;
  const richModifierCount = alphaTokens.filter(
    (w) => w.length >= 7 && !TOPIC_STOP_WORDS.has(w) && !isSuspiciousGibberishWord(w)
  ).length;
  const hasStrongLexicalCraft =
    !offTopicOrGibberishDetected &&
    wordCount >= 120 &&
    uniqueLexicalRatio >= 0.52 &&
    richModifierCount >= 18 &&
    clicheHits.length === 0 &&
    !plotDriftDetected &&
    commaSpliceCount === 0 &&
    !tenseShiftDetected;

  if (genre === 'fbise_discursive_essay' && !hasDiscursiveBalance && wordCount >= 60) {
    findings.push({
      genomeId: 'EG-OB-05',
      severity: 'medium',
      label: 'Missing Counter-Argument & Rebuttal in Discursive Essay',
      detail:
        'Acknowledge one opposing practical concern ("Although critics cite upfront cost...") before rebutting it with evidence.',
    });
  }

  const minFloor = Math.round(compSpec.minWords * 0.8);
  const maxCeil = Math.round(compSpec.maxWords * 1.18);
  const underLength = wordCount < minFloor;
  if (underLength || wordCount > maxCeil) {
    findings.push({
      genomeId: 'EG-OB-02',
      severity: underLength ? 'high' : 'medium',
      label: `Word Count ${wordCount}w (Target ${compSpec.minWords}–${compSpec.maxWords}w)`,
      detail: `Aim cleanly inside ${compSpec.minWords}–${compSpec.maxWords} words across 4 structured paragraphs.`,
    });
    if (wordCount < Math.round(compSpec.minWords * 0.65)) {
      criticalBlockers.push(
        `Composition is severely under length (${wordCount}w vs. ${compSpec.minWords}w target).`
      );
    }
  }

  // Content & Structure Marks (/maxContentMarks)
  const effectiveDescriptiveRichness =
    sensoryVerbCount >= 5 || hasStrongLexicalCraft
      ? 0.22
      : sensoryVerbCount >= 3 || (uniqueLexicalRatio >= 0.52 && richModifierCount >= 12)
        ? 0.12
        : -0.06;

  let contentRatio =
    0.58 +
    (paragraphs.length >= 4 ? 0.16 : paragraphs.length >= 3 ? 0.1 : -0.1) +
    (plannerBoxesCompleted >= 3 ? 0.08 : hasStrongLexicalCraft ? 0.06 : 0) +
    (genre === 'descriptive'
      ? effectiveDescriptiveRichness
      : genre === 'fbise_discursive_essay'
        ? hasDiscursiveBalance
          ? 0.2
          : -0.08
        : metrics.sentenceCount >= 10
          ? 0.18
          : 0.06) -
    (plotDriftDetected ? 0.42 : 0) -
    clicheHits.length * 0.14 -
    (underLength ? 0.14 : 0);

  if (wordCount < 70) contentRatio = Math.min(contentRatio, 0.35);

  let contentStructureMarks = Math.max(
    0,
    Math.min(
      compSpec.maxContentMarks,
      Math.round(Math.max(0, Math.min(1, contentRatio)) * compSpec.maxContentMarks)
    )
  );

  // Style & Accuracy Marks (/maxStyleMarks)
  let styleRatio =
    0.56 +
    (metrics.stdDev >= 4.5 ? 0.18 : metrics.stdDev >= 3 ? 0.1 : 0) +
    (metrics.sophisticatedPunctuationCount >= 2
      ? 0.14
      : metrics.sophisticatedPunctuationCount >= 1
        ? 0.08
        : 0) +
    (sensoryVerbCount >= 4 || hasStrongLexicalCraft ? 0.12 : 0) -
    commaSpliceCount * 0.1 -
    clicheHits.length * 0.14 -
    calqueHits.length * 0.12 -
    (tenseShiftDetected ? 0.25 : 0) -
    (plotDriftDetected ? 0.22 : 0) -
    (underLength ? 0.12 : 0);

  if (wordCount < 70) styleRatio = Math.min(styleRatio, 0.35);

  let styleAccuracyMarks = Math.max(
    0,
    Math.min(
      compSpec.maxStyleMarks,
      Math.round(Math.max(0, Math.min(1, styleRatio)) * compSpec.maxStyleMarks)
    )
  );

  if (offTopicOrGibberishDetected) {
    contentStructureMarks = Math.min(
      contentStructureMarks,
      coherence.isGibberish ? 1 : 2
    );
    styleAccuracyMarks = Math.min(
      styleAccuracyMarks,
      coherence.isGibberish ? 2 : 3
    );
  }

  const maxMarks = compSpec.maxContentMarks + compSpec.maxStyleMarks;
  const marksAwarded = contentStructureMarks + styleAccuracyMarks;
  const overallPct = Math.round((marksAwarded / Math.max(1, maxMarks)) * 100);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const compositionBreakdown: OlevelPaper2CompositionBreakdown = {
    genre,
    contentStructureMarks,
    maxContentMarks: compSpec.maxContentMarks,
    styleAccuracyMarks,
    maxStyleMarks: compSpec.maxStyleMarks,
    wordCount,
    minWords: compSpec.minWords,
    maxWords: compSpec.maxWords,
    plannerBoxesCompleted,
    sensoryVerbCount,
    plotDriftDetected,
    clicheHits,
    commaSpliceCount,
    tenseShiftDetected,
    sentenceLengthStdDev: metrics.stdDev,
    sophisticatedPunctuationCount: metrics.sophisticatedPunctuationCount,
    offTopicOrGibberishDetected,
  };

  return {
    activeTab: 'timed_studio',
    marksAwarded,
    maxMarks,
    overallPct,
    estimatedGradeLabel: offTopicOrGibberishDetected
      ? 'Ungraded / Off-Topic (Band 1)'
      : gradeLabelFromPct(overallPct),
    passed:
      !offTopicOrGibberishDetected &&
      overallPct >= 75 &&
      criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    compositionBreakdown,
    promptRelevance: offTopicOrGibberishDetected ? 'off_topic' : 'on_topic',
    offTopicOrGibberishDetected,
  };
}

function evaluateRedlineSurgery(
  spec: OlevelPaper2StudioSpec,
  redlineDraftText: string
): OlevelPaper2EvaluationResult {
  const challenge = spec.redlineChallenge;
  const trimmed = redlineDraftText.trim();
  const wordCount = tokenizeWords(trimmed).length;

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];
  const excisedDefectIds: string[] = [];
  const remainingDefects: OlevelPaper2RedlineBreakdown['remainingDefects'] = [];

  for (const defect of challenge.defects) {
    const re = new RegExp(defect.flawedSnippetPattern, 'i');
    if (re.test(trimmed)) {
      remainingDefects.push({
        id: defect.id,
        genomeId: defect.genomeId,
        label: defect.label,
        fixHint: defect.fixHint,
      });
      findings.push({
        genomeId: defect.genomeId,
        severity: 'high',
        label: `Unrepaired Defect: ${defect.label}`,
        detail: defect.fixHint,
      });
    } else {
      excisedDefectIds.push(defect.id);
    }
  }

  if (remainingDefects.length > 0) {
    criticalBlockers.push(
      `${remainingDefects.length} embedded Band 3 defect${remainingDefects.length === 1 ? '' : 's'} still remain in your script.`
    );
  }

  // Guard against deleting the whole script to dodge defect regexes
  const minAccepted = Math.max(40, Math.round(challenge.minWords * 0.85));
  const maxAccepted = Math.round(challenge.maxWords * 1.2);
  if (wordCount < minAccepted || wordCount > maxAccepted) {
    criticalBlockers.push(
      `Word count (${wordCount}w) must stay inside ${challenge.minWords}–${challenge.maxWords} words.`
    );
    findings.push({
      genomeId: 'EG-OB-02',
      severity: 'high',
      label: `Redline Length Out of Bounds (${wordCount}w)`,
      detail: `Keep your upgraded script complete and inside ${challenge.minWords}–${challenge.maxWords} words.`,
    });
  }

  const totalDefects = Math.max(1, challenge.defects.length);
  const excisedRatio = excisedDefectIds.length / totalDefects;
  const metrics = computeSentenceMetrics(trimmed);
  const styleBonus =
    metrics.sophisticatedPunctuationCount >= 1 && excisedDefectIds.length === totalDefects
      ? 1
      : 0;

  let upgradedMarksOutOf25 = Math.round(13 + excisedRatio * 10 + styleBonus);
  if (wordCount < minAccepted) {
    upgradedMarksOutOf25 = Math.min(upgradedMarksOutOf25, 14);
  }
  upgradedMarksOutOf25 = Math.max(8, Math.min(25, upgradedMarksOutOf25));

  const overallPct = Math.round((upgradedMarksOutOf25 / 25) * 100);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const redlineBreakdown: OlevelPaper2RedlineBreakdown = {
    wordCount,
    minWords: challenge.minWords,
    maxWords: challenge.maxWords,
    excisedDefectIds,
    remainingDefects,
    upgradedMarksOutOf25,
  };

  return {
    activeTab: 'redline_surgery',
    marksAwarded: upgradedMarksOutOf25,
    maxMarks: 25,
    overallPct,
    estimatedGradeLabel: gradeLabelFromPct(overallPct),
    passed:
      remainingDefects.length === 0 &&
      upgradedMarksOutOf25 >= 21 &&
      criticalBlockers.length === 0,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    redlineBreakdown,
  };
}

function evaluateBlindCalibration(
  submission: OlevelPaper2SubmissionPayload
): OlevelPaper2EvaluationResult {
  const script =
    OLEVEL_PAPER2_CALIBRATION_SCRIPTS.find(
      (s) => s.id === submission.calibrationScriptId
    ) ?? OLEVEL_PAPER2_CALIBRATION_SCRIPTS[0]!;

  const rGuess = Math.max(
    0,
    Math.min(
      script.maxReadingOrContentMarks,
      Math.round(submission.guessedReadingOrContentMarks ?? 0)
    )
  );
  const wGuess = Math.max(
    0,
    Math.min(
      script.maxWritingOrStyleMarks,
      Math.round(submission.guessedWritingOrStyleMarks ?? 0)
    )
  );
  const studentTotalMarks = rGuess + wGuess;
  const markDelta = Math.abs(studentTotalMarks - script.officialTotalMarks);
  const withinTolerance = markDelta <= 2;
  const rationaleCorrect =
    (submission.selectedRationale ?? '').trim() === script.correctRationale;

  const findings: OlevelScriptSignalFinding[] = [];
  const criticalBlockers: string[] = [];

  if (!withinTolerance) {
    criticalBlockers.push(
      `Your score (${studentTotalMarks}/25) was ${markDelta} marks away from the Principal Examiner’s ${script.officialTotalMarks}/25 (target +-2 marks).`
    );
    findings.push({
      genomeId:
        script.category === 'directed_writing' ? 'EG-OB-05' : 'EG-OB-04',
      severity: 'high',
      label: `Calibration Drift (${markDelta} marks off official score)`,
      detail: script.examinerCommentary,
    });
  }

  if (!rationaleCorrect) {
    criticalBlockers.push(
      'Select the exact Principal Examiner rationale explaining why this script landed in its band.'
    );
    findings.push({
      genomeId:
        script.category === 'directed_writing' ? 'EG-OB-08' : 'EG-OB-06',
      severity: 'medium',
      label: 'Examiner Rationale Mismatch',
      detail: script.examinerCommentary,
    });
  }

  const maxMarks =
    script.maxReadingOrContentMarks + script.maxWritingOrStyleMarks;
  const scorePct = withinTolerance && rationaleCorrect
    ? Math.max(88, 100 - markDelta * 4)
    : withinTolerance
      ? 68
      : rationaleCorrect
        ? Math.max(48, 72 - markDelta * 4)
        : Math.max(30, 56 - markDelta * 4);
  const marksAwarded = Math.round((scorePct / 100) * maxMarks);
  const triggeredGenomeIds = Array.from(
    new Set(findings.map((f) => f.genomeId))
  );

  const calibrationBreakdown: OlevelPaper2CalibrationBreakdown = {
    scriptId: script.id,
    studentTotalMarks,
    officialTotalMarks: script.officialTotalMarks,
    markDelta,
    withinTolerance,
    rationaleCorrect,
    officialGradeLabel: script.officialGradeLabel,
    examinerCommentary: script.examinerCommentary,
  };

  return {
    activeTab: 'blind_calibration',
    marksAwarded,
    maxMarks,
    overallPct: scorePct,
    estimatedGradeLabel:
      withinTolerance && rationaleCorrect
        ? `Calibrated ✓ (${script.officialGradeLabel})`
        : 'Recalibrate Eye (<75%)',
    passed: withinTolerance && rationaleCorrect,
    criticalBlockers,
    triggeredGenomeIds,
    findings,
    calibrationBreakdown,
  };
}

export function evaluateOlevelPaper2Submission(
  spec: OlevelPaper2StudioSpec,
  submission: OlevelPaper2SubmissionPayload
): OlevelPaper2EvaluationResult {
  if (submission.activeTab === 'redline_surgery') {
    return evaluateRedlineSurgery(spec, submission.redlineDraftText ?? '');
  }
  if (submission.activeTab === 'blind_calibration') {
    return evaluateBlindCalibration(submission);
  }
  if (spec.directedSpec || spec.alternateDirectedSpec) {
    return evaluateDirectedWriting(
      spec,
      submission.draftText ?? '',
      submission.directedFormatVariant
    );
  }
  return evaluateComposition(
    spec,
    submission.draftText ?? '',
    submission.selectedTitleId,
    submission.plannerNotes
  );
}
