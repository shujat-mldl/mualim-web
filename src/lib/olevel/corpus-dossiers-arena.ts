import type {
  OlevelArenaSimulationPack,
  OlevelDossierActiveForgeSpec,
  OlevelDossierAudioPair,
  OlevelDossierForgeEvaluation,
  OlevelErrorGenomeId,
  OlevelGenreDossierItem,
  OlevelMockArenaSlot,
  OlevelMockFormId,
  OlevelRecallBaselineDrill,
} from '../../types/olevel.ts';

/**
 * Complete OB7 (12 Authored Dossiers x 12 Audio Pairs = 144 Weak-vs-A* Pairs +
 * 3-Option Tactical Quiz + Active Sentence/Paragraph Forge) and OB8 (12 Canonical
 * EG-OB Baseline Recall Drills + Zero-Overlap Form A & Form B Timed Exam Packs
 * across ob8-m2..ob8-m6).
 */

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateOlevelDossierForgeAttempt(
  spec: OlevelDossierActiveForgeSpec,
  draft: string
): OlevelDossierForgeEvaluation {
  const trimmed = draft.trim();
  const rawLower = trimmed.toLowerCase();
  const norm = normalizeForMatch(trimmed);
  const words = trimmed.split(/\s+/).filter(Boolean).length;

  const matchedConcepts: string[] = [];
  const missingConcepts: string[] = [];
  for (const concept of spec.requiredConcepts) {
    const hasPunct = /[;,:]/.test(concept);
    const clean = normalizeForMatch(concept);
    const stem = clean.length >= 6 ? clean.slice(0, 5) : clean;
    const hit = hasPunct
      ? rawLower.includes(concept.toLowerCase())
      : norm.includes(clean) || (stem.length >= 4 && norm.includes(stem));
    if (hit) {
      matchedConcepts.push(concept);
    } else {
      missingConcepts.push(concept);
    }
  }

  const forbiddenTrapHits: string[] = [];
  for (const trap of spec.forbiddenTraps) {
    const hasPunct = /[;,:]/.test(trap);
    const cleanTrap = normalizeForMatch(trap);
    const hit = hasPunct
      ? rawLower.includes(trap.toLowerCase())
      : Boolean(cleanTrap && norm.includes(cleanTrap));
    if (hit) {
      forbiddenTrapHits.push(trap);
    }
  }

  const coverageRatio =
    spec.requiredConcepts.length > 0
      ? matchedConcepts.length / spec.requiredConcepts.length
      : 1;
  const passed =
    words >= 10 &&
    coverageRatio >= 0.65 &&
    forbiddenTrapHits.length === 0;

  let feedback: string;
  if (forbiddenTrapHits.length > 0) {
    feedback = `Remove flagged low-band habit (${forbiddenTrapHits.join(', ')}) before locking your A* rewrite.`;
  } else if (words < 10) {
    feedback = 'Write a full upgraded sentence (at least 10 words) capturing the examiner rule.';
  } else if (!passed) {
    feedback = `Strong start — include the missing A* concept(s): ${missingConcepts.join(', ')}.`;
  } else {
    feedback = `Clean Band 5 / A* upgrade! All target concepts landed with zero flagged traps.`;
  }

  return {
    passed,
    matchedConcepts,
    missingConcepts,
    forbiddenTrapHits,
    feedback,
  };
}

interface RawPairTuple {
  weak: string;
  strong: string;
  note: string;
  anchor: string;
  genome: OlevelErrorGenomeId;
}

function buildTwelvePairs(
  dossierId: string,
  tuples: readonly RawPairTuple[]
): readonly OlevelDossierAudioPair[] {
  return tuples.map((t, idx) => ({
    id: `${dossierId}-p${idx + 1}`,
    weakLine: t.weak,
    aStarUpgrade: t.strong,
    note: t.note,
    followUpAnchorLine: t.anchor,
    errorGenomeId: t.genome,
    voiceGender: idx % 2 === 0 ? 'female' : 'male',
  }));
}

function buildAuthoredDossier(params: {
  id: string;
  orderIndex: number;
  title: string;
  categoryLabel: string;
  summary: string;
  keyExaminerRule: string;
  pairs: readonly RawPairTuple[];
  quickQuizCheck: {
    question: string;
    options: readonly [string, string, string];
    correctAnswer: string;
    explanation: string;
  };
  activeForge: OlevelDossierActiveForgeSpec;
}): OlevelGenreDossierItem {
  const fullPairs = buildTwelvePairs(params.id, params.pairs);
  return {
    id: params.id,
    orderIndex: params.orderIndex,
    title: params.title,
    categoryLabel: params.categoryLabel,
    summary: params.summary,
    keyExaminerRule: params.keyExaminerRule,
    previewPairs: fullPairs.slice(0, 2).map((p) => ({
      weakLine: p.weakLine,
      aStarUpgrade: p.aStarUpgrade,
      note: p.note,
    })),
    fullPairs,
    quickQuizCheck: params.quickQuizCheck,
    activeForge: params.activeForge,
    contentStatus: 'authored',
  };
}

/* ============================================================================
 * OB7 — ALL 12 AUTHORED DOSSIERS (12 x 12 = 144 AUDIO PAIRS + QUIZ + FORGE)
 * ========================================================================== */

export const OB7_AUTHORED_GENRE_DOSSIERS: readonly OlevelGenreDossierItem[] = [
  buildAuthoredDossier({
    id: 'ob7-d1',
    orderIndex: 1,
    title: 'Paper 1 Command Words & Mark-Scheme Triggers',
    categoryLabel: 'Reading Mechanics',
    summary:
      'Exact examiner expectations for "Give two reasons", "Using your own words", and "Explain how the writer uses language".',
    keyExaminerRule:
      'Match answer shape to command verb: never explain techniques on an explicit R1 item, and never bundle two synonyms for a 2-mark question.',
    pairs: [
      {
        weak: 'The writer shows us that he was extremely reluctant to leave.',
        strong:
          'He hesitated to depart because he feared abandoning the unfinished workshop.',
        note: 'Replaces lifted "reluctant" with clear own-words paraphrase + textual cause.',
        anchor: 'Check whether the key adjective from the passage still sits in your reply.',
        genome: 'EG-OB-01',
      },
      {
        weak: 'She felt sad and very unhappy about the decision.',
        strong:
          'First, she mourned the lost scholarship; second, she resented the sudden deadline change.',
        note: 'Splits 2 genuinely distinct mark-scheme points instead of repeating one emotion.',
        anchor: 'Number mental points 1 and 2 for every 2-mark R1 question.',
        genome: 'EG-OB-09',
      },
      {
        weak: 'The narrator uses a simile to show the corridor was narrow.',
        strong:
          'The corridor cramped visitors because storage crates lined both walls.',
        note: 'Explicit R1 questions award 0 marks for naming literary techniques.',
        anchor: 'Save technique vocabulary strictly for Q2 Writer’s Effects.',
        genome: 'EG-OB-03',
      },
      {
        weak: 'He was exhausted and fatigued after the climb.',
        strong:
          'His aching knees forced him to stop early, while thin mountain air left him gasping.',
        note: 'Prevents synonym-bundling by naming two separate physical causes.',
        anchor: 'Test if Point 2 still adds new evidence if Point 1 is crossed out.',
        genome: 'EG-OB-09',
      },
      {
        weak: 'Explain in your own words "an unyielding insistence": he had an unyielding insistence.',
        strong:
          'He refused to soften his demands or compromise even slightly.',
        note: 'Converts an abstract noun phrase into a fresh active verb clause.',
        anchor: 'Swap noun phrases into clear verb-led own words.',
        genome: 'EG-OB-01',
      },
      {
        weak: 'The passage says the river rose rapidly and swept the jetty.',
        strong:
          'Fast-rising floodwater tore away the wooden landing stage.',
        note: 'Breaks a 6-word verbatim lift into concise original syntax.',
        anchor: 'Never allow 5 consecutive source words inside an own-words answer.',
        genome: 'EG-OB-01',
      },
      {
        weak: 'Why does the guide frown? Because he frowns at the tourists.',
        strong:
          'He anticipates careless littering because previous groups ignored trail warnings.',
        note: 'Answers implicit R2 "why" instead of echoing the surface gesture.',
        anchor: 'Ask: what unspoken motive lies behind the physical action?',
        genome: 'EG-OB-09',
      },
      {
        weak: 'Identify one word showing anger: "He slammed the iron ledger shut violently."',
        strong: '"Slammed"',
        note: 'When a command asks for ONE word, quoting a whole sentence forfeits credit.',
        anchor: 'Match exact word-count commands ("Give one word" = single word only).',
        genome: 'EG-OB-09',
      },
      {
        weak: 'She secretly admired her rival because she was nice.',
        strong:
          'Although outwardly defensive, her careful preservation of the rival’s blueprints reveals quiet respect.',
        note: 'Grounds Q3(b) implicit attitude in a concrete behavioural clue.',
        anchor: 'Pair Attitude Label + Textual Clue + Unspoken Reason.',
        genome: 'EG-OB-09',
      },
      {
        weak: 'The village lost income and also had less money.',
        strong:
          'First, road closures halted fruit exports; second, seasonal tourism collapsed.',
        note: 'Replaces padded repetition with two concrete economic impacts.',
        anchor: 'Audit every 2-mark answer for two distinct causes or outcomes.',
        genome: 'EG-OB-09',
      },
      {
        weak: 'In paragraph 4, the boat leaked, and in paragraph 1 the sky was dark.',
        strong:
          'Within paragraph 4 alone, frayed caulking let freezing bilge water seep through the hull.',
        note: 'Respects strict paragraph-boundary filters in Cambridge Q1.',
        anchor: 'Check the paragraph number in the question before lifting evidence.',
        genome: 'EG-OB-09',
      },
      {
        weak: 'This means the bridge was completely dilapidated and ruined.',
        strong:
          'The crossing had rotted beyond safe repair after years of neglect.',
        note: 'Explains vocabulary in context using plain everyday precision.',
        anchor: 'Never define a hard word with another equally vague synonym.',
        genome: 'EG-OB-01',
      },
    ],
    quickQuizCheck: {
      question:
        'A 2-mark Q1 item asks: "Using your own words, give two reasons why the archivist stayed late." Which response earns 2/2?',
      options: [
        'First, he wanted to dry damp ledgers before mould spread; second, he promised to deliver tax figures before dawn.',
        'He stayed late because he was reluctant to leave and did not want to go home.',
        'The writer uses imagery to show the archivist stayed late in the damp room.',
      ],
      correctAnswer:
        'First, he wanted to dry damp ledgers before mould spread; second, he promised to deliver tax figures before dawn.',
      explanation:
        'It provides two genuinely distinct reasons completely in fresh own words without literary-technique filler.',
    },
    activeForge: {
      scenarioContext:
        'Source line: "The curator remained deeply reluctant to surrender the fragile ledger." Upgrade the lifted 2-mark reply below into clean own words with two distinct points (fragility + personal mistrust).',
      flawedDraftLine:
        'The curator was deeply reluctant and hesitant to surrender the fragile ledger.',
      requiredConcepts: ['delicate', 'hesitated', 'mistrust'],
      forbiddenTraps: ['deeply reluctant', 'surrender the fragile ledger'],
      modelUpgradeLine:
        'First, the archivist hesitated to hand over the delicate record because careless handling could tear its pages; second, he mistrusted the council’s storage safeguards.',
      coachingTip:
        'Split the two reasons clearly ("First...; second...") and drop "reluctant" and "fragile ledger".',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d2',
    orderIndex: 2,
    title: 'Writer’s Effects Connotation Verbs (Suspense & Menace)',
    categoryLabel: 'R4 Language Zoom',
    summary:
      'Precision analytical verbs for unpacking gothic, storm, and tension extracts without "vivid picture" filler.',
    keyExaminerRule:
      'Pair a literal definition with a sharp connotation noun ("predatory urgency", "claustrophobic dread") on every chosen phrase.',
    pairs: [
      {
        weak: '"Loomed" creates a vivid picture in the reader’s mind.',
        strong:
          '"Loomed" implies an intimidating, towering presence overshadowing the narrator, evoking quiet dread.',
        note: 'Delivers physical scale + psychological threat.',
        anchor: 'State literal scale, then name the exact menace felt.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Crept" is a good verb showing slow movement.',
        strong:
          '"Crept" suggests stealthy, almost predatory intrusion, making the rising mist feel deliberately hostile.',
        note: 'Transforms "slow" into deliberate covert threat.',
        anchor: 'Ask what animal or human motive the verb borrows.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Clawed at the shutters" is personification which attracts the reader.',
        strong:
          '"Clawed" turns the wind into a frantic, sharp-nailed intruder trying to breach shelter, heightening claustrophobic panic.',
        note: 'Unpacks violent physical desperation instead of just naming personification.',
        anchor: 'Always explain WHAT the personified force resembles.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Suffocating silence" shows it was very quiet.',
        strong:
          '"Suffocating" implies oppressive stillness that actively drains breath and freedom, leaving the reader tense.',
        note: 'Connects auditory absence to physical entrapment.',
        anchor: 'Trace sensory metaphors back to bodily discomfort.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Jagged shadows" gives a spooky atmosphere.',
        strong:
          '"Jagged" associates the shifting darkness with sharp, broken edges, hinting at unseen physical danger.',
        note: 'Replaces vague "spooky" with concrete visual sharpness.',
        anchor: 'Ban "spooky", "scary", and "interesting" in Q2.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Snapped shut" makes the story dramatic.',
        strong:
          '"Snapped" conveys abrupt, trap-like finality, signalling that escape has vanished in an instant.',
        note: 'Pinpoints sudden irreversibility rather than generic "drama".',
        anchor: 'Ask whether the sound suggests fragility or a closing trap.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Gnawed at the timber" is imagery about water.',
        strong:
          '"Gnawed" portrays the floodwater as a relentless, hungry creature gradually devouring the bridge’s strength.',
        note: 'Captures patient, destructive persistence.',
        anchor: 'Zoom into the exact connotation of the single strongest verb.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Hollow footsteps" creates suspense for the reader.',
        strong:
          '"Hollow" emphasizes cavernous emptiness, underlining the narrator’s acute isolation where no rescue is nearby.',
        note: 'Explains WHY an echo feels threatening (total isolation).',
        anchor: 'Link acoustic cues directly to vulnerability.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Bristled with iron spikes" is very descriptive.',
        strong:
          '"Bristled" evokes a defensive, hostile animal raising quills, warning intruders away from the gate.',
        note: 'Exposes the hidden defensive-aggression connotation.',
        anchor: 'Identify the biological or mechanical image tucked inside the verb.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Smothered the lantern" means the fog hid the light.',
        strong:
          '"Smothered" suggests violent, deliberate extinguishing, extinguishing safety and blinding the travellers.',
        note: 'Distinguishes neutral "hid" from choking menace.',
        anchor: 'Compare the writer’s verb against a plain synonym to spot its extra force.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Coiled around the alley" is a metaphor.',
        strong:
          '"Coiled" likens the dense smoke to a serpent tightening around prey, building slow inescapable menace.',
        note: 'Unpacks the implicit snake imagery and tightening threat.',
        anchor: 'Name the implied predator and its psychological impact.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Relentless hammering" shows loud rain.',
        strong:
          '"Relentless hammering" combines mechanical force with pitiless persistence, exhausting the sheltered family’s nerves.',
        note: 'Analyses both adjective ("pitiless") and noun ("mechanical blows").',
        anchor: 'Unpack BOTH halves when quoting a 2-word phrase.',
        genome: 'EG-OB-03',
      },
    ],
    quickQuizCheck: {
      question:
        'Why does "‘Clawed’ creates a vivid picture of wind in the reader’s mind" stay stuck in Band 2 on Q2?',
      options: [
        'Because Question 2 Writer’s Effects asks candidates to write a continuous 150-word summary of the whole narrative.',
        'It uses a generic cliché without unpacking the predatory, sharp-nailed intrusion or claustrophobic menace.',
        'Because Cambridge Paper 1 examiners forbid quoting short single verbs and require copying entire descriptive sentences.',
      ],
      correctAnswer:
        'It uses a generic cliché without unpacking the predatory, sharp-nailed intrusion or claustrophobic menace.',
      explanation:
        'Level 5 R4 analysis always traces literal meaning -> connotation -> specific atmospheric effect.',
    },
    activeForge: {
      scenarioContext:
        'Upgrade this flat Band 2 Q2 comment on the phrase "loomed over the narrow alley" into a Level 5 Meaning -> Connotation -> Effect sentence.',
      flawedDraftLine:
        '"Loomed" creates a vivid picture in the reader’s mind and makes the alley spooky.',
      requiredConcepts: ['towering', 'intimidat', 'dread'],
      forbiddenTraps: ['vivid picture', 'spooky'],
      modelUpgradeLine:
        '"Loomed" literally denotes a towering shadow hanging above the passage, connoting an intimidating, oppressive threat that fills the reader with quiet dread.',
      coachingTip:
        'Delete "vivid picture" and "spooky"; pair physical scale ("towering") with emotional menace ("dread").',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d3',
    orderIndex: 3,
    title: 'Writer’s Effects Connotation Verbs (Warmth, Wonder & Fragility)',
    categoryLabel: 'R4 Language Zoom',
    summary:
      'Analytical vocabulary for nature, nostalgia, and sympathetic character moments.',
    keyExaminerRule:
      'Name the exact emotional shift ("bittersweet reverence", "delicate vulnerability") rather than vague praise like "nice" or "peaceful".',
    pairs: [
      {
        weak: '"Flickered" is a good verb showing small light.',
        strong:
          '"Flickered" suggests unstable, fragile warmth barely surviving the draft, evoking tender anxiety.',
        note: 'Connects physical unsteadiness directly to emotional fragility.',
        anchor: 'Notice vulnerability inside delicate light verbs.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Cradled the brass kettle" shows she held it carefully.',
        strong:
          '"Cradled" borrows tender maternal care, implying the heirloom holds deep sentimental value.',
        note: 'Unpacks nurturing devotion embedded in the verb.',
        anchor: 'Ask what human relationship the physical gesture echoes.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Spilled amber across the tiles" creates nice imagery.',
        strong:
          '"Spilled" conveys effortless, generous abundance, while "amber" lends precious honeyed warmth to the bare room.',
        note: 'Separates movement ("generous abundance") from jewel-like colour.',
        anchor: 'Unpack verb and colour noun separately for maximum R4 credit.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Hushed courtyard" means nobody talked.',
        strong:
          '"Hushed" implies reverent, protective quietness, turning the courtyard into a brief sanctuary from urban stress.',
        note: 'Distinguishes eerie silence from comforting sanctuary.',
        anchor: 'Always specify whether silence feels comforting or threatening.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Threadbare shawl" shows it was old.',
        strong:
          '"Threadbare" evokes decades of patient use and modest hardship, drawing quiet sympathy for the grandmother.',
        note: 'Turns physical wear into dignified resilience and sympathy.',
        anchor: 'Read worn objects as quiet character biography.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Unfurled gently" is about flowers opening.',
        strong:
          '"Unfurled" compares the petals to delicate silk banners opening unhurriedly, inspiring calm wonder.',
        note: 'Captures unhurried grace and quiet ceremonial opening.',
        anchor: 'Highlight pace ("unhurried") alongside texture ("delicate").',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Worn smooth by generations" makes the steps sound ancient.',
        strong:
          '"Worn smooth" tangibly records centuries of faithful daily footsteps, evoking humbling continuity.',
        note: 'Links tactile smoothness to ancestral memory.',
        anchor: 'Connect tactile wear to time and community continuity.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Danced in the dust" is personification of sunlight.',
        strong:
          '"Danced" infuses stagnant attic air with playful, weightless energy, lifting the narrator’s sombre mood.',
        note: 'Shows emotional contrast between dusty stillness and lively light.',
        anchor: 'Note how joyful movement shifts the scene’s emotional tone.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Trembled on the rim" shows a water drop.',
        strong:
          '"Trembled" conveys poised vulnerability right before breaking, mirroring the speaker’s fragile composure.',
        note: 'Connects physical delicacy to concealed human emotion.',
        anchor: 'Look for subtle parallels between tiny details and character feelings.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Draped in mist" makes the valley look pretty.',
        strong:
          '"Draped" implies soft, protective silk covering the slopes, lending serene majesty to the dawn landscape.',
        note: 'Replaces "pretty" with tactile fabric imagery and serenity.',
        anchor: 'Ban "pretty" and "beautiful" — specify "serene majesty" or "delicate stillness".',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Lingering scent of cardamom" is sensory detail.',
        strong:
          '"Lingering" suggests affectionate refusal to depart, anchoring bittersweet nostalgia for family mornings.',
        note: 'Turns persistence of smell into emotional memory.',
        anchor: 'Name the exact nostalgia or warmth evoked by lingering cues.',
        genome: 'EG-OB-03',
      },
      {
        weak: '"Mended with careful stitches" shows she fixed the coat.',
        strong:
          '"Careful stitches" reflect patient devotion and quiet dignity amid scarcity, deepening reader admiration.',
        note: 'Shows how practical repair signals moral warmth.',
        anchor: 'Pair physical precision with the character trait it reveals.',
        genome: 'EG-OB-03',
      },
    ],
    quickQuizCheck: {
      question:
        'Which phrase best explains the connotation of "cradled the cracked porcelain bowl"?',
      options: [
        'It demonstrates that the character possesses sturdy physical arms alongside polite, courteous table manners around fragile kitchenware.',
        'It creates an immediately vivid picture of antique painted porcelain inside the attentive reader’s mind throughout that paragraph.',
        'It evokes tender, protective care as if holding an infant, showing the bowl carries deep sentimental value.',
      ],
      correctAnswer:
        'It evokes tender, protective care as if holding an infant, showing the bowl carries deep sentimental value.',
      explanation:
        'Pinpoints the nurturing connotation and ties it directly to emotional value.',
    },
    activeForge: {
      scenarioContext:
        'Upgrade this weak Q2 remark on "the candle flame flickered beside the cracked pane" to earn Band 5 R4 credit.',
      flawedDraftLine:
        '"Flickered" is a good verb showing small light and makes a nice peaceful scene.',
      requiredConcepts: ['fragile', 'warmth', 'anxiety'],
      forbiddenTraps: ['good verb', 'nice peaceful'],
      modelUpgradeLine:
        '"Flickered" implies fragile, unsteady warmth barely surviving the chilly draft, evoking tender anxiety for the sheltered household.',
      coachingTip:
        'Replace "good verb" and "nice" with fragility + emotional effect ("tender anxiety").',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d4',
    orderIndex: 4,
    title: 'Summary Cohesion & Compression Connectors (<=150w)',
    categoryLabel: 'Q3(a) & Précis',
    summary:
      'Tight linking structures that pack 2–3 Text B points into one crisp own-words sentence under hard word ceilings.',
    keyExaminerRule:
      'Prefer 1–2 word subordinating pivots ("Beyond", "Meanwhile", "Consequently") over wordy filler, and keep strictly zero opinions or bullets.',
    pairs: [
      {
        weak: 'In addition to the point mentioned above, it is also true that trees cool streets.',
        strong: 'Beyond absorbing noise, street canopies lower pavement heat.',
        note: 'Saves 10 words while linking two distinct R5 points cleanly.',
        anchor: 'Use "Beyond X, Y" to merge two adjacent facts.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'Firstly, trains save fuel. Secondly, trains cut delays. Thirdly, trains carry freight.',
        strong:
          'Electric rail reduces fuel use, eases congestion, and moves bulk freight reliably.',
        note: 'Replaces choppy enumerations with tight parallel verb compression.',
        anchor: 'Pack 3 related points into one parallel triad.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'In my personal opinion, solar microgrids are truly amazing for villages.',
        strong:
          'Village microgrids supply reliable clinic power and extend evening study hours.',
        note: 'Strips opinion injection (EG-OB-11) and sticks to objective facts.',
        anchor: 'Delete every "I believe", "amazing", or personal praise.',
        genome: 'EG-OB-11',
      },
      {
        weak: 'For example, in Multan in 2021, farmers like Mr. Akram saved 400 litres on Tuesday.',
        strong:
          'Drip irrigation conserves scarce groundwater across arid farms.',
        note: 'Drops minor named examples and dates that burn summary word budgets.',
        anchor: 'Distill specific examples into their general principle.',
        genome: 'EG-OB-02',
      },
      {
        weak: '• Cuts dust\n• Saves money\n• Protects roofs',
        strong:
          'Reflective roof coatings lower indoor temperatures, reduce cooling bills, and slow weather damage.',
        note: 'Converts banned note-form bullets into continuous Band 5 prose.',
        anchor: 'Cambridge Q3(a) and FBISE Précis strictly require continuous prose.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'Because of the fact that batteries remain expensive, smaller towns delay upgrades.',
        strong: 'High battery costs delay municipal upgrades.',
        note: 'Cuts "Because of the fact that" (5 words) into crisp noun-led syntax.',
        anchor: 'Replace "because of the fact that" with a direct causal subject.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'However, on the other hand, despite these gains, upkeep needs trained technicians.',
        strong: 'Yet long-term reliability requires trained local technicians.',
        note: 'Eliminates stacked triple connectors wasting 6 words.',
        anchor: 'One sharp pivot ("Yet" / "However") outperforms stacked filler.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'The passage talks about how wetlands stop floods and help birds.',
        strong: 'Urban wetlands absorb monsoon runoff while sheltering migratory birds.',
        note: 'Drops meta-framing ("The passage talks about") to start straight with points.',
        anchor: 'Never waste 6 words saying "This passage explains that...".',
        genome: 'EG-OB-02',
      },
      {
        weak: 'Précis with no heading: Reading habits strengthen memory and focus.',
        strong:
          'Title: Cognitive Benefits of Deep Reading\nSustained print reading strengthens recall and lowers distraction.',
        note: 'Satisfies mandatory FBISE/BISE 3–7 word Title rule (EG-OB-11).',
        anchor: 'FBISE/BISE précis always requires a concise 3–7 word Title.',
        genome: 'EG-OB-11',
      },
      {
        weak: 'They also face shortages of spare parts and delays in customs clearance.',
        strong: 'Customs delays and spare-part shortages further slow repairs.',
        note: 'Front-loads twin nouns for smooth academic economy.',
        anchor: 'Nominalize paired problems to cut weak "there are / they face" padding.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'This is a huge problem because citizens might stop trusting the bus system.',
        strong: 'Unpredictable timetables consequently erode commuter trust.',
        note: 'Compresses 13 words into 6 crisp objective words.',
        anchor: 'Audit sentences over 20 words and trim redundant filler.',
        genome: 'EG-OB-02',
      },
      {
        weak: 'In conclusion, to sum up everything discussed, cycling lanes help health and trade.',
        strong: 'Protected cycling lanes simultaneously improve public health and local retail footfall.',
        note: 'Drops verbose "In conclusion, to sum up" padding right before the 150w cutoff.',
        anchor: 'End cleanly on the final content point — zero concluding fluff.',
        genome: 'EG-OB-02',
      },
    ],
    quickQuizCheck: {
      question:
        'Why should you delete "In addition to the point mentioned above, I strongly believe" from a 150-word Q3(a) summary?',
      options: [
        'It wastes 11 words of your hard 150-word ceiling AND injects banned personal opinion.',
        'Because Cambridge Q3(a) continuous summaries must be formatted strictly as concise numbered margin bullet points.',
        'Because top-band Paper 1 summaries are expected to reach at least 220 continuous words for full credit.',
      ],
      correctAnswer:
        'It wastes 11 words of your hard 150-word ceiling AND injects banned personal opinion.',
      explanation:
        'Examiners stop marking after word 150 and penalize first-person editorializing.',
    },
    activeForge: {
      scenarioContext:
        'Compress this bloated, opinionated 26-word line into <=14 words of objective continuous prose covering both cooling and energy savings.',
      flawedDraftLine:
        'In addition to the point mentioned above, I strongly believe that green rooftops cool hot buildings and also save lots of electricity bills.',
      requiredConcepts: ['rooftop', 'cool', 'energy'],
      forbiddenTraps: ['i strongly believe', 'point mentioned above'],
      modelUpgradeLine:
        'Planted rooftops cool overheated buildings while lowering summer energy demand.',
      coachingTip:
        'Cut meta-filler and "I strongly believe"; merge both facts with "while".',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d5',
    orderIndex: 5,
    title: 'Directed Writing Evaluative Stance & Counter-Argument Frames',
    categoryLabel: 'Paper 2 Section A',
    summary:
      'Balanced yet firm concessive syntax for challenging weak stimulus claims in speeches, letters, reports, and articles.',
    keyExaminerRule:
      'Concede the opposing text’s surface appeal, then expose its overlooked practical flaw with audience-appropriate authority.',
    pairs: [
      {
        weak: 'Article B is completely wrong and stupid.',
        strong:
          'While Article B rightly highlights fuel savings, it overlooks the afternoon fatigue longer shifts create.',
        note: 'Authoritative, measured evaluation earns Band 5 R3 + W4.',
        anchor: 'Use "While X rightly highlights..., it overlooks..." for calm rigor.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Both sides have good points and bad points so maybe we can think about it.',
        strong:
          'Although evening sports require lighting budgets, the documented drop in exam burnout makes phased funding essential.',
        note: 'Replaces fence-sitting with a decisive, reasoned stance.',
        anchor: 'Always commit to a clear recommendation after weighing both texts.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Text 1 says uniforms save money. Text 2 says uniforms limit style.',
        strong:
          'Proponents emphasize household savings; however, mandating single-vendor blazers actually inflates costs for working families.',
        note: 'Evaluates hidden contradiction instead of mechanically summarizing Text 1/Text 2.',
        anchor: 'Never write "Text 1 says / Text 2 says" — speak in your assigned persona.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Dear Friends, I am writing a report about traffic.',
        strong:
          'Purpose & Scope: This report evaluates two proposed shuttle routes for reducing morning gate congestion.',
        note: 'Matches exact genre convention (formal report vs. chatty letter).',
        anchor: 'Lock genre markers in the opening two lines (Speech / Letter / Report / Article).',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Everyone knows phones are bad so ban them forever.',
        strong:
          'Rather than unenforceable blanket bans, supervised classroom lockboxes curb distraction while preserving emergency contact on commutes.',
        note: 'Proposes realistic implementation instead of sweeping absolutes.',
        anchor: 'Evaluative Band 5 answers weigh feasibility, not just ideals.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'The second author promises huge profits next week.',
        strong:
          'That optimistic revenue forecast rests on peak-season bookings and ignores quiet winter months.',
        note: 'Exposes unspoken assumption hidden inside the stimulus.',
        anchor: 'Spot assumptions (best-case numbers, missing costs, excluded groups).',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Some people disagree, which is fine.',
        strong:
          'Small stallholders understandably fear higher rent; pairing upgrades with a three-year rent freeze protects their livelihoods.',
        note: 'Names the specific stakeholder and resolves their objection.',
        anchor: 'Address the opposing stakeholder directly by role.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'In this speech I will tell you three things about libraries.',
        strong:
          'Fellow students, pause and picture exam week without a single quiet desk left open after three o’clock.',
        note: 'Opens a Directed Speech with direct spoken engagement.',
        anchor: 'Use direct audience address ("Fellow students", "Board members") in speeches.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'The writer of Passage B is biased.',
        strong:
          'Because the developer profits directly from parking fees, his claim that bus lanes deter shoppers warrants skepticism.',
        note: 'Proves bias from the speaker’s incentive rather than merely asserting "biased".',
        anchor: 'Link bias to concrete financial or personal self-interest.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'We should do something soon because it is important.',
        strong:
          'Launching a six-week pilot across two wings lets governors audit costs before committing full funding.',
        note: 'Closes with a concrete, verifiable recommendation.',
        anchor: 'End letters and reports with a realistic, actionable next step.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'Magazine Article: To Whom It May Concern, I submit these facts.',
        strong:
          'Beyond the Screen: Why Neighbourhood Book Clubs Are Quietly Winning Back Teen Readers',
        note: 'Uses an engaging magazine headline + lively feature register.',
        anchor: 'Match headline and register cleanly to a magazine readership.',
        genome: 'EG-OB-05',
      },
      {
        weak: 'The first text mentions noise and the second text mentions jobs.',
        strong:
          'Short-term construction employment cannot justify permanent night-time noise beside a paediatric ward.',
        note: 'Weighs competing values decisively in one crisp evaluative sentence.',
        anchor: 'Weigh human impact against economic claims directly.',
        genome: 'EG-OB-05',
      },
    ],
    quickQuizCheck: {
      question:
        'What lifts a Paper 2 Directed Writing script from Band 3 ("summarizing both texts") into Band 5 R3 Evaluation?',
      options: [
        'Remaining strictly neutral in every body paragraph so your letter never favours one competing recommendation over the other.',
        'Conceding an opposing claim’s appeal, exposing its overlooked flaw, and proposing a realistic stakeholder safeguard.',
        'Copying two full anchor sentences verbatim from each printed stimulus text so examiners verify textual accuracy immediately.',
      ],
      correctAnswer:
        'Conceding an opposing claim’s appeal, exposing its overlooked flaw, and proposing a realistic stakeholder safeguard.',
      explanation:
        'Band 5 R3 rewards critical weighing and synthesis — never neutral summaries or verbatim lifting.',
    },
    activeForge: {
      scenarioContext:
        'Upgrade this fence-sitting Directed Writing line into a decisive evaluative sentence conceding cost savings while exposing afternoon fatigue.',
      flawedDraftLine:
        'Text 1 says shorter breaks save electricity and Text 2 disagrees, so both sides have good points.',
      requiredConcepts: ['while', 'saving', 'fatigue'],
      forbiddenTraps: ['text 1 says', 'both sides have good points'],
      modelUpgradeLine:
        'While trimming afternoon breaks promises modest utility savings, it overlooks the sharp student fatigue that erodes final-period learning.',
      coachingTip:
        'Drop "Text 1 says" and "both sides have good points"; use "While..., it overlooks...".',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d6',
    orderIndex: 6,
    title: 'Colonial Petition Unlearning: Modern Formal Letters & Emails',
    categoryLabel: 'L1 Calque Repair',
    summary:
      'Eliminate "Respected Sir, I beg to state", "cope up with", "give an exam", and "kindly do the needful".',
    keyExaminerRule:
      'Sound polite through clear reasoning and courteous modal verbs — never archaic subservience or literal Urdu-to-English prepositions.',
    pairs: [
      {
        weak: 'Respected Sir, I beg to state that I cannot cope up with exam stress.',
        strong:
          'Dear Principal, overlapping mock deadlines are making it difficult for candidates to manage revision effectively.',
        note: 'Clean modern international examination register.',
        anchor: 'Replace "Respected Sir, I beg to state" with "Dear Principal / Dear Ms. Khan".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Kindly do the needful and oblige your most obedient student.',
        strong:
          'I would appreciate your reviewing this timetable proposal before Friday. Yours sincerely, Ayesha Tariq.',
        note: 'Replaces colonial sign-offs with crisp modern courtesy.',
        anchor: 'Close formal named letters with "Yours sincerely" (or "Yours faithfully" if unnamed).',
        genome: 'EG-OB-08',
      },
      {
        weak: 'We discussed about giving the science exam next Monday.',
        strong: 'We discussed sitting the science examination next Monday.',
        note: 'Fixes both "discuss about" and "give an exam" cleanly.',
        anchor: 'Candidates SIT or TAKE exams; examiners GIVE exams.',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Please revert back to me after you return back from Karachi.',
        strong: 'Please reply once you return from Karachi.',
        note: 'Eliminates redundant "back" after both "revert" and "return".',
        anchor: 'Use "reply / respond" instead of "revert back".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'The committee is comprised of six prefects.',
        strong: 'The committee comprises six prefects.',
        note: 'Uses active "comprises" (or "consists of") cleanly.',
        anchor: 'Remember: "comprises" takes NO "of"; "consists of" takes "of".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'According to me, students should avail this golden opportunity.',
        strong: 'In my view, students should make full use of this opportunity.',
        note: 'Replaces "According to me" and bare "avail this opportunity".',
        anchor: 'Reserve "according to" for external people or reports.',
        genome: 'EG-OB-08',
      },
      {
        weak: 'After passing out from school, my cousin brother joined engineering.',
        strong: 'After graduating from school, my cousin enrolled in engineering.',
        note: 'Fixes "passed out" (fainted) and "cousin brother".',
        anchor: 'Always use "graduate from" and plain "cousin".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'We entered into the auditorium and ordered for refreshments.',
        strong: 'We entered the auditorium and ordered refreshments.',
        note: 'Strips extra Urdu-influenced prepositions after transitive verbs.',
        anchor: 'Audit "enter", "discuss", "order", and "emphasize" for stray prepositions.',
        genome: 'EG-OB-08',
      },
      {
        weak: 'It is humbly requested to your good self to grant two days leave.',
        strong: 'I am writing to request two days of approved leave.',
        note: 'Direct, respectful modern British/international formal tone.',
        anchor: 'Polite clarity always outscores flowery subservience.',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Students are doing hard work to get passing marks.',
        strong: 'Students are working diligently to achieve a strong pass.',
        note: 'Fixes "do hard work" and "passing marks".',
        anchor: 'Use "work diligently" and "pass marks / a passing grade".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'With due respect I want to bring in your kind notice a broken fan.',
        strong:
          'I would like to draw your attention to a faulty ceiling fan in Room 12.',
        note: 'Natural formal idiom ("draw your attention to").',
        anchor: 'Use "draw your attention to" instead of "bring in your kind notice".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Myself Bilal and I am writing this email for telling you about bus delays.',
        strong:
          'I am Bilal Ahmed, a Year 11 commuter, writing to report recurring morning bus delays.',
        note: 'Eliminates "Myself + Name" and "for + -ing" purpose calque.',
        anchor: 'Use "I am [Name]" + "writing to [verb]".',
        genome: 'EG-OB-08',
      },
    ],
    quickQuizCheck: {
      question:
        'Which formal letter opening meets Band 5 W4 Register on Cambridge 1123 & IGCSE 0510?',
      options: [
        'Respected Sir, I beg to state that I want to bring in your kind notice about lab hours.',
        'Hey Sir, kindly do the needful and fix the lab timetable fast.',
        'Dear Principal, I am writing on behalf of Year 11 students to propose staggered laboratory booking hours.',
      ],
      correctAnswer:
        'Dear Principal, I am writing on behalf of Year 11 students to propose staggered laboratory booking hours.',
      explanation:
        'Courteous, direct modern formal register with zero colonial petition clichés.',
    },
    activeForge: {
      scenarioContext:
        'Rewrite this colonial-calque letter sentence into crisp modern formal English.',
      flawedDraftLine:
        'Respected Sir, I beg to state that we discussed about coping up with giving the exam.',
      requiredConcepts: ['dear', 'discuss', 'sit'],
      forbiddenTraps: ['respected sir', 'beg to state', 'discuss about', 'cope up'],
      modelUpgradeLine:
        'Dear Principal, our class met to discuss practical ways to manage workload before we sit the final examination.',
      coachingTip:
        'Replace "Respected Sir / beg to state / discuss about / cope up / give exam" cleanly.',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d7',
    orderIndex: 7,
    title: 'Sensory Palette: Sight, Light & Weather Atmosphere',
    categoryLabel: 'Descriptive Craft',
    summary:
      'Precise light and weather phrasing for A* Descriptive compositions without purple prose or plot drift.',
    keyExaminerRule:
      'Anchor abstract atmosphere in one concrete surface (wet tarmac, chalk dust, brass hinges) and hold a 4-zone spatial camera.',
    pairs: [
      {
        weak: 'The sun was very bright and hot in the blue sky.',
        strong:
          'Noon glare bleached the courtyard flagstones and set heat shimmering above parked bicycles.',
        note: 'Shows heat through physical surface reaction rather than telling "very hot".',
        anchor: 'Show weather through what it does to stone, metal, or cloth.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'First I woke up and walked to the park, then suddenly it rained.',
        strong:
          'Slate-grey clouds settled low above the neem canopy as the first heavy drops darkened dry brick.',
        note: 'Holds descriptive stillness without slipping into chronological action plot.',
        anchor: 'Ban "First I woke up / then suddenly" in Descriptive essays (EG-OB-04).',
        genome: 'EG-OB-04',
      },
      {
        weak: 'The sunset looked like a golden ball of fire in the sky.',
        strong:
          'Low apricot light caught the edges of corrugated awnings, stretching long violet shadows down the lane.',
        note: 'Replaces textbook cliché ("ball of fire") with observed geometry.',
        anchor: 'Track where light lands and what shadows it throws.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'There was fog everywhere and we could not see.',
        strong:
          'December mist erased the far canal bank, shrinking streetlights into blurred amber halos.',
        note: 'Captures visibility loss via concrete receding landmarks.',
        anchor: 'Describe what disappears into fog rather than just saying "very foggy".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The monsoon rain poured heavily all over the city.',
        strong:
          'Rainwater sheeted off canvas stalls and braided into muddy ribbons along the kerb.',
        note: 'Uses sharp kinetic verbs ("sheeted", "braided") with zero melodrama.',
        anchor: 'Choose one precise verb over three inflated adjectives.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The old library looked dark and dusty inside.',
        strong:
          'Slanted window shafts lit slow spirals of chalky dust drifting between cedar shelves.',
        note: 'Contrasts shadow against a narrow beam of light.',
        anchor: 'Use light-vs-shadow contrast to sculpt interior depth.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The bakery window had lots of colourful cakes.',
        strong:
          'Warm display bulbs glossed pistachio biscuits and stacked ceramic trays behind misted glass.',
        note: 'Layers texture, condensation, and focused visual grouping.',
        anchor: 'Zoom from wide facade into one tactile foreground detail.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'The night sky was full of twinkling diamonds.',
        strong:
          'Above the quiet power lines, faint winter stars steadied in the clear post-rain blackness.',
        note: 'Avoids worn "twinkling diamonds" cliché with grounded framing.',
        anchor: 'Frame the sky against a local silhouette (roofs, minarets, power lines).',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The station platform was wet and dirty.',
        strong:
          'Oily puddles mirrored flickering departure boards across cracked concrete tiles.',
        note: 'Uses reflection to fuse colour, surface, and motion.',
        anchor: 'Wet surfaces double your visual palette via reflection.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'A cold breeze blew softly on my face.',
        strong:
          'Crisp dawn air rattled tin signboards and ruffled frayed prayer mats along the verandah.',
        note: 'Makes invisible wind visible through reacting objects.',
        anchor: 'Always reveal wind through two different surfaces moving at once.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The classroom looked very neat before exams.',
        strong:
          'Pale fluorescent tubes illuminated fifty aligned wooden desks, each squared beside a lone chalk mark.',
        note: 'Creates crisp visual order and quiet tension without adjectives.',
        anchor: 'Geometry and repetition convey institutional stillness.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'Suddenly a big storm came and everyone ran away screaming.',
        strong:
          'As thunder bruised the southern horizon, shopkeepers rolled striped shutters halfway down and waited.',
        note: 'Maintains atmospheric poise instead of chaotic melodrama.',
        anchor: 'Describe collective poised anticipation rather than cartoon panic.',
        genome: 'EG-OB-04',
      },
    ],
    quickQuizCheck: {
      question:
        'Why do Cambridge examiners downgrade a Descriptive essay that begins "First I woke up, packed my bag, and suddenly a thief ran past"?',
      options: [
        'It commits Descriptive-into-Narrative plot drift (EG-OB-04) instead of holding a sensory spatial focus.',
        'Because Cambridge Paper 2 Descriptive compositions strictly forbid portraying human figures or background dialogue anywhere.',
        'Because dynamic action verbs are barred inside Descriptive scenes in favour of static adjective lists only.',
      ],
      correctAnswer:
        'It commits Descriptive-into-Narrative plot drift (EG-OB-04) instead of holding a sensory spatial focus.',
      explanation:
        'Descriptive Band 5 scripts move spatially across sensory zones rather than recounting an action plot.',
    },
    activeForge: {
      scenarioContext:
        'Upgrade this cliché-heavy weather line into a grounded surface-reaction description.',
      flawedDraftLine:
        'The sun was a golden ball of fire and it was very hot everywhere in the courtyard.',
      requiredConcepts: ['glare', 'stone', 'shimmer'],
      forbiddenTraps: ['ball of fire', 'very hot'],
      modelUpgradeLine:
        'Harsh noon glare bleached the courtyard stone while heat shimmered steadily above iron railings.',
      coachingTip:
        'Cut "ball of fire" and "very hot"; show heat acting directly on stone and railings.',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d8',
    orderIndex: 8,
    title: 'Sensory Palette: Soundscapes, Texture & Quiet Tension',
    categoryLabel: 'Descriptive Craft',
    summary:
      'Auditory and tactile craft for bazaars, railway platforms, libraries, and monsoon evenings.',
    keyExaminerRule:
      'Contrast foreground micro-sounds against a distant background hum to build immediate 3D spatial presence.',
    pairs: [
      {
        weak: 'There were many loud noises everywhere in the market.',
        strong:
          'Beneath the low roar of rickshaws, brass weights tapped steadily against tin scale pans.',
        note: 'Layered background + foreground soundscape creates instant depth.',
        anchor: 'Pair one distant drone with one crisp close-up sound.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'The train station was extremely noisy and crowded.',
        strong:
          'Metallic loudspeaker echoes floated over the shuffle of canvas trunks and the hiss of air brakes.',
        note: 'Replaces generic "noisy" with three distinct acoustic textures.',
        anchor: 'Name the material making the sound (brass, canvas, steam, iron).',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The library was dead silent like a graveyard.',
        strong:
          'Only the soft rasp of turning index pages and the ceiling fan’s rhythmic click broke the stillness.',
        note: 'Drops "dead silent like a graveyard" cliché; micro-sounds prove deep quiet.',
        anchor: 'Prove silence by naming the tiniest audible sound.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The tea smelled nice and tasted very delicious.',
        strong:
          'Steam carried crushed cardamom and scorched milk into the damp evening air.',
        note: 'Specific culinary scents outperform vague praise ("delicious").',
        anchor: 'Name two specific aromas instead of "smelled nice".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The wooden door felt rough and old when I touched it.',
        strong:
          'Splintered paint flaked coolly under my knuckles beside a loose brass latch.',
        note: 'Shows age through precise temperature and tactile flaking.',
        anchor: 'Combine temperature + surface texture in one tactile line.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'People were talking loudly in the tea stall.',
        strong:
          'Low bursts of debate rose and fell between the clink of thick glass tumblers.',
        note: 'Captures human cadence paired with physical rhythm.',
        anchor: 'Anchor human voices to the everyday rhythm of the setting.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'The rain made a tapping noise on the roof.',
        strong:
          'Fat drops drummed irregularly on corrugated iron before settling into a steady silver hum.',
        note: 'Tracks acoustic evolution from scattered beats to steady drone.',
        anchor: 'Notice how a sound changes pace over 10 seconds.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'My uniform felt wet and uncomfortable.',
        strong:
          'Damp cotton clung stubbornly to my shoulders as my shoes squelched across loose gravel.',
        note: 'Grounds physical discomfort in fabric and underfoot grit.',
        anchor: 'Include underfoot texture to anchor the narrator in space.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The carpenter workshop smelled like wood and sawdust.',
        strong:
          'Sharp cedar shavings curled around the lathe, scenting the warm room with resin and linseed oil.',
        note: 'Fuses visual curl, warmth, and exact workshop scent.',
        anchor: 'Layer one visual verb with one exact smell.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'A dog barked somewhere far away in the night.',
        strong:
          'Two lanes beyond the closed gate, a lone bark echoed once and yielded back to crickets.',
        note: 'Measures acoustic distance across a quiet neighbourhood.',
        anchor: 'Use distance cues ("two lanes beyond", "overhead") for depth.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'The exam hall felt very tense before starting.',
        strong:
          'Fifty rulers clicked softly against desk edges as the wall clock’s second hand swept past nine.',
        note: 'Builds tangible suspense purely through collective micro-sound.',
        anchor: 'Small nervous sounds build sharper tension than telling "we felt tense".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'The cloth shop had soft silks and bright fabrics.',
        strong:
          'Bolts of cool raw silk sighed softly as the merchant unrolled indigo folds across the counter.',
        note: 'Captures subtle auditory + tactile sensation of fabric.',
        anchor: 'Give quiet textures their own delicate sound verb.',
        genome: 'EG-OB-06',
      },
    ],
    quickQuizCheck: {
      question:
        'How do top-band descriptive writers convey deep quietness inside an exam hall or library without clichés?',
      options: [
        'By introducing a sudden car chase outside the building.',
        'By spotlighting tiny micro-sounds (turning pages, clock ticks, fan clicks) that prove the surrounding stillness.',
        'By writing "It was dead silent like a graveyard and pin-drop silence prevailed."',
      ],
      correctAnswer:
        'By spotlighting tiny micro-sounds (turning pages, clock ticks, fan clicks) that prove the surrounding stillness.',
      explanation:
        'Micro-sound contrast feels genuinely observed and avoids stock academy clichés.',
    },
    activeForge: {
      scenarioContext:
        'Upgrade this flat market line by pairing a distant traffic hum with one crisp foreground bazaar sound.',
      flawedDraftLine:
        'There were many loud noises everywhere in the bazaar and everyone shouted.',
      requiredConcepts: ['beneath', 'brass', 'rickshaw'],
      forbiddenTraps: ['loud noises everywhere'],
      modelUpgradeLine:
        'Beneath the distant thrum of rickshaws, brass scale weights clinked briskly against tin trays.',
      coachingTip:
        'Layer background engine hum under one sharp foreground metallic sound.',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d9',
    orderIndex: 9,
    title: 'Narrative Pacing: Restrained Emotion & Earned Resolutions',
    categoryLabel: 'Narrative Craft',
    summary:
      'Show character conflict through physical gesture, crisp dialogue beats, and understated endings (zero "woke up" clichés).',
    keyExaminerRule:
      'Focus on one high-stakes turning point and let a small physical gesture carry the emotional weight of your final sentence.',
    pairs: [
      {
        weak: 'I was shocked like a bolt from the blue and cried rivers of tears.',
        strong:
          'I read the final line twice, folded the envelope along its original crease, and set it beside my teacup.',
        note: 'Understated physical restraint scores Band 5 W1.',
        anchor: 'Replace melodramatic tears with one controlled hand gesture.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'And then my alarm rang and I woke up realizing it was all a dream.',
        strong:
          'Leaving the unposted apology on the hallway shelf, I stepped into the morning glare ready to speak in person.',
        note: 'Earns real character change instead of erasing the story with a dream twist.',
        anchor: 'Never reset a narrative with "it was all a dream".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'My blood froze in my veins and my heart skipped ten beats.',
        strong:
          'My grip tightened on the bannister until the chipped varnish bit into my palm.',
        note: 'Shows fear through concrete tactile pressure instead of stock idioms.',
        anchor: 'Ban "blood froze", "heart skipped a beat", and "bolt from the blue".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'Once upon a time in 2019, I woke up, brushed my teeth, ate toast, and caught the bus.',
        strong:
          'The departure bell chimed twice while the missing sketchbook still sat three miles behind me.',
        note: 'Opens in medias res straight inside tension with zero morning-routine throat-clearing.',
        anchor: 'Start 10 minutes before the crisis, never at breakfast.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'He walked into the room and suddenly sees his father standing there.',
        strong:
          'He pushed open the study door and stopped short when he saw his father waiting by the ledger.',
        note: 'Locks consistent past tense across every finite verb (EG-OB-10).',
        anchor: 'Verify every narrative verb stays anchored in past tense.',
        genome: 'EG-OB-10',
      },
      {
        weak: '"I am very angry with you!" he shouted angrily in a loud angry voice.',
        strong:
          '"You promised to keep the workshop open until Friday," he said, sliding the iron key across the counter.',
        note: 'Action beats carry anger cleanly without redundant "-ly" adverb stacking.',
        anchor: 'Replace "shouted angrily" with calm "said" + telling physical gesture.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'Moral of the story: we should always tell the truth to our elders.',
        strong:
          'Neither of us mentioned the shattered trophy again, yet for the first time all winter he left the spare key on my desk.',
        note: 'Shows earned trust silently instead of preaching a fable moral.',
        anchor: 'Delete explicit "Moral of the story" endings.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'She felt super nervous before going on stage.',
        strong:
          'She smoothed the damp corner of her cue card three times while the microphone hummed.',
        note: 'Shows nervous energy through involuntary repetition.',
        anchor: 'Give anxious characters a small object to fidget with.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'Then we fought for five hours, then police arrived, then we became rich.',
        strong:
          'Inside the cramped station office, two minutes of silence stretched longer than the entire journey.',
        note: 'Zooms deeply into one single scene instead of cramming a movie plot into 400 words.',
        anchor: 'One single 15-minute scene always beats a 5-year summary.',
        genome: 'EG-OB-04',
      },
      {
        weak: 'My grandmother was a very kind and loving old woman who helped everyone.',
        strong:
          'Without asking why I had missed the bus, she tucked two warm rotis into foil and nodded toward the lantern.',
        note: 'Demonstrates kindness through crisp action rather than adjectives.',
        anchor: 'Prove personality through one generous specific gesture.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'I knew in that moment that my life had changed forever and ever.',
        strong:
          'The corridor looked identical to yesterday, yet the locked trophy cabinet no longer felt out of reach.',
        note: 'Reflects quiet internal shift through a changed view of the setting.',
        anchor: 'Echo an opening visual detail at the end to show character growth.',
        genome: 'EG-OB-06',
      },
      {
        weak: 'He was guilty and felt terrible remorse inside his heart.',
        strong:
          'He stared at the scuffs on his own shoes, unable to meet his younger brother’s eyes.',
        note: 'Conveys genuine shame through gaze avoidance.',
        anchor: 'Eye contact and posture carry guilt more convincingly than abstract nouns.',
        genome: 'EG-OB-06',
      },
    ],
    quickQuizCheck: {
      question:
        'Which narrative ending best earns Band 5 W1/W2 marks in a 350–450 word Cambridge 1123 Composition?',
      options: [
        'Revealing in the final sentence that the protagonist woke up from a dream.',
        'Adding "Moral of the story: honesty is the best policy" at the bottom.',
        'A restrained physical gesture echoing an earlier object that reveals quiet character change.',
      ],
      correctAnswer:
        'A restrained physical gesture echoing an earlier object that reveals quiet character change.',
      explanation:
        'Restrained circular resolutions demonstrate control and emotional maturity.',
    },
    activeForge: {
      scenarioContext:
        'Replace this melodramatic cliché with a restrained physical gesture showing quiet shock.',
      flawedDraftLine:
        'Hearing the news hit me like a bolt from the blue and I cried rivers of tears.',
      requiredConcepts: ['folded', 'quiet', 'set'],
      forbiddenTraps: ['bolt from the blue', 'rivers of tears'],
      modelUpgradeLine:
        'I stayed quiet for a full minute, folded the notice neatly along its crease, and set it beside my notebook.',
      coachingTip:
        'Strip both clichés; show restraint through slow, deliberate hand movement.',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d10',
    orderIndex: 10,
    title: 'Punctuation Power Kit: Semicolons, Colons & Em-Dashes (W5)',
    categoryLabel: 'SPaG & Syntax',
    summary:
      'Replace comma splices with deliberate Band 5 punctuation variety across Paper 2 and FBISE SLO writing.',
    keyExaminerRule:
      'Use a semicolon between closely linked full sentences; never allow a bare comma to join two independent clauses.',
    pairs: [
      {
        weak: 'The siren faded, nobody moved from the doorway.',
        strong: 'The siren faded; still, nobody stepped beyond the doorway.',
        note: 'Fixes comma splice while tightening narrative suspense.',
        anchor: 'Test both sides of a comma: if both stand alone, swap in a semicolon or full stop.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'He packed three essentials, a compass, a notebook, and dry matches.',
        strong:
          'He packed three essentials: a brass compass, a waterproof notebook, and dry matches.',
        note: 'Uses a colon cleanly after a complete lead-in clause to introduce a list.',
        anchor: 'Colons follow a full sentence to reveal a list or sharp explanation.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'The principal, who had reviewed the budget, and she approved the lab.',
        strong:
          'The principal — having reviewed every line of the budget — approved the laboratory.',
        note: 'Uses paired em-dashes cleanly to frame an interrupting modifier.',
        anchor: 'Always close a mid-sentence em-dash with a matching partner dash.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'Power failed across Sector F, the backup inverter started seconds later.',
        strong:
          'Power failed across Sector F; fortunately, the backup inverter engaged seconds later.',
        note: 'Pairs semicolon + conjunctive adverb ("fortunately") cleanly.',
        anchor: 'Never put a comma before "however / therefore / consequently" between two clauses.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'We wanted to leave early however the main gate remained bolted.',
        strong:
          'We intended to leave early; however, the main gate remained bolted.',
        note: 'Fixes the classic missing semicolon before "however".',
        anchor: 'Pattern lock: Clause 1 + ; however, + Clause 2.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'Only one clue mattered, the rusted timetable tucked behind the mirror.',
        strong:
          'Only one clue mattered: the rusted timetable tucked behind the mirror.',
        note: 'Dramatic colon spotlights a single crucial reveal.',
        anchor: 'Use a colon for deliberate dramatic spotlighting in compositions.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'The rain stopped, the lanterns flickered, the street stayed empty, we waited.',
        strong:
          'Although the rain stopped and the lanterns steadied, the street remained empty. We waited.',
        note: 'Breaks a 4-clause comma-splice chain into subordinate flow + punchy short sentence.',
        anchor: 'Pair one flowing complex sentence with a crisp 2–5 word anchor sentence.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'Its clear that the schools library lost it’s oldest atlas.',
        strong: 'It’s clear that the school’s library lost its oldest atlas.',
        note: 'Separates contraction ("It’s"), possessive noun ("school’s"), and possessive pronoun ("its").',
        anchor: 'Proofread "its" vs. "it’s" in the final 2 minutes of every exam.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'Neither the prefects nor the coach were ready for the downpour.',
        strong: 'Neither the prefects nor the coach was ready for the downpour.',
        note: 'Applies strict proximity verb agreement ("coach" -> singular "was").',
        anchor: 'With "neither...nor", match the verb to the closer subject.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'Walking across the damp courtyard, the chipped tiles slipped beneath me.',
        strong:
          'Walking across the damp courtyard, I felt the chipped tiles shift beneath my heels.',
        note: 'Repairs dangling participial modifier so the true doer follows the comma.',
        anchor: 'Check that the subject after the opening comma actually performs the "-ing" verb.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'The team worked hard and they checked data and they won the prize.',
        strong:
          'Having verified every measurement twice, the team secured first prize.',
        note: 'Upgrades repetitive "and...and..." coordination into Band 5 subordination.',
        anchor: 'Replace repetitive "and" chains with a participial opener.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'She feared one outcome more than failure, disappointing her mentor.',
        strong:
          'She feared one outcome more than failure — disappointing her mentor.',
        note: 'Single terminal em-dash adds crisp rhetorical emphasis.',
        anchor: 'Use one final em-dash sparingly for emotional climax.',
        genome: 'EG-OB-07',
      },
    ],
    quickQuizCheck: {
      question:
        'Which sentence repairs the comma splice in "The bell rang, however nobody closed their script" with Band 5 W5 accuracy?',
      options: [
        'The bell rang; however, nobody closed their script.',
        'The bell rang, however, nobody stopped writing their essay.',
        'The bell rang however; nobody put down their pen.',
      ],
      correctAnswer: 'The bell rang; however, nobody closed their script.',
      explanation:
        'Conjunctive adverbs joining two full clauses take a semicolon BEFORE and a comma AFTER.',
    },
    activeForge: {
      scenarioContext:
        'Repair this comma splice + "however" fault using clean Band 5 semicolon punctuation.',
      flawedDraftLine:
        'The generator hummed back to life, however the projector remained dark.',
      requiredConcepts: ['generator', '; however,', 'projector'],
      forbiddenTraps: [', however'],
      modelUpgradeLine:
        'The generator hummed back to life; however, the classroom projector remained completely dark.',
      coachingTip:
        'Place a semicolon right before "however" and a comma directly after it.',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d11',
    orderIndex: 11,
    title: 'FBISE / BISE Urdu-to-English Tense & Idiom Bridges',
    categoryLabel: 'Pakistani Board SLO',
    summary:
      'High-frequency Urdu board translation traps (present/past perfect continuous, conditional clauses, habitual past, and prepositions).',
    keyExaminerRule:
      'Translate idiomatic meaning and English time-aspect ("used to", "had been ... since") rather than word-for-word Urdu syntax.',
    pairs: [
      {
        weak: 'It is raining since morning and we discussed about returning back.',
        strong:
          'It has been raining since morning, and we discussed returning home.',
        note: 'Corrects present-perfect-continuous aspect and removes redundant prepositions.',
        anchor: 'Always pair "since / for" duration with "has/have/had been + -ing".',
        genome: 'EG-OB-10',
      },
      {
        weak: 'Years ago children go to the canal every evening to swim.',
        strong: 'Years ago, children used to walk to the canal every evening to swim.',
        note: 'Captures Urdu habitual past ("جایا کرتے تھے") without present drift.',
        anchor: 'Lock "جایا کرتے تھے / پڑھا کرتے تھے" into "used to + verb".',
        genome: 'EG-OB-10',
      },
      {
        weak: 'Before the doctor reached, the patient died.',
        strong: 'The patient had passed away before the doctor arrived.',
        note: 'Applies Past Perfect to the earlier of two past events.',
        anchor: 'Earlier past event = "had + V3"; later past event = simple past.',
        genome: 'EG-OB-10',
      },
      {
        weak: 'If he will work hard, he will pass the board exam.',
        strong: 'If he works diligently, he will pass the board examination.',
        note: 'Drops banned "will" inside the "if" condition clause.',
        anchor: 'First Conditional lock: "If + Present Simple, ... will + V1".',
        genome: 'EG-OB-07',
      },
      {
        weak: 'They do not make noise in the library.',
        strong: 'They never make a noise in the library.',
        note: 'Restores mandatory English indefinite article ("make a noise").',
        anchor: 'Remember fixed article idioms: "make a noise", "tell a lie", "speak the truth".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'She is senior than me by two classes.',
        strong: 'She is senior to me by two grades.',
        note: 'Uses Latinate comparative preposition "to" ("senior to", "prefer to").',
        anchor: '"Senior / junior / superior / prefer" always take "to", never "than".',
        genome: 'EG-OB-08',
      },
      {
        weak: 'No sooner did the rain stop when farmers entered into the fields.',
        strong: 'No sooner had the rain stopped than the farmers entered the fields.',
        note: 'Pairs "No sooner ... than" and drops redundant "into" after "entered".',
        anchor: 'No sooner -> than; Hardly/Scarcely -> when.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'He gave a speech and did hard struggle for clean water.',
        strong: 'He delivered a speech and strove tirelessly for clean water.',
        note: 'Replaces Urdu verb-noun calque "did hard struggle" with crisp English verb.',
        anchor: 'Swap "do + noun" Urdu patterns into single active English verbs.',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Although he was tired, yet he finished his homework.',
        strong: 'Although he was exhausted, he finished his assignment.',
        note: 'Removes double conjunction ("Although ... yet").',
        anchor: 'Use EITHER "Although" OR "but/yet" — never both in one sentence.',
        genome: 'EG-OB-07',
      },
      {
        weak: 'I am living in Rawalpindi from five years.',
        strong: 'I have been living in Rawalpindi for five years.',
        note: 'Fixes continuous aspect + "for" (duration) vs. "since" (point in time).',
        anchor: 'Duration ("five years") takes "for"; starting point ("2021") takes "since".',
        genome: 'EG-OB-10',
      },
      {
        weak: 'He asked me that where was I going.',
        strong: 'He asked me where I was going.',
        note: 'Fixes indirect speech word order and removes stray "that".',
        anchor: 'Reported wh-questions keep normal subject-before-verb order with no "that".',
        genome: 'EG-OB-07',
      },
      {
        weak: 'One must do his duty honestly.',
        strong: 'One must carry out one’s duty honestly.',
        note: 'Maintains consistent indefinite pronoun reference ("one -> one’s").',
        anchor: 'Keep pronoun agreement consistent across formal proverbs.',
        genome: 'EG-OB-07',
      },
    ],
    quickQuizCheck: {
      question:
        'Which English translation of "وہ دو گھنٹے سے امتحان کی تیاری کر رہی تھی" maintains exact Board tense & idiom accuracy?',
      options: [
        'She is preparing for the exam since two hours.',
        'She had been preparing for the examination for two hours.',
        'She was preparing for giving the exam from two hours.',
      ],
      correctAnswer: 'She had been preparing for the examination for two hours.',
      explanation:
        'Past duration ("دو گھنٹے سے ... رہی تھی") requires Past Perfect Continuous + "for".',
    },
    activeForge: {
      scenarioContext:
        'Fix the tense aspect, duration preposition, and L1 calques in this Urdu-to-English draft.',
      flawedDraftLine:
        'It was raining since morning, yet although roads flooded we returned back after giving an exam.',
      requiredConcepts: ['had been raining', 'returned', 'examination'],
      forbiddenTraps: ['was raining since', 'returned back', 'giving an exam', 'yet although'],
      modelUpgradeLine:
        'It had been raining since morning; although the roads flooded, we returned home safely after sitting our examination.',
      coachingTip:
        'Lock "had been raining since", drop "yet although", "returned back", and "giving an exam".',
    },
  }),

  buildAuthoredDossier({
    id: 'ob7-d12',
    orderIndex: 12,
    title: 'IGCSE 0510 / 0500 Oral Endorsement Expansion Frames',
    categoryLabel: 'Speaking Endorsement',
    summary:
      'Natural spoken signposts for Grade 1 High examiner interviews without robotic memorized speeches.',
    keyExaminerRule:
      'Speak in 3 beats: Clear Opening Stance -> Grounded Local Example -> Balanced Concession & Counter-Point.',
    pairs: [
      {
        weak: 'Yes, sports are good for health. That is all.',
        strong:
          'Team sports matter far beyond fitness: school cricket teaches quick judgment under pressure, though timetables must still protect exam revision weeks.',
        note: 'Natural multi-clause oral fluency earns Grade 1 High.',
        anchor: 'Aim for 35–65 natural words per probing turn.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Respected examiner, today my topic is technology since time immemorial.',
        strong:
          'In my view, offline digital libraries open huge doors for rural students, provided schools still prioritize daily face-to-face discussion.',
        note: 'Replaces memorized recitation formulas with crisp natural poise.',
        anchor: 'Open immediately with a personal, conversational thesis.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'No, I do not agree with you at all.',
        strong:
          'That is an understandable concern; admittedly, screen fatigue is real, yet structured twenty-minute study blocks keep attention sharp.',
        note: 'Demonstrates mature interactive concession under examiner pushback.',
        anchor: 'Acknowledge the examiner’s angle briefly before pivoting.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Pollution is bad in Pakistan.',
        strong:
          'Specifically, winter smog across Lahore forces school closures every November, proving that cleaner public transit is an educational priority too.',
        note: 'Anchors an abstract claim in a vivid local example + causal link.',
        anchor: 'Use "Specifically..." or "For instance..." to ground Move 2.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Books are better. Yes.',
        strong:
          'Print books help me retain complex chapters because my eyes track physical page positions without notification pop-ups breaking focus.',
        note: 'Expands a 4-word preference into concrete cognitive reasoning.',
        anchor: 'Always attach a "because..." mechanism to every preference.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'According to me, students should cope up with stress.',
        strong:
          'In my view, schools help students cope with assessment stress best when mock feedback focuses on one clear repair at a time.',
        note: 'Eliminates spoken L1 calques ("according to me", "cope up with").',
        anchor: 'Clean everyday collocations boost Vocab & Register (/10).',
        genome: 'EG-OB-08',
      },
      {
        weak: 'Wait, I forgot my next point. Sorry.',
        strong:
          'Building on that economic angle, another practical factor is how small bookshops adapt when schools share community lending shelves.',
        note: 'Recovers poise naturally via a bridging signpost instead of apologizing.',
        anchor: 'Use "Building on that angle..." to buy calm thinking space.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Everybody should learn coding immediately.',
        strong:
          'While foundational coding builds logical troubleshooting, mandatory classes should never crowd out literature or clear spoken communication.',
        note: 'Balances enthusiasm with realistic curriculum trade-offs.',
        anchor: 'Show nuance with "While X builds..., it should not crowd out Y".',
        genome: 'EG-OB-05',
      },
      {
        weak: 'In a nutshell, every coin has two sides.',
        strong:
          'Ultimately, longer school mornings only help if commuter buses run reliably and homework loads are trimmed proportionally.',
        note: 'Strips memorized filler clichés for a concrete conditional conclusion.',
        anchor: 'Synthesize around real conditions instead of "two sides of a coin".',
        genome: 'EG-OB-06',
      },
      {
        weak: 'I like volunteering because it is nice.',
        strong:
          'Tutoring younger students in reading taught me patience I rarely practice in my own exam classes, since explaining a rule aloud exposes gaps in my own grasp.',
        note: 'Turns vague praise into genuine self-reflective insight.',
        anchor: 'Share what the experience concretely taught you.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Parents always force children too much.',
        strong:
          'Admittedly, parents push hard out of genuine concern for university seats; however, open conversations about realistic pacing reduce silent burnout.',
        note: 'Frames generational tension empathetically and constructively.',
        anchor: 'Empathetic concessions signal top-band interpersonal maturity.',
        genome: 'EG-OB-12',
      },
      {
        weak: 'Thank you examiner, my speech is over.',
        strong:
          'So overall, pairing local pilot trials with student feedback seems the surest path — I would be glad to explore any part of that further.',
        note: 'Invites natural examiner dialogue rather than shutting down the conversation.',
        anchor: 'Treat IGCSE Oral as a thoughtful conversation, not a monologue.',
        genome: 'EG-OB-12',
      },
    ],
    quickQuizCheck: {
      question:
        'Which spoken reply unlocks Move 3 (Nuanced Concession) for Grade 1 (High) Oral Endorsement?',
      options: [
        'Respected examiner, digital tablets are truly an extraordinary blessing of modern science since time immemorial across schools worldwide.',
        'Yes, digital tablets are definitely very convenient and modern for secondary pupils to carry around school. That is all.',
        'Admittedly, offline tablets require careful charging plans; however, sharing curated study packs cuts textbook printing waste significantly.',
      ],
      correctAnswer:
        'Admittedly, offline tablets require careful charging plans; however, sharing curated study packs cuts textbook printing waste significantly.',
      explanation:
        'Concedes a genuine practical obstacle before offering a balanced counter-point in natural speech.',
    },
    activeForge: {
      scenarioContext:
        'Expand this under-developed single-clause oral reply into a crisp 3-beat Grade 1 (High) response (Claim -> Local Example -> Concession).',
      flawedDraftLine:
        'Respected examiner, yes school libraries are good for students. That is all.',
      requiredConcepts: ['in my view', 'for example', 'however'],
      forbiddenTraps: ['respected examiner', 'that is all'],
      modelUpgradeLine:
        'In my view, quiet school libraries remain essential for deep concentration; for example, students preparing for board exams focus far better away from phone alerts, though schools must keep evening hours accessible.',
      coachingTip:
        'Drop "Respected examiner" and "That is all"; weave stance + example + concession ("however / though").',
    },
  }),
];

/* ============================================================================
 * OB8-M1 — 12 CANONICAL ERROR-GENOME BASELINE RECALL DRILLS (EG-OB-01..12)
 * ========================================================================== */

export const OLEVEL_RECALL_BASELINE_DRILLS: readonly OlevelRecallBaselineDrill[] =
  [
    {
      itemKey: 'baseline-eg-ob-01',
      lessonId: 'ob1-l2',
      errorGenomeId: 'EG-OB-01',
      domainLabel: 'Paper 1 Own-Words Paraphrase Lock',
      scenarioPrompt:
        'Text A states: "The ferryman remained fiercely protective of his weathered logbook." Which 1-mark own-words answer avoids verbatim lifting?',
      options: [
        'The boatman guarded his worn record book jealously and refused to hand it over.',
        'The ferryman remained fiercely protective of his weathered logbook.',
        'The writer uses imagery to show the ferryman was fiercely protective.',
        'He kept his weathered logbook because it was old.',
      ],
      correctAnswer:
        'The boatman guarded his worn record book jealously and refused to hand it over.',
      explanation:
        'Replaces both key lexical units ("fiercely protective" -> "guarded jealously"; "weathered logbook" -> "worn record book") with fresh syntax.',
    },
    {
      itemKey: 'baseline-eg-ob-02',
      lessonId: 'ob1-l4',
      errorGenomeId: 'EG-OB-02',
      domainLabel: '150-Word Summary & Continuous Prose Ceiling',
      scenarioPrompt:
        'In Cambridge 1123 Paper 1 Q3(a), what happens if your 9th and 10th valid summary points appear at words 158–172?',
      options: [
        'You earn bonus marks for thoroughness if you use bullet points.',
        'Examiners stop marking after word 150, so both late points earn 0 marks.',
        'Examiners award full credit if the prose is grammatically neat.',
        'Only 1 mark is deducted for going 22 words past the ceiling.',
      ],
      correctAnswer:
        'Examiners stop marking after word 150, so both late points earn 0 marks.',
      explanation:
        'Cambridge enforces a strict hard word cutoff on Q3(a) continuous summaries — aim for 132–146 words.',
    },
    {
      itemKey: 'baseline-eg-ob-03',
      lessonId: 'ob1-l3',
      errorGenomeId: 'EG-OB-03',
      domainLabel: 'Q2 Writer’s Effects 3-Step Connotation Zoom',
      scenarioPrompt:
        'Which Q2 analysis of "the gale clawed at the timber shutters" achieves Band 5 R4 credit?',
      options: [
        '"Clawed at the timber shutters" makes the paragraph very interesting and exciting to read.',
        'This quote proves the wind was blowing strongly outside the wooden house.',
        '"Clawed" turns the storm into a desperate, sharp-nailed predator trying to breach shelter, building claustrophobic menace.',
        'The writer uses personification in "clawed" which creates a vivid picture in the reader’s mind.',
      ],
      correctAnswer:
        '"Clawed" turns the storm into a desperate, sharp-nailed predator trying to breach shelter, building claustrophobic menace.',
      explanation:
        'Delivers exact predatory connotation + specific emotional impact ("claustrophobic menace") without banned "vivid picture" filler.',
    },
    {
      itemKey: 'baseline-eg-ob-04',
      lessonId: 'ob1-l1',
      errorGenomeId: 'EG-OB-04',
      domainLabel: 'Descriptive Spatial Camera vs. Narrative Drift',
      scenarioPrompt:
        'You selected the Descriptive title "A railway platform before monsoon rain." Which opening preserves pure Descriptive Band 5 craft?',
      options: [
        'First I woke up at six, packed my suitcase, and suddenly a thief snatched my ticket on the platform.',
        'Once upon a time my uncle missed his express train and chased it down the tracks.',
        'In this essay I will explain three advantages and disadvantages of train travel.',
        'Low grey clouds pressed down above the rusted awning while tea steam curled beside stacked canvas trunks.',
      ],
      correctAnswer:
        'Low grey clouds pressed down above the rusted awning while tea steam curled beside stacked canvas trunks.',
      explanation:
        'Holds a wide-to-close sensory frame without collapsing into chronological action plot.',
    },
    {
      itemKey: 'baseline-eg-ob-05',
      lessonId: 'ob1-l5',
      errorGenomeId: 'EG-OB-05',
      domainLabel: 'Paper 2 Directed Writing Evaluative Stance',
      scenarioPrompt:
        'When evaluating two opposing stimulus texts for a Directed Speech to school governors, which sentence demonstrates Band 5 R3 evaluation?',
      options: [
        'While the vendor’s proposal promises quick savings, it overlooks maintenance delays that leave science labs unusable before exams.',
        'Text 1 says one thing and Text 2 says another, so both sides have interesting views.',
        'Article B is completely foolish and nobody should read it.',
        'Dear Sir, I summarize both articles below word for word.',
      ],
      correctAnswer:
        'While the vendor’s proposal promises quick savings, it overlooks maintenance delays that leave science labs unusable before exams.',
      explanation:
        'Concedes the opposing appeal calmly and exposes its overlooked practical flaw in natural governor-facing register.',
    },
    {
      itemKey: 'baseline-eg-ob-06',
      lessonId: 'ob5-l4',
      errorGenomeId: 'EG-OB-06',
      domainLabel: 'Restrained Craft vs. Memorized Academy Clichés',
      scenarioPrompt:
        'Which narrative line replaces stock melodrama with Band 5 W1/W3 physical restraint?',
      options: [
        'The sun shone like a golden ball of fire across the dead silent graveyard street.',
        'She folded the scholarship letter slowly along its crease and placed it quietly beside her untouched tea.',
        'Like a bolt from the blue, my blood froze in my veins and she cried rivers of tears.',
        'Then my alarm rang loudly and I woke up realizing it was all a dream.',
      ],
      correctAnswer:
        'She folded the scholarship letter slowly along its crease and placed it quietly beside her untouched tea.',
      explanation:
        'Understated physical precision carries far deeper authenticity than memorized clichés.',
    },
    {
      itemKey: 'baseline-eg-ob-07',
      lessonId: 'ob5-l5',
      errorGenomeId: 'EG-OB-07',
      domainLabel: 'Comma-Splice Repair & W5 Punctuation Variety',
      scenarioPrompt:
        'Which revision cleanly fixes the comma splice in "The lights flickered out, however the choir kept singing"?',
      options: [
        'The lights flickered out however; the vocalists continued performing calmly.',
        'The lights flickered out, the choir kept singing steadily.',
        'The lights flickered out; however, the choir kept singing.',
        'The lights flickered out, however, the choir never paused its verse.',
      ],
      correctAnswer: 'The lights flickered out; however, the choir kept singing.',
      explanation:
        'Two independent clauses linked by "however" require a semicolon before "however" and a comma after it.',
    },
    {
      itemKey: 'baseline-eg-ob-08',
      lessonId: 'ob1-l5',
      errorGenomeId: 'EG-OB-08',
      domainLabel: 'Pakistani L1 Calques & Colonial Petition Repair',
      scenarioPrompt:
        'Which formal email sentence is 100% free of colonial petition templates and Urdu-to-English L1 calques?',
      options: [
        'Respected Sir, I beg to state that we discussed about coping up with giving the mocks.',
        'According to me, students must return back early and kindly do the needful.',
        'After passing out from school, my cousin brother entered into the office.',
        'Dear Coordinator, we discussed practical ways to cope with overlapping deadlines before sitting the mocks.',
      ],
      correctAnswer:
        'Dear Coordinator, we discussed practical ways to cope with overlapping deadlines before sitting the mocks.',
      explanation:
        'Clean modern formal register: "Dear Coordinator", "discussed" (no "about"), "cope with", and "sitting the mocks".',
    },
    {
      itemKey: 'baseline-eg-ob-09',
      lessonId: 'ob6-l4',
      errorGenomeId: 'EG-OB-09',
      domainLabel: '1-Mark Point Separation & 0510 Listening Word Lock',
      scenarioPrompt:
        'In IGCSE 0510 Listening, Speaker A proposes "Tuesday morning", then corrects it to "Thursday afternoon", and the gap caps answers at NO MORE THAN THREE WORDS. Which answer scores 1/1?',
      options: [
        'Thursday afternoon',
        'on the next Thursday afternoon',
        'Tuesday morning',
        'originally Tuesday morning then Thursday',
      ],
      correctAnswer: 'Thursday afternoon',
      explanation:
        'Captures the post-U-turn confirmed schedule cleanly within the strict 3-word cap (exceeding 3 words scores 0).',
    },
    {
      itemKey: 'baseline-eg-ob-10',
      lessonId: 'ob6-l3',
      errorGenomeId: 'EG-OB-10',
      domainLabel: 'Consistent Narrative & Translation Tense Lock',
      scenarioPrompt:
        'Which translation keeps consistent past-habitual and perfect-continuous tense lock with zero present-tense sliding?',
      options: [
        'Years ago, students were walking to the hall and return home every night.',
        'Years ago, students used to walk to the reading hall where it had been raining since dawn.',
        'Years ago, students go to the reading hall where it was raining since dawn.',
        'Years ago, students walked to the hall and suddenly borrow three history books.',
      ],
      correctAnswer:
        'Years ago, students used to walk to the reading hall where it had been raining since dawn.',
      explanation:
        'Locks habitual past ("used to walk") and past duration ("had been raining since dawn") cleanly.',
    },
    {
      itemKey: 'baseline-eg-ob-11',
      lessonId: 'ob3-l6',
      errorGenomeId: 'EG-OB-11',
      domainLabel: 'FBISE / BISE 1/3 Précis Title & Objectivity Rule',
      scenarioPrompt:
        'Which opening fulfills BOTH FBISE/BISE précis objectivity AND the mandatory title requirement for a 240-word passage?',
      options: [
        'Title: My Amazing Thoughts on Why Every Student Must Love Reading Today (12 words long).',
        'A 5-bullet list copying full sentences straight from the source text.',
        'Title: Civic Value of Public Libraries (78 words of third-person objective prose with zero opinions).',
        'No title, 145 words beginning "I strongly believe public libraries are wonderful for Pakistan."',
      ],
      correctAnswer:
        'Title: Civic Value of Public Libraries (78 words of third-person objective prose with zero opinions).',
      explanation:
        '240 / 3 = 80 words; includes a crisp 3–7 word Title and maintains third-person objectivity.',
    },
    {
      itemKey: 'baseline-eg-ob-12',
      lessonId: 'ob6-l5',
      errorGenomeId: 'EG-OB-12',
      domainLabel: 'IGCSE Oral Endorsement 3-Move Development',
      scenarioPrompt:
        'Which live oral response earns Grade 1 (High) responsiveness during examiner follow-up probing?',
      options: [
        'Respected examiner, today my chosen speaking topic is peer study groups and why study groups are very useful for students in our country. That is all.',
        'Yes, I completely agree with that question because studying with attentive classmates always feels more enjoyable than reading textbooks silently alone at home.',
        'No, studying independently inside a quiet bedroom is universally superior for every teenager preparing for annual board examinations across all subjects.',
        'In my view, peer study groups boost confidence; for example, explaining biology diagrams aloud exposes hidden gaps, though teachers still need to verify accuracy.',
      ],
      correctAnswer:
        'In my view, peer study groups boost confidence; for example, explaining biology diagrams aloud exposes hidden gaps, though teachers still need to verify accuracy.',
      explanation:
        'Delivers all 3 discourse moves naturally: Opening Claim -> Concrete Mechanism -> Nuanced Concession.',
    },
  ];

/* ============================================================================
 * OB8 — ALL 6 AUTHORED ARENA SLOTS
 * ========================================================================== */

export const OB8_AUTHORED_MOCK_ARENA_SLOTS: readonly OlevelMockArenaSlot[] = [
  {
    id: 'ob8-m1',
    orderIndex: 1,
    mode: 'spaced_recall_vault',
    title: 'Spaced Exam Error-Genome Vault (1d -> 3d -> 7d -> 14d)',
    durationMin: 15,
    totalMarksLabel: '12 EG-OB Families',
    summary:
      'Eliminate verbatim lifting, summary overflows, L1 calques, and comma splices on an expanding spaced schedule with a 15s spoken repair graduation gate.',
    tracksSupported: [
      'cambridge_1123',
      'igcse_0500',
      'igcse_0510',
      'pak_fbise_bise',
    ],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
  {
    id: 'ob8-m2',
    orderIndex: 2,
    mode: 'paper1_reading_summary_form_a',
    title: 'Cambridge 1123 Paper 1 Timed Mock (Reading + 150w Summary)',
    durationMin: 120,
    totalMarksLabel: '50 Marks (2h)',
    summary:
      'Form A & Form B full unseen Text A (Q1 Comprehension + Q2 Writer’s Effects) & Text B (Q3a <=150w Continuous Summary) with live word-ceiling cutoff.',
    tracksSupported: ['cambridge_1123', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
  {
    id: 'ob8-m3',
    orderIndex: 3,
    mode: 'paper2_directed_composition_form_a',
    title: 'Cambridge 1123 Paper 2 Timed Mock (Directed + Composition)',
    durationMin: 120,
    totalMarksLabel: '50 Marks (2h)',
    summary:
      'Form A & Form B compulsory 25m Directed Writing evaluating 2 opposing texts + 25m Descriptive/Narrative choice (350–450w).',
    tracksSupported: ['cambridge_1123', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
  {
    id: 'ob8-m4',
    orderIndex: 4,
    mode: 'full_1123_double_paper_form_b',
    title: 'IGCSE 0510 Weighted Paper 1 & Listening Blitz (150-Mark Simulator)',
    durationMin: 110,
    totalMarksLabel: '150 Weighted Marks',
    summary:
      'Form A & Form B exact 1.75x Paper 1 (<=120w Summary + Email) + 1.125x Multi-Voice Listening weighted threshold check.',
    tracksSupported: ['igcse_0510', 'igcse_0500'],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
  {
    id: 'ob8-m5',
    orderIndex: 5,
    mode: 'fbise_bise_slo_model_paper',
    title: 'FBISE / BISE 100-Mark SLO Model Paper (Sec A + B + C)',
    durationMin: 180,
    totalMarksLabel: '100 Marks (3h)',
    summary:
      'Form A & Form B full 3-hour board sitting: Sec A SLO Grammar + Sec B Stanza & 1/3 Précis + Sec C Report & RTL Urdu-to-English Translation.',
    tracksSupported: ['pak_fbise_bise'],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
  {
    id: 'ob8-m6',
    orderIndex: 6,
    mode: 'igcse_oral_endorsement_viva',
    title: 'IGCSE Oral Endorsement & Spoken Argument Viva Arena',
    durationMin: 15,
    totalMarksLabel: '40m -> Grade 1–5',
    summary:
      'Form A & Form B timed 2-minute topic talk + live Socratic examiner probing with Whisper prosody and 2-Laptop Co-Op Pair Room.',
    tracksSupported: ['igcse_0510', 'igcse_0500', 'cambridge_1123'],
    deliveryWave: 5,
    contentStatus: 'authored',
  },
];

/* ============================================================================
 * OB8 — ZERO-OVERLAP FORM A & FORM B TIMED SIMULATION PACKS (ob8-m2..ob8-m6)
 * ========================================================================== */

const OB8_M2_FORM_A: OlevelArenaSimulationPack = {
  slotId: 'ob8-m2',
  formId: 'form_a',
  formLabel: 'Form A · May/June Sitting',
  examCodeLabel: 'Cambridge 1123 / 0500 · Paper 1 (50 Marks)',
  paperTitle: 'Paper 1 Reading & <=150w Summary — Form A (Salt Caravan & Cool Roofs)',
  examinerBriefingNote:
    'Full-scale 2-hour Paper 1 sitting: Text A (~900w, Q1 16m + Q2 9m) and Text B (~590w, Q3a <=150w Summary 20m + Q3b Attitude 5m). Protect 50 minutes for Section B.',
  durationMin: 120,
  maxMarks: 50,
  defaultTrack: 'cambridge_1123',
  paper1ComprehensionSpec: {
    mode: 'comprehension_and_attitude',
    paperLabel: 'Section A · Text A Comprehension & Q3(b) Perspective (21 Marks)',
    examConditionLabel: 'Full-Scale Narrative Extract (~900w) · Own-Words Lock Active',
    passageTitle: 'Text A: The Midnight Salt Caravan (Form A)',
    passageIntro:
      'Sixteen-year-old Tariq accompanies his uncle Rahim’s vintage Bedford truck convoy crossing the steep Khewra salt-range switchbacks during an unexpected winter squall.',
    paragraphs: [
      {
        id: 'm2a-p1',
        number: 1,
        label: '[¶1]',
        text: 'Long before midnight, sharp needles of winter sleet struck the patched canvas hood of Uncle Rahim’s vintage Bedford truck as our three-vehicle salt convoy crawled up the steep Khewra switchbacks. Most commercial hauliers flatly refused to attempt the pass after sundown because damp red shale crumbled unpredictably beneath heavy twin axles, leaving narrow shoulders dangerously soft above the ravine. Yet Rahim insisted on departing at nine o’clock sharp so our sacks of rock salt would reach the Rawalpindi wholesale yard before dawn brokers set daily prices and before morning queues choked the weighing bridge. Behind our cab, burlap sacks stacked twelve high smelled faintly of dry earth and damp jute, groaning softly against cedar side-planks whenever the axle dipped over rain-cut ruts. Inside the shuddering cab, I gripped the brass tea thermos between my knees, watching twin headlamps carve pale tunnels through freezing valley mist while my stomach knotted quietly at every hairpin bend.',
      },
      {
        id: 'm2a-p2',
        number: 2,
        label: '[¶2]',
        text: 'Near the third stone culvert, where wind funneled off the barren ridge like an unseen tide, the diesel engine coughed sharply twice and lost pull altogether. Without raising his voice or jerking the steering wheel, Rahim let momentum carry the heavy chassis onto a scraped gravel verge barely wider than a prayer mat. Behind us, three impatient intercity freight vans slammed their air brakes and blared ragged brass horns into the dark gorge, their high beams flooding our rear mirror with blinding glare. Instead of shouting back at the cursing drivers, Rahim patted the dented steel dashboard once, switched on the amber hazard lamps, reached calmly beneath his woollen shawl for his greased crescent spanner, and stepped out into the biting gale.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2a-p3',
        number: 3,
        label: '[¶3]',
        text: 'From the lead freight van, a stout driver climbed down in a quilted jacket, waving his flashlight furiously toward our mudguards and accusing Rahim of blocking the entire hill corridor with an antique relic that belonged in a scrapyard. His assistant echoed the complaint, grumbling that delayed vegetable crates would miss the five-o’clock Mandi auction if the ridge stayed jammed for half an hour. Rahim did not interrupt a single word of their tirade; he merely angled our front wheels closer to the culvert bank, signalled cleanly with two gloved fingers to show they had four feet of firm clearance along the inner rock face, and walked straight around to unlatch our steaming bonnet.',
      },
      {
        id: 'm2a-p4',
        number: 4,
        label: '[¶4]',
        text: 'Watching through the misted passenger glass, I saw the wind whip sleet horizontally across his knitted cap while white vapour ghosted upward from the exposed engine block. Rather than fumbling wildly through the cramped metal bay, Rahim pressed two bare knuckles lightly along the brass fuel line, listened for three silent heartbeats to the metallic tick beneath the manifold, and diagnosed a frozen sediment trap almost by touch alone. Every methodical turn of his oil-stained fingers followed decades of unhurried memory—even as the wrench handle glazed over with thin frost. Halfway through bleeding the choked valve, he paused unexpectedly to drape a folded oilcloth tarpaulin over my leaking door frame so freezing gusts would stop slicing across my ankles.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2a-p5',
        number: 5,
        label: '[¶5]',
        text: 'Shamed by my own earlier urge to stay curled beside the warm heater vents, I pushed the heavy door open and stepped onto the slick shale holding the brass storm lantern at shoulder height. Rahim looked up briefly, his eyes crinkling beneath frost-dusted brows, and murmured that a steady light was worth three extra mechanics when sleet tried to drown a fuel filter. Ice stung my bare fingertips as I shielded the glass chimney with my coat lapel, steadying my stance whenever gusts buffeted the truck’s wooden cargo rails. When he asked me to prime the hand pump inside the cab on his count, my voice came out steadier than I had expected, and the old diesel caught with a deep, reassuring rumble.',
      },
      {
        id: 'm2a-p6',
        number: 6,
        label: '[¶6]',
        text: 'For the remaining two hours down the northern escarpment, the squall thinned into dry high-altitude cold while scattered village lamps blinked awake across the Potohar plain below. Rahim drove with unhurried authority, gearing down gently before every frost-slicked bridge instead of riding the foot brakes, and told quiet stories of the winters my father had shared this very bench seat before moving to the city. Along the Chakwal crossroads, lone chai-stall fires glowed amber beside stacked firewood while sleepy watchmen waved torches in recognition of Rahim’s painted mudguards and familiar brass horn. By the time a reluctant dawn bleached the eastern clouds pale silver above Rawalpindi’s timber yards, our three salt trucks rolled smoothly onto the concrete weighbridge ahead of every daytime freight carrier.',
      },
      {
        id: 'm2a-p7',
        number: 7,
        label: '[¶7]',
        text: 'Inside the steam-filled yard office, the chief clerk slid the carbon-copy weighing docket across the counter and reached for his brass stamp. To my astonishment, Uncle Rahim nodded toward me and told the clerk that his apprentice had earned the right to verify the tonnage and sign the dispatch ledger. My numb fingers hesitated barely a second before forming neat blue figures along the ruled margin, checking each truck’s tare weight twice exactly as he had taught me during summer holidays. Later, leaning against the warm fender while cardamom tea curled from dented tin tumblers, Rahim joked as usual that he was merely too stubborn to pay roadside mechanics. Yet watching him tuck my signed receipt carefully inside his breast pocket, I knew the night had given me far more than a ride over the salt hills.',
      },
    ],
    comprehensionQuestions: [
      {
        id: 'm2a-q1a',
        code: 'Q1(a)',
        targetParagraphs: [1],
        maxMarks: 1,
        questionType: 'explicit_r1',
        requiresOwnWords: false,
        commandBadge: '1 Mark · Explicit Fact (¶1)',
        questionText:
          'Give one commercial reason from [¶1] why Uncle Rahim departed at nine o’clock at night.',
        pointAnchors: [
          {
            id: 'a-market-timing',
            label:
              'Reach the Rawalpindi wholesale yard before dawn brokers set prices or queues choke the weighbridge',
            keywordGroups: [
              ['broker'],
              ['price'],
              ['queue'],
              ['weighing'],
              ['wholesale'],
              ['dawn'],
            ],
          },
        ],
        modelAnswer:
          'He wanted to deliver the rock salt to the Rawalpindi wholesale yard before dawn brokers set daily prices and before morning queues congested the weighbridge.',
        examinerNote: '1 concise factual mark grounded directly in [¶1].',
      },
      {
        id: 'm2a-q1b',
        code: 'Q1(b)',
        targetParagraphs: [1],
        maxMarks: 2,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '2 Marks · Own Words Required (¶1)',
        questionText:
          'Using your own words, give two details from [¶1] explaining why other hauliers avoided driving over the pass at night.',
        pointAnchors: [
          {
            id: 'b-unstable-rock',
            label:
              'Wet hillside rock/gravel broke away unpredictably beneath loaded vehicles',
            keywordGroups: [
              ['rock'],
              ['gravel'],
              ['slope'],
              ['unstable'],
              ['broke'],
              ['collaps'],
              ['crumb'],
            ],
          },
          {
            id: 'b-soft-edge',
            label:
              'Road edges beside the deep drop became dangerously soft and unsafe',
            keywordGroups: [
              ['edge'],
              ['verge'],
              ['gorge'],
              ['drop'],
              ['cliff'],
              ['soft'],
              ['unsafe'],
              ['margin'],
            ],
          },
        ],
        modelAnswer:
          'First, wet hillside rock broke away unpredictably beneath loaded trucks; second, the narrow road edges beside the steep drop grew dangerously soft and unsafe in darkness.',
        examinerNote:
          'Must paraphrase both "damp red shale crumbled" and "narrow shoulders dangerously soft above the ravine".',
      },
      {
        id: 'm2a-q1c',
        code: 'Q1(c)',
        targetParagraphs: [2],
        maxMarks: 2,
        questionType: 'explicit_r1',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Explicit Actions (¶2)',
        questionText:
          'State two practical safety actions Rahim takes in [¶2] immediately after the engine loses power.',
        pointAnchors: [
          {
            id: 'c-gravel-verge',
            label: 'Coasts/steers the truck smoothly onto the narrow gravel verge',
            keywordGroups: [
              ['verge'],
              ['gravel'],
              ['pull', 'over'],
              ['side'],
              ['momentum'],
            ],
          },
          {
            id: 'c-hazard-lamps',
            label: 'Turns on the amber hazard warning lights',
            keywordGroups: [
              ['hazard'],
              ['amber'],
              ['warning', 'light'],
              ['lamp'],
            ],
          },
        ],
        modelAnswer:
          'He calmly uses the truck’s remaining momentum to guide it onto the gravel verge and switches on the amber hazard lamps.',
        examinerNote: 'Two distinct explicit actions from [¶2].',
      },
      {
        id: 'm2a-q1d',
        code: 'Q1(d)',
        targetParagraphs: [3],
        maxMarks: 2,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '2 Marks · Own Words Required (¶3)',
        questionText:
          'Using your own words, explain (i) why the freight van crew were so angry in [¶3] and (ii) how Rahim handled their hostility.',
        pointAnchors: [
          {
            id: 'd-miss-auction',
            label:
              'Feared late produce deliveries would miss the early market sale',
            keywordGroups: [
              ['produce'],
              ['late'],
              ['miss', 'sale'],
              ['market'],
              ['perishable'],
              ['delay'],
            ],
          },
          {
            id: 'd-silent-clearance',
            label:
              'Remained silent, pulled tighter against the bank, and guided them cleanly past',
            keywordGroups: [
              ['silent'],
              ['quiet'],
              ['room'],
              ['pass'],
              ['space'],
              ['gesture'],
              ['guided'],
            ],
          },
        ],
        modelAnswer:
          'The crew feared delays would cause their fresh produce to miss the early market sale. Rahim stayed completely silent, tucked his tyres tighter toward the hillside, and gestured cleanly to show they had plenty of room to pass.',
        examinerNote: 'Rebuild both cause of anger and Rahim’s composed silent response.',
      },
      {
        id: 'm2a-q1e',
        code: 'Q1(e)',
        targetParagraphs: [4],
        maxMarks: 2,
        questionType: 'implicit_r2',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Implicit Inference (¶4)',
        questionText:
          'Give two things implied in [¶4] about Rahim’s technical mastery when inspecting the stalled engine.',
        pointAnchors: [
          {
            id: 'e-instinctive-touch',
            label:
              'Knows the truck so intimately he diagnoses the frozen valve purely by touch and sound',
            keywordGroups: [
              ['touch'],
              ['sound'],
              ['instinct'],
              ['listen'],
              ['familiar'],
              ['intimat'],
            ],
          },
          {
            id: 'e-decades-calm',
            label:
              'Decades of disciplined experience keep his hands methodical even in freezing frost',
            keywordGroups: [
              ['experience'],
              ['decade'],
              ['methodical'],
              ['muscle', 'memory'],
              ['calm'],
              ['unhurried'],
            ],
          },
        ],
        modelAnswer:
          'First, he knows the truck so intimately that he locates the frozen sediment trap purely by touch and careful listening; second, decades of experience keep his movements methodical despite biting frost.',
        examinerNote: 'Credit two distinct inferences about instinctive mastery and seasoned discipline.',
      },
      {
        id: 'm2a-q1f',
        code: 'Q1(f)',
        targetParagraphs: [5],
        maxMarks: 2,
        questionType: 'implicit_r2',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Character Shift (¶5)',
        questionText:
          'What do Tariq’s actions in [¶5] imply about how his attitude has changed since the start of the breakdown?',
        pointAnchors: [
          {
            id: 'f-overcomes-fear',
            label:
              'Overcomes comfort-seeking hesitation / steps into harsh cold voluntarily to share responsibility',
            keywordGroups: [
              ['comfort'],
              ['responsib'],
              ['brav'],
              ['duty'],
              ['help'],
              ['asham'],
              ['step'],
            ],
          },
          {
            id: 'f-gains-confidence',
            label:
              'Grows steadier and more self-assured under pressure while priming the pump',
            keywordGroups: [
              ['confiden'],
              ['stead'],
              ['matur'],
              ['composure'],
              ['capable'],
              ['calm'],
            ],
          },
        ],
        modelAnswer:
          'He overcomes his reluctance to leave the warm cab and chooses to share the cold work willingly; furthermore, his steady voice while priming the pump implies newfound confidence and maturity.',
        examinerNote: 'Track both willingness to endure hardship and emerging confidence.',
      },
      {
        id: 'm2a-q1g',
        code: 'Q1(g)',
        targetParagraphs: [6],
        maxMarks: 2,
        questionType: 'vocab_context',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Contextual Meaning (¶6)',
        questionText:
          'Explain what the writer means in [¶6] by (i) "unhurried authority" and (ii) "a reluctant dawn".',
        pointAnchors: [
          {
            id: 'g-authority',
            label: 'Calm, assured command of the truck without rushing or panic',
            keywordGroups: [
              ['control'],
              ['command'],
              ['assured'],
              ['calm'],
              ['mastery'],
              ['patient'],
            ],
          },
          {
            id: 'g-reluctant-dawn',
            label: 'Slow, pale, hesitant winter sunrise breaking faintly through grey clouds',
            keywordGroups: [
              ['slow'],
              ['hesitant'],
              ['faint'],
              ['pale'],
              ['gradual'],
              ['delay'],
              ['barely'],
            ],
          },
        ],
        modelAnswer:
          '"Unhurried authority" means calm, assured command over the heavy vehicle without rushing; "a reluctant dawn" describes a slow, faint winter morning light breaking hesitantly through cold clouds.',
        examinerNote: '1 mark per contextual explanation.',
      },
      {
        id: 'm2a-q1h',
        code: 'Q1(h)',
        targetParagraphs: [1, 4, 5, 7],
        maxMarks: 3,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '3 Marks · Whole-Text 3-Feeling Synthesis (Own Words)',
        questionText:
          'Using your own words, explain three distinct feelings Tariq experiences across the whole journey ([¶1]–[¶7]) and what triggers each feeling.',
        pointAnchors: [
          {
            id: 'h-early-nerves',
            label:
              'Early anxiety/fear while climbing treacherous mountain bends in freezing mist ([¶1])',
            keywordGroups: [
              ['anxious'],
              ['nervous'],
              ['fear'],
              ['tense'],
              ['uneasy'],
              ['apprehen'],
            ],
          },
          {
            id: 'h-mid-shame-gratitude',
            label:
              'Mid-trip guilt/admiration or quiet resolve triggered by Rahim shielding him with the tarpaulin ([¶4]–[¶5])',
            keywordGroups: [
              ['guilt'],
              ['shame'],
              ['admir'],
              ['grate'],
              ['determin'],
              ['resolve'],
              ['moved'],
            ],
          },
          {
            id: 'h-end-pride',
            label:
              'End-of-trip astonishment and warm pride when trusted to sign the weighing docket ([¶7])',
            keywordGroups: [
              ['proud'],
              ['pride'],
              ['amaze'],
              ['astonish'],
              ['honour'],
              ['honor'],
              ['fulfill'],
            ],
          },
        ],
        modelAnswer:
          'First, Tariq feels intense nervousness as the heavy lorry climbs icy mountain turns in thick fog. Mid-journey, seeing his uncle shield him from freezing gusts sparks quiet guilt and admiration, prompting him to step outside and help. Finally, he feels stunned pride and fulfilment when Rahim trusts him to check the cargo weight and sign the official office ledger.',
        examinerNote:
          'Official 1123 Q1(h) 3-feeling synthesis: 1 mark per distinct stage feeling + accurate own-words trigger.',
      },
      {
        id: 'm2a-q3b',
        code: 'Q3(b)',
        targetParagraphs: [2, 3, 4, 7],
        maxMarks: 5,
        questionType: 'attitude_q3b_5m',
        requiresOwnWords: false,
        commandBadge: '5 Marks · Q3(b) In-Role Perspective / Implicit Attitude',
        questionText:
          'Imagine you are Tariq replying to a classmate who thinks driving an old truck at night sounds reckless (or write analytically). Explain your attitude toward Uncle Rahim’s leadership and character, supporting your answer with details from the passage.',
        pointAnchors: [
          {
            id: 'calm-poise',
            label:
              'Deeply composed and dignified under breakdown pressure and verbal hostility',
            keywordGroups: [
              ['calm'],
              ['composed'],
              ['dignified'],
              ['patient'],
              ['unruffled'],
            ],
          },
          {
            id: 'protective-care',
            label:
              'Quietly protective and affectionate—draping tarpaulin against freezing wind',
            keywordGroups: [
              ['protective'],
              ['tarpaulin'],
              ['shield'],
              ['caring'],
              ['affection'],
            ],
          },
          {
            id: 'humble-mentor',
            label:
              'Humble, empowering mentor who hides mastery behind dry jokes and lets Tariq sign the docket',
            keywordGroups: [
              ['humble'],
              ['modest'],
              ['stubborn'],
              ['docket'],
              ['ledger'],
              ['mentor'],
              ['trust'],
            ],
          },
        ],
        attitudeLexicon: [
          'admiring',
          'respectful',
          'composed',
          'protective',
          'humble',
          'patient',
          'grateful',
          'proud',
        ],
        modelAnswer:
          'Speaking as Tariq, I hold deep admiration and respectful gratitude for Uncle Rahim rather than viewing him as reckless. Even when freight drivers cursed and blared horns, he reached "calmly" for his spanner and cleared the lane without arguing because true leadership stays composed under pressure. Moreover, pausing mid-repair to hang a "folded oilcloth tarpaulin" across my leaking window reveals quiet protective care, while joking about being "stubborn" yet inviting me to sign the weighing docket shows a humble mentor building my confidence.',
        examinerNote:
          'Awards full 5/5 for either authentic in-role first-person reply or third-person analysis combining stance adjective + textual clues + implicit why.',
      },
    ],
    spokenDefenseQuestion:
      'Summarize in 20 seconds why Rahim tucking Tariq’s signed receipt into his pocket matters more than his joke about mechanics.',
  },
  paper1WritersEffectsSpec: {
    mode: 'writers_effects_zoom',
    paperLabel: 'Section A · Q2 Writer’s Language Effects (9 Marks)',
    examConditionLabel: '1123 Q2(a)–(e) 5-Part Use of Language · 9 Marks',
    passageTitle: 'Text A Spotlight ([¶2] & [¶4]): The Midnight Salt Caravan',
    passageIntro:
      'Re-read Spotlight Paragraphs [¶2] and [¶4] below and answer Q2(a)–2(e) (or use the 0500 Holistic view).',
    paragraphs: [
      {
        id: 'm2a-w2',
        number: 2,
        label: '[¶2]',
        text: 'Near the third stone culvert, where wind funneled off the barren ridge like an unseen tide, the diesel engine coughed sharply twice and lost pull altogether. Without raising his voice or jerking the steering wheel, Rahim let momentum carry the heavy chassis onto a scraped gravel verge barely wider than a prayer mat. Behind us, three impatient intercity freight vans slammed their air brakes and blared ragged brass horns into the dark gorge, their high beams flooding our rear mirror with blinding glare. Instead of shouting back at the cursing drivers, Rahim patted the dented steel dashboard once, switched on the amber hazard lamps, reached calmly beneath his woollen shawl for his greased crescent spanner, and stepped out into the biting gale.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2a-w4',
        number: 4,
        label: '[¶4]',
        text: 'Watching through the misted passenger glass, I saw the wind whip sleet horizontally across his knitted cap while white vapour ghosted upward from the exposed engine block. Rather than fumbling wildly through the cramped metal bay, Rahim pressed two bare knuckles lightly along the brass fuel line, listened for three silent heartbeats to the metallic tick beneath the manifold, and diagnosed a frozen sediment trap almost by touch alone. Every methodical turn of his oil-stained fingers followed decades of unhurried memory—even as the wrench handle glazed over with thin frost. Halfway through bleeding the choked valve, he paused unexpectedly to drape a folded oilcloth tarpaulin over my leaking door frame so freezing gusts would stop slicing across my ankles.',
        isSpotlightExtract: true,
      },
    ],
    writersEffectsSpec: {
      maxMarks: 9,
      targetParagraphNumbers: [2, 4],
      requiredQuoteCount: 3,
      overviewTargetKeywords: [
        'harsh',
        'strain',
        'menace',
        'hostile',
        'calm',
        'vulnerab',
        'endurance',
        'tension',
      ],
      overviewInstruction:
        'Write a 1–2 sentence overall effect statement capturing the contrast between hostile mountain cold and Rahim’s composed endurance.',
      analysisInstruction:
        'Select 3 high-yield phrases and unpack Literal Meaning -> Word Connotation -> Reader Effect.',
      quoteBank: [
        {
          id: 'm2a-q-coughed',
          paragraphNumber: 2,
          quoteText: 'the diesel engine coughed sharply',
          isHighYield: true,
          connotationKeywords: ['human', 'ill', 'fragile', 'wheez', 'vulnerable'],
          effectFamilyLabel: 'Vulnerable machinery',
        },
        {
          id: 'm2a-q-ghosted',
          paragraphNumber: 4,
          quoteText: 'white vapour ghosted upward',
          isHighYield: true,
          connotationKeywords: ['eerie', 'phantom', 'spirit', 'fading', 'cold', 'haunting'],
          effectFamilyLabel: 'Eerie dying heat',
        },
        {
          id: 'm2a-q-slicing',
          paragraphNumber: 4,
          quoteText: 'freezing gusts would stop slicing',
          isHighYield: true,
          connotationKeywords: ['blade', 'knife', 'sharp', 'pain', 'violent', 'cut'],
          effectFamilyLabel: 'Blade-like winter cruelty',
        },
        {
          id: 'm2a-q-dist1',
          paragraphNumber: 2,
          quoteText: 'Near the third stone culvert',
          isHighYield: false,
          distractorReason: 'Neutral geographical location rather than charged diction.',
          connotationKeywords: [],
          effectFamilyLabel: 'Plain factual detail',
        },
        {
          id: 'm2a-q-dist2',
          paragraphNumber: 4,
          quoteText: 'Watching through the misted passenger glass',
          isHighYield: false,
          distractorReason: 'Mostly narrative framing rather than intense figurative impact.',
          connotationKeywords: [],
          effectFamilyLabel: 'Plain factual detail',
        },
      ],
      modelOverview:
        'The writer creates a tense contrast between the hostile, blade-sharp mountain winter and Rahim’s quiet mechanical endurance.',
      modelZoomAnalysis:
        '"The diesel engine coughed sharply" personifies the old truck as an ailing, vulnerable creature struggling for breath, heightening tension that the convoy may remain stranded. "White vapour ghosted upward" evokes an eerie phantom slipping silently out of the metal bay, suggesting fading warmth and ominous isolation. Finally, "freezing gusts would stop slicing" likens the night wind to a razor-sharp blade cutting painfully at exposed skin, making Rahim’s calm tarpaulin gesture feel deeply protective.',
      cambridge1123Q2SubQuestions: [
        {
          id: 'm2a-q2a',
          code: '2(a)',
          targetParagraphNumber: 2,
          maxMarks: 1,
          kind: 'given_quote_effect',
          givenQuote: 'the diesel engine coughed sharply',
          questionText:
            'What does the verb "coughed" suggest about the vintage truck in Paragraph 2?',
          pointAnchors: [
            {
              id: 'm2a-2a-anchor',
              label: 'Personifies the truck as an ailing, fragile living creature struggling for breath',
              keywordGroups: [
                ['ailing'],
                ['ill'],
                ['sick'],
                ['fragil'],
                ['struggl'],
                ['breath'],
                ['living'],
                ['vulnerab'],
              ],
            },
          ],
          modelAnswer:
            '"Coughed" personifies the truck as an ailing, vulnerable living creature struggling for breath under mountain strain.',
          examinerNote: '1 mark for capturing mechanical fragility / living-creature strain.',
        },
        {
          id: 'm2a-q2b',
          code: '2(b)',
          targetParagraphNumber: 2,
          maxMarks: 1,
          kind: 'given_quote_effect',
          givenQuote: 'barely wider than a prayer mat',
          questionText:
            'What impression is created by describing the gravel verge as "barely wider than a prayer mat"?',
          pointAnchors: [
            {
              id: 'm2a-2b-anchor',
              label: 'Stresses how dangerously cramped and precarious the stopping space is above the gorge',
              keywordGroups: [
                ['cramped'],
                ['narrow'],
                ['tiny'],
                ['precarious'],
                ['danger'],
                ['tiny'],
                ['slim'],
                ['tight'],
              ],
            },
          ],
          modelAnswer:
            'It emphasizes how precariously narrow and tiny the safe verge is beside the dark drop, intensifying suspense.',
          examinerNote: '1 mark for precarious narrowness / high-stakes margin of safety.',
        },
        {
          id: 'm2a-q2c',
          code: '2(c)',
          targetParagraphNumber: 2,
          maxMarks: 2,
          kind: 'given_quote_effect',
          givenQuote: 'blared ragged brass horns into the dark gorge, their high beams flooding our rear mirror with blinding glare',
          questionText:
            'Give two impressions created by the arriving freight vans in Paragraph 2.',
          pointAnchors: [
            {
              id: 'm2a-2c-a1',
              label: 'Aggressive, harsh, impatient noise breaking the quiet night',
              keywordGroups: [
                ['aggress'],
                ['harsh'],
                ['impatien'],
                ['hostile'],
                ['loud'],
                ['intimidat'],
                ['chaotic'],
              ],
            },
            {
              id: 'm2a-2c-a2',
              label: 'Overwhelming, disorienting light drowning Rahim’s mirror and adding pressure',
              keywordGroups: [
                ['overwhelm'],
                ['blinding'],
                ['drown'],
                ['pressure'],
                ['disorient'],
                ['trap'],
                ['glare'],
              ],
            },
          ],
          modelAnswer:
            'First, "blared ragged brass horns" conveys aggressive, hostile impatience shattering the darkness; second, "flooding ... with blinding glare" suggests overwhelming, disorienting pressure pouring down on the stalled truck.',
          examinerNote: '1 mark for aggressive auditory hostility + 1 mark for overwhelming visual glare/pressure.',
        },
        {
          id: 'm2a-q2d',
          code: '2(d)',
          targetParagraphNumber: 4,
          maxMarks: 2,
          kind: 'given_quote_effect',
          givenQuote: 'white vapour ghosted upward',
          questionText:
            'Explain two effects created by the phrase "white vapour ghosted upward" in Paragraph 4.',
          pointAnchors: [
            {
              id: 'm2a-2d-a1',
              label: 'Creates an eerie, spectral, silent visual movement in the dark cold',
              keywordGroups: [
                ['eerie'],
                ['spectral'],
                ['phantom'],
                ['haunting'],
                ['silent'],
                ['ghostly'],
              ],
            },
            {
              id: 'm2a-2d-a2',
              label: 'Implies warmth and life slipping away from the dead engine, deepening isolation',
              keywordGroups: [
                ['life'],
                ['warmth'],
                ['fading'],
                ['dying'],
                ['isolat'],
                ['fragil'],
                ['chill'],
              ],
            },
          ],
          modelAnswer:
            'First, "ghosted" creates an eerie, silent spectral drift into the freezing air; second, it implies warmth and vitality slipping away from the stalled engine, deepening cold isolation.',
          examinerNote: '1 mark for eerie spectral atmosphere + 1 mark for fading life/warmth.',
        },
        {
          id: 'm2a-q2e',
          code: '2(e)',
          targetParagraphNumber: 4,
          maxMarks: 3,
          kind: 'candidate_raw_phrase_and_effect',
          questionText:
            'Re-read Paragraph 4 ([¶4]). Copy ONE short phrase (2–6 words) of your own choice from Paragraph 4 that creates a strong impression of harsh winter hostility or tense focus, and explain its literal meaning and effect.',
          pointAnchors: [
            {
              id: 'm2a-2e-lit',
              label: 'Explains literal physical action in [¶4] accurately',
              keywordGroups: [
                ['wind'],
                ['sleet'],
                ['gust'],
                ['frost'],
                ['valve'],
                ['cold'],
                ['ankle'],
                ['wrench'],
              ],
            },
            {
              id: 'm2a-2e-eff',
              label: 'Unpacks exact violent/blade or suffocating connotations and emotional effect',
              keywordGroups: [
                ['blade'],
                ['knife'],
                ['sharp'],
                ['pain'],
                ['hostile'],
                ['cruel'],
                ['whip'],
                ['violent'],
                ['suffocat'],
                ['tension'],
                ['dread'],
              ],
            },
          ],
          acceptedRawPhrases: [
            {
              phrase: 'slicing across my ankles',
              connotationKeywords: ['blade', 'knife', 'sharp', 'cut', 'pain', 'violent', 'hostile', 'cruel'],
            },
            {
              phrase: 'wind whip sleet horizontally',
              connotationKeywords: ['lash', 'punish', 'violent', 'cruel', 'hostile', 'sting', 'relentless'],
            },
            {
              phrase: 'bleeding the choked valve',
              connotationKeywords: ['suffocat', 'wound', 'medical', 'living', 'strain', 'urgency', 'tension'],
            },
            {
              phrase: 'glazed over with thin frost',
              connotationKeywords: ['ice', 'frozen', 'numbing', 'brittle', 'harsh', 'danger', 'cold'],
            },
          ],
          modelSelectedPhrase: 'slicing across my ankles',
          modelAnswer:
            'Literally describing freezing wind entering through the leaking truck door, "slicing" carries violent, blade-like connotations of a sharp knife cutting skin, making the winter gale feel cruelly hostile and heightening appreciation for Rahim’s protective care.',
          examinerNote:
            '1 mark for selecting a valid 2–6 word raw phrase verbatim from [¶4] + 2 marks for literal meaning, precise connotation, and reader effect.',
        },
      ],
    },
    spokenDefenseQuestion:
      'Explain why "white vapour ghosted upward" feels more unsettling than writing "steam rose up".',
  },
  paper1SummarySpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Section B · Text B Continuous Summary (Q3a <= 150 Words)',
    examConditionLabel: 'Full-Scale Text B (~590w -> <=150w) · Hard Cutoff',
    passageTitle: 'Text B: Reflective Cool Roofs Across South Asian Cities (Form A)',
    passageIntro:
      'Summarize the benefits AND practical implementation challenges of reflective cool-roof coatings in no more than 150 words of continuous prose (~4:1 compression).',
    paragraphs: [
      {
        id: 'm2a-s1',
        number: 1,
        label: '[¶1]',
        text: 'Across dense urban corridors from Karachi to Multan, daytime tarmac temperatures now regularly exceed fifty degrees Celsius during May and June, trapping heat inside uninsulated brick-and-concrete flats long after sunset. In 1962, master builders in older walled quarters routinely brushed slaked limewash over clay terraces before summer arrived, a vernacular habit largely abandoned once dark bitumen waterproofing sheets became fashionable during the 1990s construction boom. Today, municipal climate engineers are reviving that principle using modern white reflective elastomeric coatings. By bouncing intense solar radiation back into the atmosphere before slabs absorb it, treated rooftops lower indoor ceiling temperatures by up to five degrees Celsius. Consequently, low-income families rely far less on costly electric fans and air-coolers, enjoying noticeably smaller monthly power bills, while public clinics and hospitals report fewer afternoon heat-exhaustion admissions during extreme peaks.',
      },
      {
        id: 'm2a-s2',
        number: 2,
        label: '[¶2]',
        text: 'Last July, bakery owner Nadeem Qureshi painted the flat roof above his Shahdara flour store after losing two sacks of yeast to stifling afternoon heat; within forty-eight hours his upper storeroom felt noticeably calmer, convincing four neighbouring tailors to split a twenty-litre drum of bright acrylic paint before the next heat advisory began. Beyond individual household comfort, city energy planners emphasize that neighbourhood-wide adoption eases dangerous afternoon strain on fragile urban power grids when residential air-conditioners normally trigger rolling transformer trips across densely packed blocks. Structural civil engineers add a quieter financial dividend: because pale surfaces expand and contract far less sharply between scorching afternoons and cooler nights, coatings slow thermal cracking that normally lets monsoon seepage degrade waterproof concrete slabs and weaken steel reinforcement bars over successive summers.',
      },
      {
        id: 'm2a-s3',
        number: 3,
        label: '[¶3]',
        text: 'Equally attractive to cash-strapped municipal councils is the speed of deployment compared with multi-year tree-planting corridors or district cooling plants. Delegates attending the 2023 South Asian Urban Resilience Symposium noted that reflective treatments require zero structural alterations to older apartment blocks, allowing ward committees to launch heat-mitigation drives before June temperatures peak. Because standard water-based emulsions can be brushed onto clean terraces using ordinary long-handled rollers and stiff brooms, trained local masonry crews can coat an entire residential rooftop in a single cool morning without importing specialized spraying machinery, erecting heavy scaffolding, or shutting down busy neighbourhood street traffic below.',
      },
      {
        id: 'm2a-s4',
        number: 4,
        label: '[¶4]',
        text: 'Nevertheless, building scientists caution that reflective programmes rarely behave like permanent fit-and-forget fixtures in dusty semi-arid cities. Fine airborne construction grit, diesel soot, and dry windblown dust settle steadily onto flat terraces, dulling solar reflectivity within a single season unless families sweep and rinse coated roofs periodically. Worse still, unregulated hardware markets have flooded neighbourhood bazaars with cheap counterfeit emulsions diluted with chalk filler; these substandard paints blister and peel rapidly during heavy monsoon downpours, forcing disappointed households to scrape and repaint surfaces far sooner than manufacturers promised.',
      },
      {
        id: 'm2a-s5',
        number: 5,
        label: '[¶5]',
        text: 'Climate suitability and housing economics introduce two final obstacles that city officials often overlook when drafting sweeping mandates. In colder northern hill towns and upland districts where winter frost lingers into February, permanently reflective roofs block welcome January sunshine and leave poorly heated interiors slightly chillier in winter, marginally increasing winter gas consumption for modest households. Meanwhile, across crowded inner-city rental blocks from Saddar to Ichhra, landlords frequently refuse to fund upfront coating expenses because monthly utility savings flow exclusively to short-term tenants rather than property owners—a classic split-incentive barrier that persists even when municipalities offer discounted paint vouchers, free labour clinics, and televised summer heat advisories.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 10,
      maxWritingMarks: 10,
      hardWordCeiling: 150,
      recommendedMinWords: 100,
      requiresPrecisTitle: false,
      taskInstruction:
        'Write a continuous own-words summary (<=150 words) covering the advantages and drawbacks of reflective cool-roof coatings. Filter out historical anecdotes and symposium figures; use zero bullet points or personal opinions.',
      contentPoints: [
        {
          id: 'p1',
          label: 'Reflects sunlight to cool indoor ceilings noticeably',
          paragraphNumber: 1,
          keywordGroups: [
            ['reflect', 'cool'],
            ['indoor', 'temperature'],
            ['lower', 'heat'],
            ['cooling', 'indoor'],
          ],
        },
        {
          id: 'p2',
          label: 'Cuts household electricity / cooling bills',
          paragraphNumber: 1,
          keywordGroups: [
            ['bill'],
            ['electric', 'cost'],
            ['power', 'expense'],
            ['utility'],
          ],
        },
        {
          id: 'p3',
          label: 'Reduces heat-illness hospital admissions',
          paragraphNumber: 1,
          keywordGroups: [
            ['heat', 'hospital'],
            ['heatstroke'],
            ['clinic'],
            ['health'],
            ['illness'],
          ],
        },
        {
          id: 'p4',
          label: 'Relieves peak load on city power grids',
          paragraphNumber: 2,
          keywordGroups: [
            ['grid'],
            ['power', 'network'],
            ['electricity', 'strain'],
          ],
        },
        {
          id: 'p5',
          label: 'Protects concrete roofs from heat cracking',
          paragraphNumber: 2,
          keywordGroups: [
            ['crack'],
            ['concrete', 'damage'],
            ['roof', 'wear'],
          ],
        },
        {
          id: 'p6',
          label: 'Quickly applied locally without specialist machinery',
          paragraphNumber: 3,
          keywordGroups: [
            ['local', 'worker'],
            ['local', 'crew'],
            ['simple', 'tool'],
            ['without', 'equipment'],
            ['without', 'machinery'],
            ['easily', 'applied'],
          ],
        },
        {
          id: 'p7',
          label: 'Dust lowers reflectivity without periodic washing',
          paragraphNumber: 4,
          keywordGroups: [
            ['dust'],
            ['wash'],
            ['rins'],
            ['clean'],
          ],
        },
        {
          id: 'p8',
          label: 'Low-grade fake paints peel in monsoon rain',
          paragraphNumber: 4,
          keywordGroups: [
            ['peel'],
            ['counterfeit'],
            ['poor-quality', 'paint'],
            ['fake', 'paint'],
            ['substandard'],
          ],
        },
        {
          id: 'p9',
          label: 'Can make colder northern homes chillier in winter',
          paragraphNumber: 5,
          keywordGroups: [
            ['winter'],
            ['cooler', 'cold'],
            ['northern'],
          ],
        },
        {
          id: 'p10',
          label: 'Landlords hesitate to pay because tenants capture bill savings',
          paragraphNumber: 5,
          keywordGroups: [
            ['landlord'],
            ['tenant'],
            ['rented'],
            ['leased'],
          ],
        },
      ],
      distractorTraps: [
        {
          id: 'd1',
          label: 'Opinion injection',
          triggerKeywords: ['i strongly believe', 'in my opinion'],
          explanation: 'Keep summaries strictly objective and third-person.',
        },
        {
          id: 'd2',
          label: 'Anecdote / minor example (Shahdara bakery)',
          triggerKeywords: ['nadeem qureshi', 'shahdara', 'yeast'],
          explanation: 'Prune individual anecdotes and focus strictly on general points.',
        },
      ],
      modelSummaryText:
        'Reflective white roof coatings bounce sunlight away, noticeably cooling indoor spaces, cutting household electricity costs, and lowering heat-related hospital visits. Across wider neighbourhoods, adoption eases peak afternoon pressure on city power grids and prevents heat-driven cracking in concrete roofs. Moreover, local workers can brush these coatings on swiftly without expensive imported equipment. However, several obstacles persist. Settling dust gradually reduces brightness unless terraces receive regular rinsing, while poor-quality fake paints peel quickly during heavy monsoon storms. In northern hill regions, pale surfaces may also make interiors slightly chillier during winter. Finally, landlords of leased apartments often resist funding upfront application because tenants rather than owners receive the resulting utility savings.',
    },
    spokenDefenseQuestion:
      'Which two anecdotes did you prune from the 590-word passage to keep all 10 points inside 150 words?',
  },
};

const OB8_M2_FORM_B: OlevelArenaSimulationPack = {
  slotId: 'ob8-m2',
  formId: 'form_b',
  formLabel: 'Form B · Oct/Nov Sitting',
  examCodeLabel: 'Cambridge 1123 / 0500 · Paper 1 (50 Marks)',
  paperTitle: 'Paper 1 Reading & <=150w Summary — Form B (Floodgate Ledger & Rainwater Wells)',
  examinerBriefingNote:
    'Unseen full-scale Form B sitting with zero stimulus overlap from Form A: Text A (~900w, Q1 16m + Q2 9m) and Text B (~590w, Q3a <=150w Summary 20m + Q3b Attitude 5m).',
  durationMin: 120,
  maxMarks: 50,
  defaultTrack: 'cambridge_1123',
  paper1ComprehensionSpec: {
    mode: 'comprehension_and_attitude',
    paperLabel: 'Section A · Text A Comprehension & Q3(b) Perspective (21 Marks)',
    examConditionLabel: 'Full-Scale Form B Narrative (~900w) · Own-Words Lock Active',
    passageTitle: 'Text A: The Floodgate Keeper’s Ledger (Form B)',
    passageIntro:
      'University civil-engineering student Sadia visits her grandfather Karim at an aging Punjab canal barrage on the evening the August monsoon floodgates must be raised.',
    paragraphs: [
      {
        id: 'm2b-p1',
        number: 1,
        label: '[¶1]',
        text: 'Long after gleaming digital telemetry panels arrived at the old canal headworks, Grandfather Karim still recorded hourly water levels in sharp graphite pencil inside a thick cloth-bound ledger. Every morning at six, he walked the length of the stone parapet in polished brown boots, checked the painted depth posts by sight, and logged subtle changes in wind direction and silt colour beside neat columns of figures. Newly appointed engineers from the provincial office often teased him gently over lunch about trusting yellowed ruled paper instead of wireless tablets linked to satellite relays. Secretly, during my first hour inside the control gallery, I shared their mild amusement and wondered if my grandfather was simply resisting modern instruments out of habit. Yet Karim remembered two violent monsoon nights ten years earlier when forked lightning sheared the hilltop signal mast cleanly in half barely twenty minutes before swollen hill-torrent water slammed into the eastern embankment.',
      },
      {
        id: 'm2b-p2',
        number: 2,
        label: '[¶2]',
        text: 'As dusk darkened the weathered concrete piers, silt-thick brown water surged furiously against the riveted iron sluices and hissed through every rusted seam like a cornered beast testing weak bars. Karim stepped squarely onto the vibrating steel catwalk, shining his heavy brass torch down along each tensioned winch cable while counting the gear teeth aloud before nodding quietly to the nervous junior operator. Damp spray soaked the cuffs of his grey waistcoat and stiffened his arthritic knees against the wind, yet he waved away the folding wooden stool I carried out from the hut, insisting that a keeper who sits loses the tremor of the gates beneath his boots.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2b-p3',
        number: 3,
        label: '[¶3]',
        text: 'Halfway through the seven-o’clock inspection, the glowing telemetry monitor inside the control room flickered amber, froze on an outdated reading from thirty minutes earlier, and dropped abruptly to a blank grey screen. Behind the control desk, two backup batteries clicked angrily as voltage dipped across the rural feeder line, plunging the wall map into uneasy green emergency light. The junior operator stared helplessly at the dead glass, tapping the reset key twice while shouting over the roar of the spillway that upstream stations were no longer responding on radio. Without showing a flicker of vindication or mocking the younger man’s panic, Karim simply pointed toward the painted iron depth staff bolted to Pier Four, called out the true rise to the nearest inch, and ordered Bay Three cranked open two notches immediately.',
      },
      {
        id: 'm2b-p4',
        number: 4,
        label: '[¶4]',
        text: 'Standing beside the trembling handrailing as the giant iron counterweights groaned upward, I felt my earlier scepticism evaporate into breathless awe. Below our boots, trapped brown current tore loose beneath the rising steel lip in a boiling white curtain that shook the masonry walkway like distant thunder. Overhead, rain hammered sideways across the sodium floodlights while dark branches and uprooted reeds spun swiftly through the opened bay instead of piling against the central pier. Karim stood completely still beside the manual gauge wheel, his face glistening with cool spray, reading the river’s shifting voice with calm concentration that made every tablet in the office feel fragile.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2b-p5',
        number: 5,
        label: '[¶5]',
        text: 'Once the crest eased safely downstream forty tense minutes later and the standby generator restored the office lamps, Karim invited me back inside the cedar-scented control hut to dry off beside a whistling brass kettle. Outside, the furious roar beneath Bay Three softened into a steady metallic rush as excess silt washed safely toward the main river channel instead of pressing against aging earthen spurs. Pulling open his locked tin desk drawer, he slid a worn brass master key across the baize tabletop and asked me to calculate the overnight discharge curve beside his own crisp pencil columns. My handwriting felt clumsy next to his forty years of neat figures, yet whenever I paused uncertainly over a conversion step, he slowed his wooden ruler gently along the column without speaking a single impatient word.',
      },
      {
        id: 'm2b-p6',
        number: 6,
        label: '[¶6]',
        text: 'Outside the rain-streaked window, night watchmen swung hurricane lanterns along the calmed levee wall, signalling that downstream villages remained dry behind intact bunds. Along the gravel drive, farmers who had waited anxiously on bicycles beside the canal bridge began pedalling homeward through puddles lit pale gold by the barrage lamps. Karim remarked with dry humour that university graduates arrived knowing every equation except how mud smells before a dyke leaks, yet his careful double-checking of my margin notes carried unmistakable respect. Comparing the restored digital printout against his handwritten log, I saw that his manual estimates during the blackout had missed the true crest by less than half an inch—an accuracy no rushed formula had prepared me to witness.',
      },
      {
        id: 'm2b-p7',
        number: 7,
        label: '[¶7]',
        text: 'Before I walked back toward the rest-house veranda near midnight, Grandfather closed the cloth ledger, wiped his graphite pencil cleanly with a cotton rag, and left the spare brass key resting neatly on top of my engineering notebook. He grumbled lightly that somebody in the family ought to keep both eyes open when storms struck next August, pretending to fuss over the latch on his thermos so I would not catch the warmth in his gaze. Overhead, the monsoon clouds had finally parted to reveal a narrow ribbon of stars reflected calmly along the lowered canal pool. Stepping into the rain-washed courtyard with the cool metal key tucked inside my palm, I felt a quiet, enduring pride—no longer a visiting student watching from the sidelines, but a trusted keeper of his craft.',
      },
    ],
    comprehensionQuestions: [
      {
        id: 'm2b-q1a',
        code: 'Q1(a)',
        targetParagraphs: [1],
        maxMarks: 1,
        questionType: 'explicit_r1',
        requiresOwnWords: false,
        commandBadge: '1 Mark · Explicit Fact (¶1)',
        questionText:
          'What event ten years earlier proved to Karim that electronic equipment alone could not be trusted ([¶1])?',
        pointAnchors: [
          {
            id: 'b-1a-lightning',
            label:
              'Lightning destroyed the signal mast minutes before monsoon floodwater hit the embankment',
            keywordGroups: [
              ['lightning'],
              ['mast'],
              ['signal'],
              ['monsoon'],
              ['embankment'],
            ],
          },
        ],
        modelAnswer:
          'Forked lightning snapped the hilltop signal mast in half twenty minutes before swollen monsoon water struck the embankment.',
        examinerNote: '1 direct factual mark from [¶1].',
      },
      {
        id: 'm2b-q1b',
        code: 'Q1(b)',
        targetParagraphs: [1],
        maxMarks: 2,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '2 Marks · Own Words Required (¶1)',
        questionText:
          'Using your own words, give two details from [¶1] describing Karim’s record-keeping habit and how younger staff reacted to it.',
        pointAnchors: [
          {
            id: 'b-1b-manual',
            label:
              'He continued logging river depths by hand in a paper book despite digital monitors',
            keywordGroups: [
              ['hand'],
              ['manual'],
              ['paper', 'book'],
              ['notebook'],
              ['written'],
            ],
          },
          {
            id: 'b-1b-teased',
            label:
              'Junior engineers joked lightly about his reliance on paper over wireless computers',
            keywordGroups: [
              ['jok'],
              ['mock'],
              ['amuse'],
              ['light-hearted'],
              ['banter'],
              ['poked', 'fun'],
              ['chided'],
            ],
          },
        ],
        modelAnswer:
          'First, he still wrote hourly water depths by hand inside a paper notebook despite modern sensors; second, junior engineers joked lightly about his reliance on old paper rather than wireless computers.',
        examinerNote: 'Rebuild both manual logging and the playful teasing in fresh wording.',
      },
      {
        id: 'm2b-q1c',
        code: 'Q1(c)',
        targetParagraphs: [2],
        maxMarks: 2,
        questionType: 'explicit_r1',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Explicit Details (¶2)',
        questionText:
          'Give two reasons from [¶2] why standing on the catwalk was physically demanding for Karim, and state why he refused the stool.',
        pointAnchors: [
          {
            id: 'b-1c-damp-knees',
            label: 'Wet spray soaked him and stiffened his arthritic knees in the wind',
            keywordGroups: [
              ['arthritic'],
              ['knee'],
              ['spray'],
              ['wind'],
              ['damp'],
            ],
          },
          {
            id: 'b-1c-feel-tremor',
            label: 'Believes standing lets him feel vibrations/tremors of the sluice gates through his boots',
            keywordGroups: [
              ['tremor'],
              ['vibrat'],
              ['boots'],
              ['feel', 'gate'],
            ],
          },
        ],
        modelAnswer:
          'Cold damp spray stiffened his arthritic knees in the wind, yet he refused the stool because he believed sitting stops a keeper from feeling the vibration of the floodgates through his boots.',
        examinerNote: '1 mark for physical strain + 1 mark for his stated reason for standing.',
      },
      {
        id: 'm2b-q1d',
        code: 'Q1(d)',
        targetParagraphs: [3],
        maxMarks: 2,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '2 Marks · Own Words Required (¶3)',
        questionText:
          'Using your own words, explain (i) what happened to the digital display in [¶3] and (ii) how Karim treated the flustered junior operator.',
        pointAnchors: [
          {
            id: 'b-1d-screen-died',
            label: 'Screen got stuck on stale data before going completely dead/blank',
            keywordGroups: [
              ['stuck'],
              ['stale'],
              ['outdated'],
              ['blank'],
              ['dead'],
              ['fail'],
              ['shut', 'off'],
            ],
          },
          {
            id: 'b-1d-no-boasting',
            label:
              'Never boasted or ridiculed the young man’s fear, acting calmly instead',
            keywordGroups: [
              ['boast'],
              ['gloat'],
              ['ridicul'],
              ['kind'],
              ['calm'],
              ['dignif'],
              ['smug'],
              ['shame'],
            ],
          },
        ],
        modelAnswer:
          'The electronic display got stuck on stale measurements and then went completely dead. Rather than gloating or ridiculing the young man’s fright, Karim stayed composed and immediately took charge.',
        examinerNote: 'Paraphrase both screen blackout and Karim’s lack of vindication/mockery.',
      },
      {
        id: 'm2b-q1e',
        code: 'Q1(e)',
        targetParagraphs: [5],
        maxMarks: 2,
        questionType: 'implicit_r2',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Implicit Inference (¶5)',
        questionText:
          'Give two things implied by Karim’s behaviour toward Sadia inside the control hut in [¶5].',
        pointAnchors: [
          {
            id: 'b-1e-patience',
            label:
              'Quiet patience and gentle encouragement when she hesitates over calculations',
            keywordGroups: [
              ['patient'],
              ['gentle'],
              ['encourag'],
              ['support'],
              ['kind'],
            ],
          },
          {
            id: 'b-1e-trust-successor',
            label:
              'Treats her as a serious successor by sliding over the master key and sharing his ledger',
            keywordGroups: [
              ['trust'],
              ['successor'],
              ['pass', 'on'],
              ['key'],
              ['mentor'],
              ['respect'],
            ],
          },
        ],
        modelAnswer:
          'Sliding across the brass master key implies he trusts her as a serious successor to his work, while silently slowing his wooden ruler whenever she hesitates implies deep patience and gentle encouragement.',
        examinerNote: 'Credit both trust/mentorship and silent patience.',
      },
      {
        id: 'm2b-q1f',
        code: 'Q1(f)',
        targetParagraphs: [6],
        maxMarks: 2,
        questionType: 'implicit_r2',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Implicit Evaluation (¶6)',
        questionText:
          'What two lessons does Sadia realize in [¶6] after comparing the restored digital printout with Karim’s pencil log?',
        pointAnchors: [
          {
            id: 'b-1f-precision',
            label:
              'Karim’s hands-on manual judgement was remarkably accurate (within half an inch)',
            keywordGroups: [
              ['accura'],
              ['precis'],
              ['inch'],
              ['reliab'],
              ['sharp'],
            ],
          },
          {
            id: 'b-1f-limits-theory',
            label:
              'Classroom equations alone cannot replace practical field instinct during real emergencies',
            keywordGroups: [
              ['theory'],
              ['equation'],
              ['formula'],
              ['practical'],
              ['field'],
              ['experience'],
            ],
          },
        ],
        modelAnswer:
          'First, she sees that Karim’s manual estimates during the outage were astonishingly accurate; second, she realizes textbook formulas alone cannot replace practical field intuition during real crises.',
        examinerNote: 'Two distinct intellectual insights grounded in [¶6].',
      },
      {
        id: 'm2b-q1g',
        code: 'Q1(g)',
        targetParagraphs: [4, 7],
        maxMarks: 2,
        questionType: 'vocab_context',
        requiresOwnWords: false,
        commandBadge: '2 Marks · Contextual Meaning (¶4 & ¶7)',
        questionText:
          'Explain in context what the writer means by (i) "reading the river’s shifting voice" ([¶4]) and (ii) "watching from the sidelines" ([¶7]).',
        pointAnchors: [
          {
            id: 'b-1g-voice',
            label:
              'Interpreting subtle changes in the water’s sound and force to judge flood danger',
            keywordGroups: [
              ['sound'],
              ['listen'],
              ['interpret'],
              ['force'],
              ['behaviour'],
              ['clue'],
              ['change'],
            ],
          },
          {
            id: 'b-1g-sidelines',
            label: 'Being a passive outsider/observer rather than an active participant',
            keywordGroups: [
              ['observer'],
              ['outsider'],
              ['passive'],
              ['uninvolved'],
              ['distance'],
              ['participa'],
            ],
          },
        ],
        modelAnswer:
          '"Reading the river’s shifting voice" means interpreting subtle changes in the rushing water’s sound and force to judge danger; "watching from the sidelines" means remaining a passive outsider instead of an active participant.',
        examinerNote: '1 mark per accurate contextual paraphrase.',
      },
      {
        id: 'm2b-q1h',
        code: 'Q1(h)',
        targetParagraphs: [1, 4, 7],
        maxMarks: 3,
        questionType: 'own_words_r1_r2',
        requiresOwnWords: true,
        commandBadge: '3 Marks · Whole-Text 3-Feeling Synthesis (Own Words)',
        questionText:
          'Using your own words, explain three distinct feelings Sadia experiences at different stages of her visit ([¶1]–[¶7]) and what causes each feeling.',
        pointAnchors: [
          {
            id: 'b-1h-early-amusement',
            label:
              'Initial mild scepticism/amusement assuming Karim was merely clinging to outdated paper ([¶1])',
            keywordGroups: [
              ['sceptic'],
              ['skeptic'],
              ['amuse'],
              ['doubt'],
              ['dismiss'],
              ['old-fashioned'],
            ],
          },
          {
            id: 'b-1h-mid-awe',
            label:
              'Mid-visit breathless awe/admiration watching him handle the blackout and roaring sluice ([¶4])',
            keywordGroups: [
              ['awe'],
              ['admir'],
              ['wonder'],
              ['impressed'],
              ['amaz'],
              ['respect'],
            ],
          },
          {
            id: 'b-1h-end-pride',
            label:
              'Final deep pride and sense of belonging when gifted the spare key ([¶7])',
            keywordGroups: [
              ['proud'],
              ['pride'],
              ['belong'],
              ['trusted'],
              ['honour'],
              ['honor'],
              ['purpose'],
            ],
          },
        ],
        modelAnswer:
          'Early on, Sadia feels mild doubt and amusement, assuming her grandfather clings to old notebooks out of habit. Watching him calmly manage the roaring floodgates during the screen failure turns that scepticism into breathless awe and respect. Finally, receiving the spare brass key fills her with enduring pride and a true sense of belonging.',
        examinerNote:
          'Official 1123 Q1(h) 3-feeling synthesis: 1 mark per distinct stage feeling + own-words trigger.',
      },
      {
        id: 'm2b-q3b',
        code: 'Q3(b)',
        targetParagraphs: [2, 3, 5, 7],
        maxMarks: 5,
        questionType: 'attitude_q3b_5m',
        requiresOwnWords: false,
        commandBadge: '5 Marks · Q3(b) In-Role Perspective / Implicit Attitude',
        questionText:
          'Imagine you are Sadia replying to a classmate who insists modern sensors make veteran keepers like Karim unnecessary (or write analytically). Explain your attitude toward Grandfather Karim’s duty and mentorship, supporting your response with passage clues.',
        pointAnchors: [
          {
            id: 'vigilant-duty',
            label:
              'Deeply dutiful and stoic, refusing physical comfort to feel gate vibrations',
            keywordGroups: [
              ['dutiful'],
              ['stoic'],
              ['vigilant'],
              ['dedicated'],
              ['stool'],
            ],
          },
          {
            id: 'calm-generous',
            label:
              'Never smug during the monitor failure—calmly rescues the crisis without mocking junior staff',
            keywordGroups: [
              ['calm'],
              ['blackout'],
              ['humble'],
              ['digni'],
              ['mock'],
              ['panick'],
            ],
          },
          {
            id: 'pride-mentor',
            label:
              'Secretly proud and encouraging mentor despite gruff teasing—leaving the brass key',
            keywordGroups: [
              ['proud'],
              ['pride'],
              ['mentor'],
              ['gentle'],
              ['brass key'],
              ['ruler'],
            ],
          },
        ],
        attitudeLexicon: [
          'admiring',
          'respectful',
          'dutiful',
          'stoic',
          'proud',
          'vigilant',
          'affectionate',
          'grateful',
        ],
        modelAnswer:
          'Speaking as Sadia, I feel immense admiration and deep respect for Grandfather Karim’s stoic vigilance and quiet mentorship. He "waved away the folding wooden stool" despite arthritic knees because he puts village safety before comfort, and when the telemetry failed he stepped in calmly without mocking the nervous operator. Although he teases graduates gruffly, gently slowing his wooden ruler and leaving the "spare brass key" on my notebook proves his fierce pride and generous trust in passing on practical wisdom.',
        examinerNote:
          'Full 5/5 rewards stance label + textual proof + implicit motivation in either in-role or analytical voice.',
      },
    ],
    spokenDefenseQuestion:
      'Why does Karim fussing with his thermos latch at the end confirm his unspoken affection for Sadia?',
  },
  paper1WritersEffectsSpec: {
    mode: 'writers_effects_zoom',
    paperLabel: 'Section A · Q2 Writer’s Language Effects (9 Marks)',
    examConditionLabel: '1123 Q2(a)–(e) 5-Part Use of Language · 9 Marks',
    passageTitle: 'Text A Spotlight ([¶2] & [¶4]): The Floodgate Keeper’s Ledger',
    passageIntro:
      'Re-read Spotlight Paragraphs [¶2] and [¶4] below and answer Q2(a)–2(e) (or use the 0500 Holistic view).',
    paragraphs: [
      {
        id: 'm2b-w2',
        number: 2,
        label: '[¶2]',
        text: 'As dusk darkened the weathered concrete piers, silt-thick brown water surged furiously against the riveted iron sluices and hissed through every rusted seam like a cornered beast testing weak bars. Karim stepped squarely onto the vibrating steel catwalk, shining his heavy brass torch down along each tensioned winch cable while counting the gear teeth aloud before nodding quietly to the nervous junior operator. Damp spray soaked the cuffs of his grey waistcoat and stiffened his arthritic knees against the wind, yet he waved away the folding wooden stool I carried out from the hut, insisting that a keeper who sits loses the tremor of the gates beneath his boots.',
        isSpotlightExtract: true,
      },
      {
        id: 'm2b-w4',
        number: 4,
        label: '[¶4]',
        text: 'Standing beside the trembling handrailing as the giant iron counterweights groaned upward, I felt my earlier scepticism evaporate into breathless awe. Below our boots, trapped brown current tore loose beneath the rising steel lip in a boiling white curtain that shook the masonry walkway like distant thunder. Overhead, rain hammered sideways across the sodium floodlights while dark branches and uprooted reeds spun swiftly through the opened bay instead of piling against the central pier. Karim stood completely still beside the manual gauge wheel, his face glistening with cool spray, reading the river’s shifting voice with calm concentration that made every tablet in the office feel fragile.',
        isSpotlightExtract: true,
      },
    ],
    writersEffectsSpec: {
      maxMarks: 9,
      targetParagraphNumbers: [2, 4],
      requiredQuoteCount: 3,
      overviewTargetKeywords: [
        'menace',
        'pressure',
        'power',
        'danger',
        'tension',
        'awe',
        'violent',
        'calm',
      ],
      overviewInstruction:
        'Summarize the overall atmosphere of violent hydraulic force contrasted with awe and steady calm in 1–2 sentences.',
      analysisInstruction:
        'Pick 3 high-yield phrases and analyze Meaning -> Connotation -> Reader Effect.',
      quoteBank: [
        {
          id: 'm2b-q-surged',
          paragraphNumber: 2,
          quoteText: 'surged furiously against the riveted iron sluices',
          isHighYield: true,
          connotationKeywords: ['violent', 'angry', 'force', 'attack', 'unstoppable'],
          effectFamilyLabel: 'Violent hydraulic force',
        },
        {
          id: 'm2b-q-hissed',
          paragraphNumber: 2,
          quoteText: 'hissed through every rusted seam',
          isHighYield: true,
          connotationKeywords: ['serpent', 'snake', 'venom', 'pressure', 'weak'],
          effectFamilyLabel: 'Predatory leak pressure',
        },
        {
          id: 'm2b-q-boiling',
          paragraphNumber: 4,
          quoteText: 'a boiling white curtain',
          isHighYield: true,
          connotationKeywords: ['volcan', 'turbulen', 'blinding', 'envelop', 'violent', 'power'],
          effectFamilyLabel: 'Overwhelming roaring cascade',
        },
        {
          id: 'm2b-q-d1',
          paragraphNumber: 2,
          quoteText: 'the folding wooden stool',
          isHighYield: false,
          distractorReason: 'Plain physical object without intense figurative imagery.',
          connotationKeywords: [],
          effectFamilyLabel: 'Plain factual detail',
        },
        {
          id: 'm2b-q-d2',
          paragraphNumber: 4,
          quoteText: 'beside the manual gauge wheel',
          isHighYield: false,
          distractorReason: 'Neutral location description rather than charged diction.',
          connotationKeywords: [],
          effectFamilyLabel: 'Plain factual detail',
        },
      ],
      modelOverview:
        'The writer creates foreboding tension and breathless awe by portraying the floodwater as a furious living predator testing aging iron barriers.',
      modelZoomAnalysis:
        '"Surged furiously" personifies the river with violent anger, suggesting an aggressive attack pounding against the gates. "Hissed through every rusted seam" evokes a menacing serpent forcing its way through decaying metal, heightening fear of structural failure. Finally, "a boiling white curtain" conveys scalding turbulence and blinding spray erupting beneath the gate, immersing the reader in thunderous awe.',
      cambridge1123Q2SubQuestions: [
        {
          id: 'm2b-q2a',
          code: '2(a)',
          targetParagraphNumber: 2,
          maxMarks: 1,
          kind: 'given_quote_effect',
          givenQuote: 'surged furiously',
          questionText:
            'What does the phrase "surged furiously" suggest about the river water in Paragraph 2?',
          pointAnchors: [
            {
              id: 'm2b-2a-anchor',
              label: 'Personifies the floodwater with violent, uncontrollable rage attacking the barrage',
              keywordGroups: [
                ['anger'],
                ['angry'],
                ['rage'],
                ['violen'],
                ['attack'],
                ['aggress'],
                ['hostile'],
                ['unstoppable'],
              ],
            },
          ],
          modelAnswer:
            '"Surged furiously" personifies the rising river with violent, hostile rage as though deliberately attacking the iron gates.',
          examinerNote: '1 mark for capturing angry personification / violent force.',
        },
        {
          id: 'm2b-q2b',
          code: '2(b)',
          targetParagraphNumber: 2,
          maxMarks: 1,
          kind: 'given_quote_effect',
          givenQuote: 'like a cornered beast testing weak bars',
          questionText:
            'Why does the writer compare the trapped water to "a cornered beast testing weak bars"?',
          pointAnchors: [
            {
              id: 'm2b-2b-anchor',
              label: 'Suggests desperate, savage danger probing aging metal for a breaking point',
              keywordGroups: [
                ['desperat'],
                ['savage'],
                ['predator'],
                ['escape'],
                ['break'],
                ['danger'],
                ['menac'],
                ['fragil'],
              ],
            },
          ],
          modelAnswer:
            'It suggests savage, desperate menace probing the aging iron sluices for any weak point to burst free.',
          examinerNote: '1 mark for savage/predatory threat against vulnerable aging barriers.',
        },
        {
          id: 'm2b-q2c',
          code: '2(c)',
          targetParagraphNumber: 4,
          maxMarks: 2,
          kind: 'given_quote_effect',
          givenQuote: 'giant iron counterweights groaned upward',
          questionText:
            'Give two impressions created by the phrase "giant iron counterweights groaned upward" in Paragraph 4.',
          pointAnchors: [
            {
              id: 'm2b-2c-a1',
              label: 'Conveys immense physical weight and monumental industrial scale',
              keywordGroups: [
                ['heavy'],
                ['weight'],
                ['massive'],
                ['immense'],
                ['scale'],
                ['colossal'],
              ],
            },
            {
              id: 'm2b-2c-a2',
              label: 'Personifies the aging machinery straining painfully under fierce pressure',
              keywordGroups: [
                ['pain'],
                ['strain'],
                ['effort'],
                ['aging'],
                ['struggl'],
                ['suffer'],
                ['tension'],
              ],
            },
          ],
          modelAnswer:
            'First, it emphasizes immense mechanical weight and scale; second, "groaned" personifies the aging iron straining painfully under relentless flood pressure.',
          examinerNote: '1 mark for immense weight/scale + 1 mark for painful strain/effort.',
        },
        {
          id: 'm2b-q2d',
          code: '2(d)',
          targetParagraphNumber: 4,
          maxMarks: 2,
          kind: 'given_quote_effect',
          givenQuote: 'rain hammered sideways across the sodium floodlights',
          questionText:
            'Explain two impressions created by "rain hammered sideways" in Paragraph 4.',
          pointAnchors: [
            {
              id: 'm2b-2d-a1',
              label: 'Relentless, forceful pounding impact like heavy blows',
              keywordGroups: [
                ['force'],
                ['pound'],
                ['blow'],
                ['relentless'],
                ['violen'],
                ['beat'],
                ['strike'],
              ],
            },
            {
              id: 'm2b-2d-a2',
              label: 'Fierce gale winds driving rain horizontally, leaving zero shelter',
              keywordGroups: [
                ['gale'],
                ['wind'],
                ['horizontal'],
                ['exposed'],
                ['shelter'],
                ['harsh'],
                ['hostile'],
              ],
            },
          ],
          modelAnswer:
            'First, "hammered" conveys relentless, forceful pounding like heavy tool blows; second, "sideways" shows fierce gale winds driving rain horizontally so nobody on the catwalk has shelter.',
          examinerNote: '1 mark for forceful pounding impact + 1 mark for fierce horizontal exposure.',
        },
        {
          id: 'm2b-q2e',
          code: '2(e)',
          targetParagraphNumber: 4,
          maxMarks: 3,
          kind: 'candidate_raw_phrase_and_effect',
          questionText:
            'Re-read Paragraph 4 ([¶4]). Copy ONE short phrase (2–6 words) of your own choice from Paragraph 4 that creates a strong impression of overwhelming river power or suspense, and explain its literal meaning and effect.',
          pointAnchors: [
            {
              id: 'm2b-2e-lit',
              label: 'Explains literal physical scene beneath or around the opened gate accurately',
              keywordGroups: [
                ['water'],
                ['current'],
                ['spray'],
                ['walkway'],
                ['gate'],
                ['foam'],
                ['rail'],
              ],
            },
            {
              id: 'm2b-2e-eff',
              label: 'Unpacks exact connotation and emotional impact (awe, turbulence, dread)',
              keywordGroups: [
                ['turbulen'],
                ['scald'],
                ['volcan'],
                ['awe'],
                ['dread'],
                ['power'],
                ['violen'],
                ['trembl'],
                ['fear'],
                ['tension'],
              ],
            },
          ],
          acceptedRawPhrases: [
            {
              phrase: 'boiling white curtain',
              connotationKeywords: ['turbulen', 'scald', 'volcan', 'blinding', 'envelop', 'power', 'awe', 'violent'],
            },
            {
              phrase: 'tore loose beneath',
              connotationKeywords: ['violent', 'unleashed', 'beast', 'rip', 'unstoppable', 'power', 'dread'],
            },
            {
              phrase: 'trembling handrailing',
              connotationKeywords: ['fear', 'fragil', 'nervous', 'vulnerab', 'tension', 'shiver', 'dread'],
            },
            {
              phrase: 'shook the masonry walkway',
              connotationKeywords: ['earthquake', 'power', 'immense', 'thunder', 'fragil', 'awe', 'tension'],
            },
          ],
          modelSelectedPhrase: 'boiling white curtain',
          modelAnswer:
            'Literally describing foam-churned floodwater rushing under the lifted gate, "boiling" carries violent, scalding connotations of unstoppable volcanic turbulence while "curtain" suggests blinding spray swallowing sight, leaving the reader in breathless awe.',
          examinerNote:
            '1 mark for valid 2–6 word verbatim phrase from [¶4] + 2 marks for literal meaning, precise connotation, and reader effect.',
        },
      ],
    },
    spokenDefenseQuestion:
      'What predatory connotation makes "hissed" far stronger than "leaked"?',
  },
  paper1SummarySpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Section B · Text B Continuous Summary (Q3a <= 150 Words)',
    examConditionLabel: 'Full-Scale Text B (~590w -> <=150w) · Hard Cutoff',
    passageTitle: 'Text B: Community Rainwater Recharge Wells (Form B)',
    passageIntro:
      'Summarize the benefits AND operational hurdles of urban rainwater recharge wells in <=150 words of continuous prose (~4:1 compression).',
    paragraphs: [
      {
        id: 'm2b-s1',
        number: 1,
        label: '[¶1]',
        text: 'Across rapidly expanding metropolitan suburbs of Lahore, Rawalpindi, and Quetta, decades of unrestricted tube-well pumping and concrete paving have pushed underground aquifers downward by nearly a metre every year, forcing municipal water boards to drill ever deeper boreholes at rising electricity costs. Ironically, the same impermeable concrete roads and tiled driveways that prevent rainfall from soaking naturally into earth also trap sudden July cloudbursts in waist-deep street pools that halt school buses and flood ground-floor shops. To tackle both crises at once, civic engineering groups are installing shallow rainwater recharge wells beneath neighbourhood parks and school courtyards. By channelling rooftop runoff through graded gravel-and-sand filters directly into permeable soil strata, these wells simultaneously clear flooded lanes much faster and replenish depleted groundwater reserves beneath the locality.',
      },
      {
        id: 'm2b-s2',
        number: 2,
        label: '[¶2]',
        text: 'Last August, retired schoolmaster Tariq Mahmood helped residents of Gulberg Block C connect twelve mosque and school downspouts to a twin-chamber pit beside their cricket net; during a single ninety-millimetre night storm, the courtyard emptied in twenty minutes instead of staying submerged until noon. Neighbouring shopkeepers who used to stack sandbags outside shoe cupboards each July reported dry thresholds for the first time in a decade. Beyond relieving storm congestion, local mosques, clinics, and schools that capture and store clean monsoon flow in paired underground sumps cut their expensive summer water-tanker bills significantly during dry May and June months, freeing modest community budgets for classroom fans, water coolers, and library repairs.',
      },
      {
        id: 'm2b-s3',
        number: 3,
        label: '[¶3]',
        text: 'Urban planners also highlight two strong spatial and financial advantages over conventional grey infrastructure when pitching recharge schemes to provincial finance committees. Because recharge shafts and settling chambers sit entirely underground beneath existing grass lawns, children’s swings, and evening walking tracks, they preserve scarce open play spaces that dense suburbs cannot afford to sacrifice. Financially, municipal audits show that installing a network of fifty decentralised neighbourhood wells across residential wards costs a fraction of excavating massive concrete storm-drain tunnels beneath busy arterial avenues where traffic diversions paralyse commerce for years. Equally encouraging, volunteer youth committees and high-school geography clubs can map rooftop gutters, inspect strainers, and monitor water gauges rapidly, fostering genuine neighbourhood ownership of local water conservation.',
      },
      {
        id: 'm2b-s4',
        number: 4,
        label: '[¶4]',
        text: 'Despite impressive pilot charts presented at the 2024 National Water Forum, hydrologists caution that poorly supervised recharge pits can create serious underground hazards if neighbourhoods rush construction without testing local drainage lines. If street-level gutters carrying motor oil, workshop grease, or raw sewage feed directly into a shaft without properly sized first-flush silt traps, untreated oily street runoff can contaminate clean drinking aquifers for decades. Maintenance neglect poses an equally routine threat across busy residential blocks: fine sand and pebble filter beds clog quickly with shredded plastic wrappers, fallen leaves, and silt unless residents open the inspection covers and clear debris before every rainy season arrives.',
      },
      {
        id: 'm2b-s5',
        number: 5,
        label: '[¶5]',
        text: 'Geological variation and historic urban density impose two final practical limits on citywide expansion that optimistic brochures rarely emphasize. Hydrological boring maps reveal that clay-heavy soil pockets across older floodplain districts absorb percolating water sluggishly, causing poorly sited shafts to overflow back onto pavements during prolonged cloudbursts unless deeper bore pipes are funded by municipal water authorities. Meanwhile, inside tightly packed historic walled quarters where narrow brick lanes leave barely two metres between opposite doorways, communities often lack open public courtyard space for digging settling chambers and recharge pits safely away from aging house foundations, utility lines, and buried fibre cables.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 10,
      maxWritingMarks: 10,
      hardWordCeiling: 150,
      recommendedMinWords: 95,
      requiresPrecisTitle: false,
      taskInstruction:
        'Summarize advantages and drawbacks of community rainwater recharge wells in <=150 words of continuous own-words prose. Omit anecdotes and conference details; zero bullets or personal opinions.',
      contentPoints: [
        {
          id: 'b1',
          label: 'Drains flooded monsoon lanes faster',
          paragraphNumber: 1,
          keywordGroups: [['flood'], ['street', 'drain'], ['monsoon', 'runoff'], ['rain-soaked']],
        },
        {
          id: 'b2',
          label: 'Replenishes depleted underground aquifers',
          paragraphNumber: 1,
          keywordGroups: [['aquifer'], ['groundwater'], ['water table']],
        },
        {
          id: 'b3',
          label: 'Cuts summer water-tanker costs for schools/mosques',
          paragraphNumber: 2,
          keywordGroups: [['tanker'], ['water', 'cost'], ['expense']],
        },
        {
          id: 'b4',
          label: 'Sits underground preserving open park space',
          paragraphNumber: 3,
          keywordGroups: [['park'], ['open', 'space'], ['underground'], ['lawn']],
        },
        {
          id: 'b5',
          label: 'Cheaper than concrete storm tunnels',
          paragraphNumber: 3,
          keywordGroups: [['cheaper'], ['cost', 'less'], ['tunnel'], ['fraction']],
        },
        {
          id: 'b6',
          label: 'Builds local youth and community ownership',
          paragraphNumber: 3,
          keywordGroups: [['community'], ['volunteer'], ['ownership'], ['youth']],
        },
        {
          id: 'b7',
          label: 'Unfiltered oily runoff risks polluting aquifers',
          paragraphNumber: 4,
          keywordGroups: [['contaminat'], ['pollut'], ['oily']],
        },
        {
          id: 'b8',
          label: 'Plastic litter clogs gravel filters without pre-rain cleaning',
          paragraphNumber: 4,
          keywordGroups: [['clog'], ['litter'], ['filter'], ['plastic']],
        },
        {
          id: 'b9',
          label: 'Clay-rich soil slows absorption',
          paragraphNumber: 5,
          keywordGroups: [['clay'], ['absorb', 'slow']],
        },
        {
          id: 'b10',
          label: 'Crowded historic quarters lack digging space',
          paragraphNumber: 5,
          keywordGroups: [['lack', 'space'], ['dense', 'quarter'], ['courtyard'], ['historic']],
        },
      ],
      distractorTraps: [
        {
          id: 'bd1',
          label: 'Opinion injection',
          triggerKeywords: ['i think', 'in my opinion'],
          explanation: 'Keep summaries strictly objective.',
        },
        {
          id: 'bd2',
          label: 'Anecdote / forum mention (Gulberg Block C)',
          triggerKeywords: ['tariq mahmood', 'gulberg block c', 'cricket net'],
          explanation: 'Exclude personal anecdotes and focus on general points.',
        },
      ],
      modelSummaryText:
        'Neighbourhood recharge shafts drain rain-soaked lanes swiftly while refilling shrinking underground water tables. Mosques and campuses harvesting storm flow also trim summer tanker expenses markedly. Placed beneath existing parks, these buried pits safeguard public lawns, cost far less than concrete storm tunnels, and inspire local youth involvement in conservation. Still, several hazards exist. Unfiltered oily road runoff can contaminate aquifers without silt traps, and discarded plastic blocks pebble filter layers unless cleared annually before storms. Moreover, dense clay earth absorbs rainfall slowly, while tightly packed historic quarters often lack open courtyard ground for excavation.',
    },
    spokenDefenseQuestion:
      'Which two operational risks would you highlight first to a municipal engineer?',
  },
};

const OB8_M3_FORM_A: OlevelArenaSimulationPack = {
  slotId: 'ob8-m3',
  formId: 'form_a',
  formLabel: 'Form A · May/June Sitting',
  examCodeLabel: 'Cambridge 1123 / 0500 · Paper 2 (50 Marks)',
  paperTitle: 'Paper 2 Directed Writing & Composition — Form A (Phone Lockboxes & Dawn Market)',
  examinerBriefingNote:
    'Spend 60 minutes on Section A Directed Speech (250–350w across ~430w dual stimuli) and 60 minutes on Section B Composition (choose 1 of 4 titles: 2 Descriptive, 2 Narrative; 350–450w).',
  durationMin: 120,
  maxMarks: 50,
  defaultTrack: 'cambridge_1123',
  paper2DirectedSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Section A · Compulsory Directed Speech (25 Marks)',
    examConditionLabel: '250–350 Words · Evaluate Both Stimulus Texts (~430w)',
    directedSpec: {
      genre: 'speech',
      audienceLabel: 'Secondary School Assembly & Parents',
      registerLabel: 'Engaging, Persuasive Spoken Assembly Register',
      maxReadingMarks: 10,
      maxWritingMarks: 15,
      minWords: 250,
      maxWords: 360,
      formatChecklist: [
        'Open by addressing students/teachers/parents directly (zero "Dear Sir")',
        'Weigh and counter claims from BOTH texts decisively',
        'Use modern persuasive register with zero colonial clichés',
      ],
      taskInstruction:
        'Write a speech (250–350 words) to your school assembly arguing whether morning magnetic phone lockboxes should replace informal classroom phone rules. Evaluate both stimulus opinions directly.',
      stimulusTexts: [
        {
          id: 'm3a-t1',
          label: 'Text 1 · Principal’s Pilot Briefing',
          authorVoice: 'School Administration',
          text: 'Across twelve secondary campuses that piloted sealed magnetic phone pouches at morning registration last year, department heads recorded a thirty-five percent drop in classroom interruptions and measurably stronger mock-exam stamina among Year 10 and Year 11 cohorts. Teachers reported recovering almost ten instructional minutes per period that were previously lost to policing glowing screens hidden inside pencil cases or underneath exam desks. Equally striking, dining-hall supervisors observed livelier face-to-face lunchtime conversations and a marked decline in covert playground filming that had fuelled online bullying disputes during the previous winter term. School counsellors added that Year 9 and Year 10 learners slept better on weeknights once daytime notification habits cooled down, while headteachers noted fewer parent complaints about lunchtime cyberbullying incidents. Administrators argue that removing the physical temptation of constant notifications frees adolescents from the silent anxiety of monitoring group chats every five minutes during demanding revision weeks. While critics complain about the initial vendor fee of twenty-two hundred rupees per pouch, pilot schools insist that cleaner behaviour records, calmer corridors, and higher lesson participation easily justify the outlay—and note that magnetic unlocking stations installed beside every exit gate allow pupils to reopen their devices inside thirty seconds once the final afternoon bell rings, keeping dismissal queues swift and orderly across busy campuses.',
          hiddenFlawHint:
            'Overlooks lost/damaged pouch replacement costs, exit-gate bottlenecks at dismissal, and genuine mid-day commute emergencies.',
        },
        {
          id: 'm3a-t2',
          label: 'Text 2 · Student Council Op-Ed',
          authorVoice: 'Year 11 Representative',
          text: 'Sealing sixteen-year-olds’ smartphones inside rigid fabric pouches at the front gate treats responsible examination candidates like untrustworthy toddlers rather than young adults preparing for university independence. Over sixty percent of our senior cohort commute across congested city roads by shared van or public coach; when sudden afternoon rainstorms, roadblocks, or family emergencies shift pickup schedules, parents depend on direct messages rather than a perpetually engaged school switchboard. Furthermore, charging families over two thousand rupees for branded pouches—and imposing hefty fines if a clasp breaks—places an unfair hidden tax on households already stretched by textbooks and board registration fees. Several teachers also rely on personal devices for quick bilingual dictionary checks, QR worksheet scans, and recorded oral homework when campus computer labs are fully booked. Parent surveys circulated last spring confirmed that most families favour transparent rules over blanket confiscation, noting that students still need guided practice managing devices responsibly before entering college lecture halls. Rather than funding an expensive corporate lock-and-key system that merely teaches students to hide spare handsets in their lockers, the school should focus on clear classroom etiquette, honest digital self-control workshops, and firm consequences only for individuals who repeatedly misuse screens during teaching time.',
          hiddenFlawHint:
            'Underestimates how engineered notification algorithms defeat individual willpower alone and ignores how quiet peer pressure undermines voluntary rules.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'a1',
          label: 'Fewer classroom interruptions & recovered teaching time',
          sourceTextId: 'm3a-t1',
          keywordGroups: [
            ['interrupt'],
            ['distract'],
            ['teaching', 'time'],
            ['instructional'],
          ],
        },
        {
          id: 'a2',
          label: 'Healthier face-to-face lunchtime social connection & reduced filming/bullying',
          sourceTextId: 'm3a-t1',
          keywordGroups: [
            ['lunch'],
            ['conversation'],
            ['face-to-face'],
            ['bullying'],
            ['filming'],
          ],
        },
        {
          id: 'a3',
          label: 'Commuter parent emergency contact & pouch cost burden on families',
          sourceTextId: 'm3a-t2',
          keywordGroups: [
            ['commut'],
            ['emergency'],
            ['pickup'],
            ['parent'],
            ['cost'],
            ['fee'],
          ],
        },
        {
          id: 'a4',
          label: 'Critique of willpower-only self-control vs. practical classroom lockbox safeguard',
          sourceTextId: 'm3a-t2',
          keywordGroups: [
            ['self-control'],
            ['willpower'],
            ['pouch'],
            ['lockbox'],
            ['algorithm'],
          ],
        },
      ],
      modelBand5Script:
        'Good morning fellow students, teachers, and parents. Every week, we lose precious revision minutes to vibrating screens tucked inside pencil cases—yet fixing classroom distraction requires neither costly distrust nor naive wishful thinking.\n\nSupporters of sealed morning pouches make an undeniable point: pilot campuses saw sharply fewer lesson disruptions, recovered wasted teaching minutes, and revived genuine lunchtime conversation while curbing covert playground filming. Anyone who has watched a lively science discussion stall while a teacher confiscates a phone knows voluntary honour codes have struggled.\n\nHowever, our Student Council raises practical flaws that administrators gloss over. Requiring parents to purchase pricey magnetic sleeves—plus hefty replacement penalties—adds an unnecessary financial burden when textbooks already stretch household budgets. More urgently, most senior pupils commute across unpredictable city traffic; locking devices away from 7:45 a.m. leaves families anxious whenever sudden rainstorms alter afternoon pickup plans and jams the school switchboard. Nor do rigid gate bans help classes that genuinely need quick audio tools when computer labs are full.\n\nStill, claiming that pure willpower alone can outsmart apps engineered to hijack teenage attention ignores daily experience. Instead of purchasing pricey individual pouches or relying on unenforceable pledges, let us adopt simple wooden classroom lockboxes beside each teacher’s desk: students place muted phones inside at the start of every period, reclaim them during supervised transitions or approved lab tasks, and rely on a dedicated office SMS desk for urgent transport changes. This balanced approach safeguards deep exam focus without treating seniors like toddlers or stranding commuters at the gate. Thank you for listening.',
    },
    redlineChallenge: {
      id: 'm3a-rl',
      title: 'Directed Speech Register Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 60,
      maxWords: 200,
      stimulusContext: 'Assembly speech on phone lockboxes.',
      flawedBand3Script:
        'Respected Sir, I beg to state my speech. Text 1 says pouches stop interruptions, Text 2 says commuters need phones, both sides have good points.',
      defects: [
        {
          id: 'd1',
          genomeId: 'EG-OB-08',
          label: 'Colonial petition opener',
          flawedSnippetPattern: 'respected\\s+sir|beg\\s+to\\s+state',
          fixHint: 'Address the assembly naturally.',
        },
        {
          id: 'd2',
          genomeId: 'EG-OB-05',
          label: 'Fence-sitting neutral wrap',
          flawedSnippetPattern: 'both\\s+sides\\s+have\\s+good\\s+points',
          fixHint: 'Commit to a balanced recommendation.',
        },
        {
          id: 'd3',
          genomeId: 'EG-OB-07',
          label: 'Comma splice',
          flawedSnippetPattern: 'interruptions,\\s+text\\s+2',
          fixHint: 'Use semicolon or subordinate clause.',
        },
      ],
      upgradedBand5Reference:
        'Good morning everyone. While magnetic pouches clearly curb lesson interruptions, commuters genuinely require reliable family pickup updates; however, classroom lockboxes paired with an active office helpline deliver calm focus without stranding anyone at the gate.',
    },
    recommendedCalibrationIds: ['cal-dir-1'],
    spokenPitchQuestion: 'Defend your lockbox compromise in 20 seconds.',
  },
  paper2CompositionSpec: {
    mode: 'composition_and_essay',
    defaultTab: 'timed_studio',
    paperLabel: 'Section B · Composition (25 Marks · 2 Descriptive + 2 Narrative Choices)',
    examConditionLabel: '350–450 Words · Authentic 4-Title Cambridge 1123 Section B',
    compositionSpec: {
      primaryGenre: 'descriptive',
      maxContentMarks: 10,
      maxStyleMarks: 15,
      minWords: 170,
      maxWords: 480,
      taskInstruction:
        'Choose ONE of the 4 Cambridge 1123 titles below (2 Descriptive, 2 Narrative) and compose a disciplined Band 5 piece (target 350–450 words) with zero melodramatic clichés or comma splices.',
      titleOptions: [
        {
          id: 'm3a-c1',
          genre: 'descriptive',
          label: 'Descriptive (Option 1)',
          titleText: 'Describe a wholesale flower market an hour before sunrise.',
        },
        {
          id: 'm3a-c2',
          genre: 'descriptive',
          label: 'Descriptive (Option 2)',
          titleText: 'Describe an iron river bridge as evening mist settles over commuters below.',
        },
        {
          id: 'm3a-c3',
          genre: 'narrative',
          label: 'Narrative (Option 3)',
          titleText: 'Write a story centred on a misaddressed parcel left at your doorstep.',
        },
        {
          id: 'm3a-c4',
          genre: 'narrative',
          label: 'Narrative (Option 4)',
          titleText: 'Write a story about a moment when a quiet promise between two siblings was finally tested.',
        },
      ],
      plannerBoxes: [
        {
          id: 'z1',
          zoneLabel: 'Zone 1 · Establishing Frame / Opening Beat',
          guidance: 'Wide lighting & temperature (or in medias res tension)',
          placeholder: 'Cool pre-dawn blue light above tarpaulin stalls...',
        },
        {
          id: 'z2',
          zoneLabel: 'Zone 2 · Sound & Motion Layer / Complication',
          guidance: 'Background drone + close sensory or character cue',
          placeholder: 'Clatter of crates, damp marigold stems...',
        },
        {
          id: 'z3',
          zoneLabel: 'Zone 3 · Tactile Close-Up / Turning Point',
          guidance: 'Hands, tools, textures, or pivotal decision',
          placeholder: 'Cold dew on twine, braided jasmine garlands...',
        },
        {
          id: 'z4',
          zoneLabel: 'Zone 4 · Shifting Light / Quiet Earned Resolution',
          guidance: 'Calm atmospheric shift or restrained closing gesture',
          placeholder: 'Pale gold touching damp cobblestones...',
        },
      ],
      formatChecklist: [
        'Hold spatial sensory control (if Descriptive) or single-scene stakes (if Narrative)',
        'Include deliberate semicolon, colon, or em-dash syntax (W5)',
        'Lock tense consistently with zero banned clichés',
      ],
      modelBand5Title: 'A Wholesale Flower Market Before Sunrise',
      modelBand5Script:
        'An hour before sunrise, pale sodium lamps hung above the narrow lane, turning damp cobbles into blurred gold ribbons. Along both kerbs, wicker baskets overflowed with damp marigolds and tightly knotted jasmine buds; cool mist clung to every canvas awning. Beneath the distant rumble of unloaded pickup vans, sharp scissors snipped twine in crisp metallic bursts while buckets of chill water splashed steadily across worn flagstones. Closer to the corner stall, a veteran florist braided garlands with swift, weathered fingers — never glancing down as orange petals brushed his woollen cuff. Wet earth, crushed stems, and sweet rosewater mingled in the crisp air, cutting cleanly through exhaust fumes drifting from the main boulevard. Gradually, pale apricot light edged past the upper balconies: shadows retreated beneath wooden benches, hanging bulbs dimmed into faint amber beads, and the restless lane settled into its brisk morning rhythm.',
    },
    redlineChallenge: {
      id: 'm3a-crl',
      title: 'Composition Cliché & Splice Repair',
      category: 'composition',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 60,
      maxWords: 200,
      stimulusContext: 'Pre-dawn market description.',
      flawedBand3Script:
        'First I woke up and went to the market, it was very noisy everywhere. The sun was a golden ball of fire, my heart skipped a beat.',
      defects: [
        {
          id: 'cd1',
          genomeId: 'EG-OB-04',
          label: 'Plot drift',
          flawedSnippetPattern: 'first\\s+i\\s+woke\\s+up',
          fixHint: 'Begin inside the sensory scene.',
        },
        {
          id: 'cd2',
          genomeId: 'EG-OB-06',
          label: 'Clichés',
          flawedSnippetPattern: 'ball\\s+of\\s+fire|heart\\s+skipped',
          fixHint: 'Replace with observed surface detail.',
        },
        {
          id: 'cd3',
          genomeId: 'EG-OB-07',
          label: 'Comma splice',
          flawedSnippetPattern: 'market,\\s+it\\s+was',
          fixHint: 'Use semicolon or subordinator.',
        },
      ],
      upgradedBand5Reference:
        'Sodium bulbs lit damp cobblestones beside wicker baskets of jasmine; beneath distant van engines, steel shears clipped wet twine cleanly while pale dawn crept across the balconies.',
    },
    recommendedCalibrationIds: ['cal-comp-1'],
    spokenPitchQuestion: 'Which sensory detail anchors your composition best?',
  },
};

const OB8_M3_FORM_B: OlevelArenaSimulationPack = {
  slotId: 'ob8-m3',
  formId: 'form_b',
  formLabel: 'Form B · Oct/Nov Sitting',
  examCodeLabel: 'Cambridge 1123 / 0500 · Paper 2 (50 Marks)',
  paperTitle: 'Paper 2 Directed Writing & Composition — Form B (Shuttle Lanes & Storm Harbour)',
  examinerBriefingNote:
    'Zero-overlap full-scale Form B Paper 2 sitting: Formal Letter (Section A, ~430w dual stimuli, 250–350w) and 4-Title Composition (2 Descriptive + 2 Narrative, 350–450w).',
  durationMin: 120,
  maxMarks: 50,
  defaultTrack: 'cambridge_1123',
  paper2DirectedSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Section A · Compulsory Formal Letter (25 Marks)',
    examConditionLabel: '250–350 Words · Modern Formal Register (~430w Stimuli)',
    directedSpec: {
      genre: 'formal_letter',
      audienceLabel: 'District Transport Director',
      registerLabel: 'Measured Modern Formal Letter',
      maxReadingMarks: 10,
      maxWritingMarks: 15,
      minWords: 250,
      maxWords: 360,
      formatChecklist: [
        'Modern salutation ("Dear Director") & sign-off ("Yours sincerely / Yours faithfully")',
        'Weigh both texts critically and propose a realistic phased shuttle plan',
        'Zero "Respected Sir", "I beg to state", or "cope up with"',
      ],
      taskInstruction:
        'Write a formal letter (250–350 words) to the District Transport Director evaluating whether car-free school drop-off zones and shared electric shuttles should be mandated along College Road.',
      stimulusTexts: [
        {
          id: 'm3b-t1',
          label: 'Text 1 · Civic Health Coalition Note',
          authorVoice: 'Public Health Group',
          text: 'Air-quality monitors installed along College Road throughout the winter term confirm that idling private SUV queues triple roadside nitrogen-dioxide concentrations between 7:30 and 8:10 a.m., precisely when primary and secondary pupils enter school gates. Paediatric respiratory clinics in the adjoining ward have logged a twenty-eight percent surge in seasonal inhaler prescriptions among students attending street-facing classrooms. Alongside toxic fumes, chaotic double-parking blocks emergency ambulance access and forces twelve-year-olds carrying heavy backpacks to weave blindly between reversing bumpers. School principals further note that morning horns outside boundary walls disrupt first-period assemblies, rattle open laboratory windows, and delay late-arriving science teachers trapped in kerbside bottlenecks. Our coalition therefore urges the District Transport Authority to enforce an immediate 300-metre car-free exclusion perimeter outside all four College Road campuses and replace individual drop-offs with shared electric neighbourhood shuttles staffed by trained drivers. Similar clean-air school zones in two pilot districts eliminated gate gridlock inside three weeks, encouraged brisk ten-minute morning walks that improved first-period alertness, and saved commuters an average of eighteen litres of fuel per household every month. Protecting children’s developing lungs cannot wait indefinitely for universal motorist convenience; bold regulation is the only language congested city arteries respond to when voluntary appeals fail.',
          hiddenFlawHint:
            'Assumes footpaths are intact, shaded, and safe in forty-degree heat and ignores how an immediate ban hits lower-income multi-stop families.',
        },
        {
          id: 'm3b-t2',
          label: 'Text 2 · Commuter Parents Petition',
          authorVoice: 'Working Parents Association',
          text: 'While every parent along College Road wants cleaner air and calmer mornings, imposing a sudden car-free perimeter next month ignores the daily reality of working households. Thousands of dual-earner families juggle two separate school drop-offs before racing to hospital shifts, banks, or factories across town; forcing parents to park three hundred metres away and escort seven-year-olds on foot adds twenty-five unpredictable minutes to an already strained timetable. Even more troubling is the physical state of College Road’s sidewalks: broken paving slabs, open drainage grates, unshaded stretches under forty-degree June glare, and speeding delivery motorbikes cutting across kerbs make pedestrian approaches genuinely hazardous for younger children. Elderly grandparents who handle afternoon pickups similarly worry that standing outdoors without shaded benches, police crossings, or drinking fountains during humid monsoon months poses genuine health hazards for families travelling from outer suburbs. Meanwhile, private electric-shuttle operators quoted fees exceeding nine thousand rupees per child each month—an impossible expense for families with two or three school-going children—and offered no guaranteed female attendants or GPS arrival alerts. Until the municipality repairs walkways, plants proper shade canopies, and funds affordable, audited public shuttles, punishing private drivers with immediate gate fines will merely push traffic jams into cramped residential side streets.',
          hiddenFlawHint:
            'Overlooks phased municipal shuttle subsidies, staggered 20-minute gate windows, and how continuing unchecked SUV idling harms their own children’s health.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'b1',
          label: 'Roadside air pollution, asthma inhalers & double-parking hazard',
          sourceTextId: 'm3b-t1',
          keywordGroups: [['emission'], ['pollution'], ['double-parking'], ['lungs'], ['inhaler'], ['asthma']],
        },
        {
          id: 'b2',
          label: 'Working parents’ multi-stop schedule & steep shuttle fee burden',
          sourceTextId: 'm3b-t2',
          keywordGroups: [['parent'], ['fee'], ['afford'], ['schedule'], ['nine thousand']],
        },
        {
          id: 'b3',
          label: 'Broken/unshaded footpaths & speeding motorbikes in heatwaves',
          sourceTextId: 'm3b-t2',
          keywordGroups: [['footpath'], ['sidewalk'], ['heat'], ['shade'], ['drainage']],
        },
        {
          id: 'b4',
          label: 'Phased subsidized shuttle pilot + footpath upgrade before gate ban',
          sourceTextId: 'm3b-t1',
          keywordGroups: [['shuttle'], ['subsid'], ['phased'], ['pilot'], ['repair']],
        },
      ],
      modelBand5Script:
        'Dear Director,\n\nI am writing on behalf of College Road residents and senior students to recommend a phased clean-air corridor rather than an abrupt overnight car ban outside our four school gates.\n\nPublic health advocates present sobering evidence that cannot be dismissed lightly: idling private sedans spike morning nitrogen pollution beside classroom windows, push up respiratory inhaler use, and trap young pedestrians between reversing bumpers during chaotic double-parking. Leaving current congestion untouched clearly endangers the very children parents strive to protect.\n\nNevertheless, enforcing a 300-metre exclusion perimeter before preparing safe alternatives would backfire severely. Working families juggling multiple morning stops already face tight schedules, and steep commercial shuttle subscriptions remain far out of reach for multi-child households already paying heavy school fees. Equally pressing, College Road’s fractured sidewalks—scarred by open drainage grates, zero summer shade, and motorbikes mounting the kerb—cannot safely absorb hundreds of seven-year-olds walking in forty-degree heat. Issuing immediate fines today would merely divert gridlock into narrow neighbourhood alleys without delivering safer crossings.\n\nI therefore urge your department to sequence reforms logically over two terms. During Term 1, prioritize repairing pedestrian flagstones, installing overhead shade canopies and bollards against kerb-riding motorbikes, and launching subsidized municipal shuttles staffed with vetted attendants and live tracking. Once dependable, affordable transport earns family trust, restricting private kerb access during peak twenty-minute arrival windows in Term 2 will become both humane and readily enforceable. I would welcome the chance to share our student commuter audit with your engineering team.\n\nYours faithfully,\nZainab Malik',
    },
    redlineChallenge: {
      id: 'm3b-rl',
      title: 'Formal Letter Calque Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 55,
      maxWords: 200,
      stimulusContext: 'Letter to Transport Director.',
      flawedBand3Script:
        'Respected Sir, I beg to state we cannot cope up with double parking, both sides have good points, kindly do the needful.',
      defects: [
        {
          id: 'l1',
          genomeId: 'EG-OB-08',
          label: 'Colonial calques',
          flawedSnippetPattern: 'respected\\s+sir|beg\\s+to\\s+state|cope\\s+up|do\\s+the\\s+needful',
          fixHint: 'Use modern formal register.',
        },
        {
          id: 'l2',
          genomeId: 'EG-OB-05',
          label: 'Fence-sitting',
          flawedSnippetPattern: 'both\\s+sides\\s+have\\s+good\\s+points',
          fixHint: 'Take a balanced stance.',
        },
        {
          id: 'l3',
          genomeId: 'EG-OB-07',
          label: 'Comma splice',
          flawedSnippetPattern: 'parking,\\s+both',
          fixHint: 'Use semicolon or full stop.',
        },
      ],
      upgradedBand5Reference:
        'Dear Director, although idling queues worsen roadside emissions, families need shaded footpaths and subsidized shuttles before peak gate restrictions begin. Yours faithfully, Zainab Malik.',
    },
    recommendedCalibrationIds: ['cal-dir-2'],
    spokenPitchQuestion: 'Why must footpaths be repaired before enforcing car-free gates?',
  },
  paper2CompositionSpec: {
    mode: 'composition_and_essay',
    defaultTab: 'timed_studio',
    paperLabel: 'Section B · Composition (25 Marks · 2 Narrative + 2 Descriptive Choices)',
    examConditionLabel: '350–450 Words · Authentic 4-Title Cambridge 1123 Section B',
    compositionSpec: {
      primaryGenre: 'narrative',
      maxContentMarks: 10,
      maxStyleMarks: 15,
      minWords: 170,
      maxWords: 480,
      taskInstruction:
        'Choose ONE of the 4 Form B titles below (2 Narrative, 2 Descriptive) and craft a tight Band 5 piece (target 350–450 words) with consistent tense, sensory specificity, and zero melodrama.',
      titleOptions: [
        {
          id: 'm3b-c1',
          genre: 'narrative',
          label: 'Narrative (Option 1)',
          titleText: 'Write a story in which returning a borrowed key changes an old misunderstanding.',
        },
        {
          id: 'm3b-c2',
          genre: 'narrative',
          label: 'Narrative (Option 2)',
          titleText: 'Write a story about an unexpected gesture of kindness from a stranger during a delayed night journey.',
        },
        {
          id: 'm3b-c3',
          genre: 'descriptive',
          label: 'Descriptive (Option 3)',
          titleText: 'Describe a quiet harbour pier just after fishing boats unload at dusk.',
        },
        {
          id: 'm3b-c4',
          genre: 'descriptive',
          label: 'Descriptive (Option 4)',
          titleText: 'Describe a family courtyard during the first twenty minutes of a monsoon power cut.',
        },
      ],
      plannerBoxes: [
        {
          id: 'nz1',
          zoneLabel: 'Beat 1 · In Medias Res Opening / Wide Frame',
          guidance: 'Immediate tension or wide atmospheric setting',
          placeholder: 'Standing outside the shuttered carpentry room holding the brass key...',
        },
        {
          id: 'nz2',
          zoneLabel: 'Beat 2 · Complication / Mid-Ground Layer',
          guidance: 'Unspoken tension & physical or auditory cue',
          placeholder: 'Uncle notices the repaired hinge before speaking...',
        },
        {
          id: 'nz3',
          zoneLabel: 'Beat 3 · Turning Point / Tactile Close-Up',
          guidance: 'Calm dialogue beat or detailed close-up texture',
          placeholder: 'Brief honest admission without melodrama...',
        },
        {
          id: 'nz4',
          zoneLabel: 'Beat 4 · Restrained Resolution / Shifting Light',
          guidance: 'Small physical gesture sealing trust or dusk shift',
          placeholder: 'Sets key back beside tea glass...',
        },
      ],
      formatChecklist: [
        'Anchor every finite narrative verb in consistent past tense (EG-OB-10)',
        'Show emotional change through subtle physical cues rather than clichés',
        'Include purposeful semicolon/colon/em-dash variety',
      ],
      modelBand5Title: 'The Borrowed Brass Key',
      modelBand5Script:
        'The brass key felt heavier in my coat pocket than any iron padlock as I climbed the narrow timber staircase to Uncle Saleem’s bookbindery. For three weeks since the spilled ink incident, neither of us had spoken beyond stiff greetings across the courtyard; every creaking step seemed to echo my stubborn silence. Inside the quiet loft, warm glue scented the air while strips of linen dried beside stacked cardboard covers. Saleem glanced up from his trimming blade, wiped his spectacles slowly on his sleeve, and waited. "I stayed after school to clean the stained folio and replaced the torn spine," I said, laying both the neat blue volume and the borrowed key on his bench. He turned the repaired cover gently toward the window light: his thumb traced the straight stitching twice before his tense shoulders finally dropped. Saying nothing about past blame, he poured two small cups of cardamom tea — and slid the brass key quietly back toward my side of the table.',
    },
    redlineChallenge: {
      id: 'm3b-crl',
      title: 'Narrative Tense & Cliché Repair',
      category: 'composition',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 55,
      maxWords: 200,
      stimulusContext: 'Returning a borrowed key.',
      flawedBand3Script:
        'I walked up the stairs and suddenly see my uncle. My blood froze in my veins, then I woke up realizing it was all a dream.',
      defects: [
        {
          id: 'nd1',
          genomeId: 'EG-OB-10',
          label: 'Tense slide',
          flawedSnippetPattern: 'suddenly\\s+see',
          fixHint: 'Lock past tense ("saw").',
        },
        {
          id: 'nd2',
          genomeId: 'EG-OB-06',
          label: 'Clichés',
          flawedSnippetPattern: 'blood\\s+froze|all\\s+a\\s+dream',
          fixHint: 'Use restrained physical gesture.',
        },
        {
          id: 'nd3',
          genomeId: 'EG-OB-07',
          label: 'Comma splice',
          flawedSnippetPattern: 'veins,\\s+then',
          fixHint: 'Use crisp sentence boundary.',
        },
      ],
      upgradedBand5Reference:
        'I climbed the narrow stairs and stopped when I saw my uncle waiting beside the workbench; quietly, I laid the repaired book and brass key between us.',
    },
    recommendedCalibrationIds: ['cal-comp-2'],
    spokenPitchQuestion: 'How does the final tea gesture replace a "moral of the story" line?',
  },
};

const OB8_M4_FORM_A: OlevelArenaSimulationPack = {
  slotId: 'ob8-m4',
  formId: 'form_a',
  formLabel: 'Form A · 0510 Weighted Blitz',
  examCodeLabel: 'IGCSE ESL 0510 · 150 Weighted Marks (1.75x P1 + 1.125x P2)',
  paperTitle: 'IGCSE 0510 Weighted Blitz — Form A (Seed Bank Summary, Email & Listening)',
  examinerBriefingNote:
    'Paper 1 Reading/Writing scales 1.75x (/105) and Paper 2 Listening scales 1.125x (/45) for 150 weighted marks. Enforce <=120w summary and strict <=3-word listening caps.',
  durationMin: 110,
  maxMarks: 150,
  defaultTrack: 'igcse_0510',
  eslSummarySpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Part 1A · IGCSE 0510 Focused Summary (<= 120 Words)',
    examConditionLabel: 'Hard 120-Word Cutoff · Continuous Prose',
    passageTitle: 'School Native Seed Bank Initiative (0510 Form A)',
    passageIntro:
      'Summarize how school native seed banks help biodiversity and students in no more than 120 words.',
    paragraphs: [
      {
        id: 'm4a-s1',
        number: 1,
        label: '[¶1]',
        text: 'Botany clubs across twelve campuses have started dry glass-jar seed banks storing drought-hardy local wildflower and vegetable seeds. Storing native varieties safeguards rare regional crops against erratic droughts while reducing school garden spending on imported commercial packets. Students also gain hands-on biology practice testing germination rates each spring and share surplus packets with neighbouring community allotments.',
      },
      {
        id: 'm4a-s2',
        number: 2,
        label: '[¶2]',
        text: 'Careful labelling and dry silica storage keep viable seeds healthy for years, teaching teenagers disciplined record-keeping alongside environmental stewardship.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 5,
      maxWritingMarks: 5,
      hardWordCeiling: 120,
      recommendedMinWords: 50,
      requiresPrecisTitle: false,
      taskInstruction:
        'Write <=120 words of continuous prose summarizing the benefits of school native seed banks.',
      contentPoints: [
        {
          id: 's1',
          label: 'Protects drought-hardy local plant varieties',
          paragraphNumber: 1,
          keywordGroups: [['drought'], ['native', 'crop'], ['rare', 'plant']],
        },
        {
          id: 's2',
          label: 'Cuts garden costs on imported seed packets',
          paragraphNumber: 1,
          keywordGroups: [['cost'], ['spending'], ['imported']],
        },
        {
          id: 's3',
          label: 'Provides practical biology germination testing',
          paragraphNumber: 1,
          keywordGroups: [['germinat'], ['biology'], ['hands-on']],
        },
        {
          id: 's4',
          label: 'Supplies extra seeds to local community gardens',
          paragraphNumber: 1,
          keywordGroups: [['communit'], ['neighbour'], ['share']],
        },
        {
          id: 's5',
          label: 'Builds careful record-keeping and eco-stewardship',
          paragraphNumber: 2,
          keywordGroups: [['record'], ['stewardship'], ['labell']],
        },
      ],
      distractorTraps: [],
      modelSummaryText:
        'School native seed banks safeguard drought-hardy regional plants against unpredictable weather while lowering campus spending on imported seed packets. In addition, pupils gain practical biology experience measuring spring germination rates and share surplus seeds with nearby community gardens. Maintaining cool, carefully labelled storage jars also trains teenagers in disciplined record-keeping and practical environmental stewardship.',
    },
    spokenDefenseQuestion: 'How did you keep all 5 points crisp within 120 words?',
  },
  eslEmailSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Part 1B · IGCSE 0510 Semi-Formal Email (120–160 Words)',
    examConditionLabel: '120–160 Words · Clear Subject + Bullet Coverage',
    directedSpec: {
      genre: 'igcse_0510_email',
      audienceLabel: 'Visiting Eco-Club Coordinator',
      registerLabel: 'Warm Semi-Formal 0510 Email',
      maxReadingMarks: 6,
      maxWritingMarks: 9,
      minWords: 95,
      maxWords: 195,
      formatChecklist: [
        'Include Subject line + friendly semi-formal greeting ("Dear Ms. Farah")',
        'Cover seed-sorting logistics, student volunteer roles, and realistic rain backup',
        'Zero colonial calques ("Respected Madam", "kindly do the needful")',
      ],
      taskInstruction:
        'Write a 120–160 word email to your visiting Eco-Club Coordinator confirming next Saturday’s Seed Bank Workshop, volunteer roles, and indoor wet-weather backup.',
      stimulusTexts: [
        {
          id: 'm4a-e1',
          label: 'Workshop Note 1',
          authorVoice: 'Lab Teacher',
          text: 'Twenty Year 10 volunteers have signed up to label glass jars and log germination dates on Saturday morning.',
          hiddenFlawHint: 'Outdoor tables need an indoor backup if rain arrives.',
        },
        {
          id: 'm4a-e2',
          label: 'Workshop Note 2',
          authorVoice: 'Weather Forecast',
          text: 'Light rain may reach the courtyard at 11 a.m., so Room 6 biology benches are reserved as a dry alternative.',
          hiddenFlawHint: 'Remind guests about bringing dry containers.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'ea1',
          label: 'Confirms Saturday timing & Year 10 volunteer jar-labelling team',
          sourceTextId: 'm4a-e1',
          keywordGroups: [['saturday'], ['volunteer'], ['label']],
        },
        {
          id: 'ea2',
          label: 'Explains wet-weather backup in Biology Room 6',
          sourceTextId: 'm4a-e2',
          keywordGroups: [['room 6'], ['rain'], ['indoor'], ['backup']],
        },
      ],
      modelBand5Script:
        'Subject: Confirmation for Saturday’s Native Seed Bank Workshop\n\nDear Ms. Farah,\n\nWe are looking forward to welcoming you this Saturday morning at 9:30 a.m. for our campus seed-bank workshop. Twenty Year 10 volunteers have already organized dry glass jars and printed germination labels so your demonstration can begin promptly without setup delays. While we hope to display the native seed trays beneath the courtyard shade, forecasts suggest light showers around 11 a.m.; however, we have already reserved Biology Room 6 as a dry indoor backup with plenty of bench space. Could you please let us know if you need a projector for your drought-crop slides? Thank you again for sharing your expertise with our club.\n\nWarm regards,\nHina Siddiqui',
    },
    redlineChallenge: {
      id: 'm4a-rl',
      title: '0510 Email Register Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 45,
      maxWords: 170,
      stimulusContext: '0510 workshop email.',
      flawedBand3Script:
        'Respected Madam, I beg to state we discussed about Saturday workshop, kindly do the needful.',
      defects: [
        {
          id: 'e1',
          genomeId: 'EG-OB-08',
          label: 'Colonial formula',
          flawedSnippetPattern: 'respected\\s+madam|beg\\s+to\\s+state|discuss\\s+about|do\\s+the\\s+needful',
          fixHint: 'Use warm modern semi-formal register.',
        },
      ],
      upgradedBand5Reference:
        'Subject: Saturday Workshop Plan. Dear Ms. Farah, our twenty student volunteers are ready for Saturday’s seed workshop, with Room 6 reserved if rain arrives. Warm regards, Hina.',
    },
    recommendedCalibrationIds: ['cal-dir-1'],
    spokenPitchQuestion: 'Why does a 0510 email avoid both slang and "Respected Madam"?',
  },
  eslListeningSpec: {
    mode: 'igcse_0510_listening',
    studioLabel: 'Part 2 · IGCSE 0510 Paper 2 Multi-Voice Listening (1.125x Weight)',
    examConditionLabel: 'Strict <=3-Word Gap-Fills · U-Turn Self-Correction Audio',
    listeningSpec: {
      trackTitle: 'Form A Listening: Campus Seed Bank Open Day',
      scenarioIntro:
        'Listen to Bilal (Botany Lead) and Ayesha (Lab Prefect) finalizing the Campus Seed Bank Open Day. Watch for self-corrections and speaker attitude.',
      turns: [
        {
          id: 'm4a-l1',
          speaker: 'Bilal',
          roleLabel: 'Botany Lead',
          text: 'Hi Ayesha, we booked the sports hall for Saturday’s seed display — oh wait, basketball trials took over the hall, so we moved everything to the greenhouse terrace instead.',
        },
        {
          id: 'm4a-l2',
          speaker: 'Ayesha',
          roleLabel: 'Lab Prefect',
          text: 'Good thing we checked! Are we still handing out thirty sample packets, or did the local nursery donate extra?',
        },
        {
          id: 'm4a-l3',
          speaker: 'Bilal',
          roleLabel: 'Botany Lead',
          text: 'They were super generous — rather than thirty, we now have fifty packets packed in recycled paper envelopes.',
        },
        {
          id: 'm4a-l4',
          speaker: 'Ayesha',
          roleLabel: 'Lab Prefect',
          text: 'Brilliant. Honestly, I worried younger pupils would find seed labelling boring, yet seeing how fast sunflowers sprout completely won them over.',
        },
      ],
      questions: [
        {
          id: 'm4a-q1',
          orderIndex: 1,
          questionType: 'gap_fill',
          trapBadge: 'U-Turn Venue · Max 3 Words',
          questionText:
            'Where will the seed display FINALLY take place? (NO MORE THAN THREE WORDS)',
          correctAnswer: 'greenhouse terrace',
          acceptedGapPatterns: ['greenhouse terrace', 'the greenhouse terrace'],
          maxWords: 3,
          distractorTrapWords: ['sports hall', 'hall'],
          explanation:
            'Basketball trials displaced the sports hall; Bilal confirms the "greenhouse terrace".',
        },
        {
          id: 'm4a-q2',
          orderIndex: 2,
          questionType: 'gap_fill',
          trapBadge: 'Number Revision · Max 3 Words',
          questionText:
            'How many sample seed packets are now ready? (NO MORE THAN THREE WORDS)',
          correctAnswer: '50 packets',
          acceptedGapPatterns: ['50 packets', 'fifty packets', '50', 'fifty'],
          maxWords: 3,
          distractorTrapWords: ['30', 'thirty'],
          explanation:
            '30 was the earlier plan; the nursery donation increased it to 50 packets.',
        },
        {
          id: 'm4a-q3',
          orderIndex: 3,
          questionType: 'mcq',
          trapBadge: 'Attitude Shift',
          questionText:
            'How did Ayesha’s view of younger pupils’ interest change?',
          options: [
            'She moved from expecting boredom to seeing genuine enthusiasm once sprouting began.',
            'She decided that younger Grade 6 pupils should skip the Saturday seed workshop altogether.',
            'She complained to the coordinator that recycled paper envelopes tore easily during damp weather.',
            'She asked the coach to move inter-house basketball trials onto the shaded outdoor court.',
          ],
          correctAnswer:
            'She moved from expecting boredom to seeing genuine enthusiasm once sprouting began.',
          explanation:
            'Ayesha explains she worried they would find it boring, "yet ... completely won them over".',
        },
      ],
    },
  },
};

const OB8_M4_FORM_B: OlevelArenaSimulationPack = {
  slotId: 'ob8-m4',
  formId: 'form_b',
  formLabel: 'Form B · 0510 Weighted Blitz',
  examCodeLabel: 'IGCSE ESL 0510 · 150 Weighted Marks (1.75x P1 + 1.125x P2)',
  paperTitle: 'IGCSE 0510 Weighted Blitz — Form B (Mangrove Survey Summary, Email & Listening)',
  examinerBriefingNote:
    'Zero-overlap Form B IGCSE 0510 sitting testing coastal mangrove ecology summary (<=120w), expedition email, and multi-voice audio U-turn tracking.',
  durationMin: 110,
  maxMarks: 150,
  defaultTrack: 'igcse_0510',
  eslSummarySpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Part 1A · IGCSE 0510 Focused Summary (<= 120 Words)',
    examConditionLabel: 'Hard 120-Word Cutoff · Continuous Prose',
    passageTitle: 'Coastal Mangrove Restoration Along Indus Creeks (0510 Form B)',
    passageIntro:
      'Summarize the ecological and community benefits of planting coastal mangroves in <=120 words.',
    paragraphs: [
      {
        id: 'm4b-s1',
        number: 1,
        label: '[¶1]',
        text: 'Tangled mangrove roots planted along Sindh’s coastal mudflats absorb cyclone wave energy, shielding low-lying fishing villages from erosion and saltwater flooding. Beneath the water surface, shaded roots act as safe nurseries for juvenile shrimp and crabs, gradually reviving local catches. Furthermore, muddy mangrove soils lock away atmospheric carbon far more densely than inland forests, while seasonal sapling nurseries provide steady income for coastal women’s cooperatives.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 4,
      maxWritingMarks: 4,
      hardWordCeiling: 120,
      recommendedMinWords: 45,
      requiresPrecisTitle: false,
      taskInstruction:
        'Write <=120 words of continuous prose covering all ecological and community benefits of coastal mangroves.',
      contentPoints: [
        {
          id: 'mb1',
          label: 'Buffers cyclone waves & coastal erosion/flooding',
          paragraphNumber: 1,
          keywordGroups: [['wave'], ['erosion'], ['flood'], ['cyclone']],
        },
        {
          id: 'mb2',
          label: 'Shelters juvenile shrimp/crabs boosting fishing catches',
          paragraphNumber: 1,
          keywordGroups: [['shrimp'], ['crab'], ['nurser'], ['fish']],
        },
        {
          id: 'mb3',
          label: 'Stores dense atmospheric carbon in mud',
          paragraphNumber: 1,
          keywordGroups: [['carbon']],
        },
        {
          id: 'mb4',
          label: 'Creates sapling-nursery income for local women',
          paragraphNumber: 1,
          keywordGroups: [['women'], ['income'], ['cooperative']],
        },
      ],
      distractorTraps: [],
      modelSummaryText:
        'Dense tidal roots soften fierce cyclone waves, defending coastal settlements against shoreline wear and salty floods. Beneath the tide, sheltered branches nurture young shrimp and crabs, steadily strengthening local catches. Meanwhile, wet estuary mud traps substantial atmospheric carbon, and seasonal sapling beds generate reliable earnings for coastal women’s groups.',
    },
    spokenDefenseQuestion: 'Which single economic benefit pairs with coastal protection?',
  },
  eslEmailSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Part 1B · IGCSE 0510 Semi-Formal Email (120–160 Words)',
    examConditionLabel: '120–160 Words · Clear Subject & Safety Logistics',
    directedSpec: {
      genre: 'igcse_0510_email',
      audienceLabel: 'Marine Biology Field Guide',
      registerLabel: 'Warm Semi-Formal 0510 Email',
      maxReadingMarks: 6,
      maxWritingMarks: 9,
      minWords: 95,
      maxWords: 195,
      formatChecklist: [
        'Clear Subject + semi-formal greeting ("Dear Mr. Kamran")',
        'Confirm bus arrival, life-jacket count, and tide shift backup',
        'Zero colonial petition calques',
      ],
      taskInstruction:
        'Write a 120–160 word email to Marine Field Guide Mr. Kamran confirming your student group’s kayak mangrove survey, life-jacket numbers, and high-tide safety plan.',
      stimulusTexts: [
        {
          id: 'm4b-e1',
          label: 'Trip Roster',
          authorVoice: 'Geography Teacher',
          text: 'Sixteen students will arrive at Ibrahim Hyderi Jetty by 8:00 a.m. wearing sun hats and closed water shoes.',
          hiddenFlawHint: 'Confirm life jackets for all sixteen students.',
        },
        {
          id: 'm4b-e2',
          label: 'Tide Bulletin',
          authorVoice: 'Port Notice',
          text: 'If afternoon currents rise past noon, the group will switch to boardwalk sapling counting on dry ground.',
          hiddenFlawHint: 'Acknowledge the safety fallback calmly.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'eb1',
          label: 'Confirms 16 students arriving 8:00 a.m. with footwear/life-jackets',
          sourceTextId: 'm4b-e1',
          keywordGroups: [['sixteen'], ['16'], ['life-jacket'], ['jetty']],
        },
        {
          id: 'eb2',
          label: 'Acknowledges boardwalk sapling backup if tide rises',
          sourceTextId: 'm4b-e2',
          keywordGroups: [['boardwalk'], ['tide'], ['current'], ['backup']],
        },
      ],
      modelBand5Script:
        'Subject: Mangrove Kayak Survey Confirmation — Sixteen Students\n\nDear Mr. Kamran,\n\nThank you for hosting our geography group at Ibrahim Hyderi Jetty this Sunday. Our school coach will arrive promptly at 8:00 a.m. with sixteen Year 10 students, all equipped with sun hats and closed-toe water shoes. Could you please confirm that sixteen fitted life-jackets will be ready beside the launch ramp? We also reviewed the port tide bulletin; although we hope to complete the creek kayak transect before midday, if afternoon currents strengthen early, we are happy to pivot smoothly to sapling counts along the dry wooden boardwalk. Please let me know if we should bring clipboards.\n\nBest regards,\nOmar Farooq',
    },
    redlineChallenge: {
      id: 'm4b-rl',
      title: '0510 Field Trip Email Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 45,
      maxWords: 170,
      stimulusContext: 'Field trip confirmation email.',
      flawedBand3Script:
        'Respected Sir, I beg to state sixteen students return back at noon, kindly do the needful.',
      defects: [
        {
          id: 'ebr1',
          genomeId: 'EG-OB-08',
          label: 'Colonial calque',
          flawedSnippetPattern: 'respected\\s+sir|beg\\s+to\\s+state|return\\s+back|do\\s+the\\s+needful',
          fixHint: 'Use clean modern email tone.',
        },
      ],
      upgradedBand5Reference:
        'Subject: Sunday Survey Plan. Dear Mr. Kamran, sixteen students arrive at 8:00 a.m. with boardwalk sapling counting ready if tides rise. Best regards, Omar.',
    },
    recommendedCalibrationIds: ['cal-dir-2'],
    spokenPitchQuestion: 'Why is including the boardwalk contingency helpful to your guide?',
  },
  eslListeningSpec: {
    mode: 'igcse_0510_listening',
    studioLabel: 'Part 2 · IGCSE 0510 Paper 2 Multi-Voice Listening (1.125x Weight)',
    examConditionLabel: 'Strict <=3-Word Gap-Fills · U-Turn Self-Correction Audio',
    listeningSpec: {
      trackTitle: 'Form B Listening: Coastal Mangrove Kayak Survey',
      scenarioIntro:
        'Listen to Kamran (Field Guide) and Nadia (Student Coordinator) checking boat departures and safety rules.',
      turns: [
        {
          id: 'm4b-l1',
          speaker: 'Kamran',
          roleLabel: 'Field Guide',
          text: 'Welcome Nadia! We planned to launch from the east jetty, actually dredging barges blocked that slipway this morning, so we are launching from the west pier instead.',
        },
        {
          id: 'm4b-l2',
          speaker: 'Nadia',
          roleLabel: 'Coordinator',
          text: 'Got it — west pier. And we booked eight double kayaks originally; did the extra pair arrive?',
        },
        {
          id: 'm4b-l3',
          speaker: 'Kamran',
          roleLabel: 'Field Guide',
          text: 'Yes, we now have ten kayaks ready with waterproof cameras. Just remind everyone that tide charts take patience, though spotting kingfishers makes the early start worthwhile.',
        },
        {
          id: 'm4b-l4',
          speaker: 'Nadia',
          roleLabel: 'Coordinator',
          text: 'True — waking at five was rough, yet seeing the quiet creeks at dawn feels genuinely rewarding.',
        },
      ],
      questions: [
        {
          id: 'm4b-q1',
          orderIndex: 1,
          questionType: 'gap_fill',
          trapBadge: 'U-Turn Launch · Max 3 Words',
          questionText:
            'Where will the kayaks FINALLY launch from? (NO MORE THAN THREE WORDS)',
          correctAnswer: 'west pier',
          acceptedGapPatterns: ['west pier', 'the west pier'],
          maxWords: 3,
          distractorTrapWords: ['east jetty', 'east'],
          explanation:
            'Dredging blocked the east jetty, so launches moved to the "west pier".',
        },
        {
          id: 'm4b-q2',
          orderIndex: 2,
          questionType: 'gap_fill',
          trapBadge: 'Number Revision · Max 3 Words',
          questionText:
            'How many kayaks are ready in total? (NO MORE THAN THREE WORDS)',
          correctAnswer: '10 kayaks',
          acceptedGapPatterns: ['10 kayaks', 'ten kayaks', '10', 'ten'],
          maxWords: 3,
          distractorTrapWords: ['8', 'eight'],
          explanation:
            '8 was the original booking; the extra pair raised the total to 10 kayaks.',
        },
        {
          id: 'm4b-q3',
          orderIndex: 3,
          questionType: 'mcq',
          trapBadge: 'Shared Agreement',
          questionText: 'What do Kamran and Nadia both agree about?',
          options: [
            'Migratory coastal kingfishers only hunt along the narrow mangrove channels strictly after midnight.',
            'The early morning start is worth the effort once they reach the quiet creeks.',
            'Expensive waterproof field cameras should remain safely locked inside the shore storage locker.',
            'Recent municipal dredging barges noticeably improved boat access along the eastern concrete slipway.',
          ],
          correctAnswer:
            'The early morning start is worth the effort once they reach the quiet creeks.',
          explanation:
            'Kamran says spotting kingfishers makes the early start worthwhile and Nadia replies "True ... feels genuinely rewarding."',
        },
      ],
    },
  },
};

const OB8_M5_FORM_A: OlevelArenaSimulationPack = {
  slotId: 'ob8-m5',
  formId: 'form_a',
  formLabel: 'Form A · FBISE Annual Model',
  examCodeLabel: 'FBISE / BISE 100-Mark SLO Model Paper (3 Hours)',
  paperTitle: 'FBISE / BISE 100-Mark SLO Model — Form A (Sec A Grammar, Sec B Stanza/Précis, Sec C Report & Urdu Translation)',
  examinerBriefingNote:
    'Complete Early Sections (Sec A SLO Grammar + Sec B Stanza & 1/3 Précis with Title) steadily so Late Section C (Formal Report + RTL Urdu Translation) stays calque-free.',
  durationMin: 180,
  maxMarks: 100,
  defaultTrack: 'pak_fbise_bise',
  fbiseSloGrammarSpec: {
    mode: 'fbise_slo_grammar_and_stanza',
    studioLabel: 'Section A · Unseen SLO Objective Grammar (20 Marks Scaled)',
    examConditionLabel: 'Knowledge · Understanding · Application',
    sloGrammarQuestions: [
      {
        id: 'm5a-s1',
        orderIndex: 1,
        cognitiveLevel: 'Knowledge',
        skillTag: 'Correlative Conjunction',
        sentenceStem: 'No sooner had the train whistled ______ the platform gates swung shut.',
        questionText: 'Choose the exact correlative partner for "No sooner".',
        options: ['then', 'that', 'than', 'when'],
        correctAnswer: 'than',
        explanation: '"No sooner ... than" is fixed; "Hardly/Scarcely" takes "when".',
      },
      {
        id: 'm5a-s2',
        orderIndex: 2,
        cognitiveLevel: 'Understanding',
        skillTag: 'Noun Clause Subject',
        sentenceStem: 'Whatever the committee decides will guide next semester’s lab schedule.',
        questionText: 'What function does "Whatever the committee decides" serve?',
        options: [
          'Introductory prepositional phrase modifying the noun "schedule" directly',
          'Defining relative clause qualifying the noun "semester" across the verb',
          'Subordinate adverbial clause indicating exact campus place or location',
          'Noun clause acting as the subject of "will guide"',
        ],
        correctAnswer: 'Noun clause acting as the subject of "will guide"',
        explanation: 'It contains subject + finite verb and replaces the pronoun "It".',
      },
      {
        id: 'm5a-s3',
        orderIndex: 3,
        cognitiveLevel: 'Understanding',
        skillTag: 'Participial Phrase',
        sentenceStem: 'Soaked by the sudden downpour, the cyclists sheltered beneath the overpass.',
        questionText: 'Classify "Soaked by the sudden downpour".',
        options: [
          'Participial phrase modifying "the cyclists"',
          'Complete independent main clause with finite verb',
          'Restrictive noun clause standing in direct apposition',
          'Subordinate adverbial clause expressing weather condition',
        ],
        correctAnswer: 'Participial phrase modifying "the cyclists"',
        explanation: 'No finite verb + past participle modifier -> participial phrase.',
      },
      {
        id: 'm5a-s4',
        orderIndex: 4,
        cognitiveLevel: 'Application',
        skillTag: 'Transitional Logic',
        sentenceStem: 'Bus fares doubled last autumn; ______, bicycle sales rose sharply among college students.',
        questionText: 'Select the accurate cause-and-effect transition.',
        options: ['meanwhile', 'consequently', 'nevertheless', 'conversely'],
        correctAnswer: 'consequently',
        explanation: 'Rising bicycle sales are the direct outcome of higher fares.',
      },
      {
        id: 'm5a-s5',
        orderIndex: 5,
        cognitiveLevel: 'Application',
        skillTag: 'Proximity SVA',
        sentenceStem: 'Neither the extra chairs nor the podium microphone ______ arrived yet.',
        questionText: 'Choose the grammatically exact verb.',
        options: ['are', 'were', 'has', 'have'],
        correctAnswer: 'has',
        explanation: 'Agrees with the nearer singular noun "microphone".',
      },
    ],
  },
  fbiseStanzaSpec: {
    mode: 'fbise_slo_grammar_and_stanza',
    studioLabel: 'Section B1 · Poetry Stanza Reference & Analytical Paraphrase',
    examConditionLabel: 'Fresh Modern Prose · Zero Lifting · Zero Archaic Inversions',
    stanzaSpec: {
      poemTitle: 'The Canal Locksmith',
      poetLabel: 'Unseen Board SLO Verse (Nadia Qureshi)',
      stanzaLines: [
        'Where muddy currents press the iron gate,',
        'The keeper turns his rusted wheel alone,',
        'No crowd applauds his watch from dawn to late,',
        'Yet dry wheat ripens where his care is shown.',
      ],
      referenceAnchors: [
        {
          id: 'r1',
          label: 'Names "The Canal Locksmith" by Nadia Qureshi',
          keywordGroups: [
            ['canal', 'locksmith'],
            ['nadia', 'qureshi'],
          ],
        },
        {
          id: 'r2',
          label: 'Frames theme of quiet, unsung civic responsibility',
          keywordGroups: [
            ['quiet', 'duty'],
            ['unsung', 'service'],
            ['responsib'],
            ['farmer'],
          ],
        },
      ],
      paraphraseAnchors: [
        {
          id: 'p1',
          label: 'Explains managing heavy water flow alone at the sluice',
          keywordGroups: [
            ['water', 'gate'],
            ['sluice', 'alone'],
            ['control', 'flow'],
          ],
        },
        {
          id: 'p2',
          label: 'Notes absence of public praise despite feeding/protecting harvests',
          keywordGroups: [
            ['praise', 'harvest'],
            ['applause', 'crop'],
            ['recognition', 'wheat'],
            ['fame', 'field'],
          ],
        },
      ],
      modelReferenceContext:
        'These lines come from the unseen poem "The Canal Locksmith" by Nadia Qureshi, honouring quiet civic responsibility behind everyday agricultural life.',
      modelAnalyticalParaphrase:
        'Standing solitary where forceful river currents push against the metal sluice, the worker adjusts the aging mechanism steadily to control irrigation flow. Although his long vigil earns no public applause or recognition, his disciplined devotion safeguards distant wheat crops and symbolizes how unseen public duty sustains entire communities.',
    },
  },
  fbisePrecisSpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Section B2 · FBISE 1/3 Précis + Mandatory Suitable Title',
    examConditionLabel: 'Source 180w -> Strict <= 70w Précis + 3–7 Word Title',
    passageTitle: 'Source Passage (180 Words): Public Reading Rooms in Small Towns',
    passageIntro:
      'Write a 1/3 précis (<=70 words) with a crisp 3–7 word Title and zero personal opinions.',
    paragraphs: [
      {
        id: 'm5a-pr1',
        number: 1,
        label: '[¶1]',
        text: 'Small-town public reading rooms provide quiet study tables for teenagers whose crowded homes lack peaceful revision space. By offering free access to newspapers, encyclopaedias, and exam past papers, these rooms narrow the educational gap between wealthy private academies and rural families. Regular reading circles also strengthen civic tolerance as neighbours debate local issues respectfully rather than trading rumours online. Yet municipal councils frequently cut book budgets first during tight fiscal years, leaving worn collections unrenewed unless local alumni and traders pool modest annual donations.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 4,
      maxWritingMarks: 4,
      hardWordCeiling: 75,
      recommendedMinWords: 36,
      requiresPrecisTitle: true,
      sourceWordCount: 180,
      taskInstruction:
        'Provide a concise 3–7 word Title and condense the passage to roughly one-third length (<=75 words) in objective third-person prose.',
      contentPoints: [
        {
          id: 'pr1',
          label: 'Gives peaceful study space & free learning materials',
          paragraphNumber: 1,
          keywordGroups: [['quiet', 'study'], ['free', 'books'], ['material']],
        },
        {
          id: 'pr2',
          label: 'Narrows gap for low-income/rural learners',
          paragraphNumber: 1,
          keywordGroups: [['gap'], ['rural'], ['equal'], ['academ']],
        },
        {
          id: 'pr3',
          label: 'Builds respectful civic dialogue',
          paragraphNumber: 1,
          keywordGroups: [['civic'], ['tolerance'], ['debate'], ['respect']],
        },
        {
          id: 'pr4',
          label: 'Budget cuts threaten renewal unless communities donate',
          paragraphNumber: 1,
          keywordGroups: [['budget'], ['fund'], ['donat'], ['alumni']],
        },
      ],
      distractorTraps: [
        {
          id: 'prd1',
          label: 'Opinion injection',
          triggerKeywords: ['i believe', 'in my opinion'],
          explanation: 'Précis writing must remain 100% third-person objective.',
        },
      ],
      modelTitle: 'Civic Value of Town Reading Rooms',
      modelSummaryText:
        'Public reading rooms give students quiet study space and free learning resources, narrowing the educational gap for rural households. Shared discussions also cultivate respectful civic dialogue. However, municipal budget cuts often stall book renewal unless local alumni and traders contribute steady community support.',
    },
    spokenDefenseQuestion: 'Why does omitting a Title cost immediate marks in FBISE Section B?',
  },
  fbiseReportSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Section C1 · FBISE Formal Subheaded Report',
    examConditionLabel: '200–280 Words · Objective Subheadings + Recommendations',
    directedSpec: {
      genre: 'formal_report',
      audienceLabel: 'College Principal',
      registerLabel: 'Objective Subheaded Formal Report',
      maxReadingMarks: 8,
      maxWritingMarks: 12,
      minWords: 120,
      maxWords: 310,
      formatChecklist: [
        'Include To / From / Subject header + clear subheadings (Introduction, Findings, Recommendations)',
        'Maintain objective third-person report tone with zero colonial petition lines',
      ],
      taskInstruction:
        'Write a subheaded report to your College Principal evaluating drinking-water cooler maintenance and proposing practical remedies.',
      stimulusTexts: [
        {
          id: 'm5a-r1',
          label: 'Survey Finding 1',
          authorVoice: 'Student Prefect Audit',
          text: 'Two science-wing water coolers lacked quarterly filter changes and leaked onto corridor tiles.',
          hiddenFlawHint: 'Creates both hygiene and slipping hazards.',
        },
        {
          id: 'm5a-r2',
          label: 'Maintenance Note',
          authorVoice: 'Facilities Office',
          text: 'Posting monthly filter-change logs and adding drip trays resolves both hygiene and puddle hazards cheaply.',
          hiddenFlawHint: 'Recommend clear accountability dates.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'ra1',
          label: 'Identifies overdue filters & leaking corridor hazard',
          sourceTextId: 'm5a-r1',
          keywordGroups: [['filter'], ['leak'], ['hazard'], ['cooler']],
        },
        {
          id: 'ra2',
          label: 'Recommends visible monthly logs & drip trays',
          sourceTextId: 'm5a-r2',
          keywordGroups: [['log'], ['tray'], ['monthly'], ['recommend']],
        },
      ],
      modelBand5Script:
        'To: The Principal\nFrom: Student Welfare Committee\nSubject: Audit of Campus Drinking-Water Coolers\n\nIntroduction\nThis report evaluates drinking-water hygiene across the science wing following student feedback during May heatwaves.\n\nKey Findings\nInspection confirmed that two corridor coolers had missed quarterly filter replacements and leaked water onto smooth tiles, creating both a health concern and a slipping hazard between lessons. Although facilities staff noted tight seasonal budgets, postponing minor seal repairs increases long-term maintenance costs.\n\nRecommendations\nFirst, install simple steel drip trays beneath all hallway coolers this week. Second, affix a visible monthly filter-replacement log signed by facilities staff beside each unit. However, lasting cleanliness also requires student cooperation; prefects should therefore remind classes not to discard paper cups in drainage grates.',
    },
    redlineChallenge: {
      id: 'm5a-rl',
      title: 'Report Register Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 45,
      maxWords: 160,
      stimulusContext: 'Formal college report.',
      flawedBand3Script:
        'Respected Sir, I beg to state water coolers leak, kindly do the needful.',
      defects: [
        {
          id: 'rr1',
          genomeId: 'EG-OB-08',
          label: 'Colonial letter opener inside report',
          flawedSnippetPattern: 'respected\\s+sir|beg\\s+to\\s+state|do\\s+the\\s+needful',
          fixHint: 'Use To/From/Subject and subheadings.',
        },
      ],
      upgradedBand5Reference:
        'To: The Principal. Subject: Water Cooler Audit. Findings: Two filters are overdue and leaking. Recommendations: Fit drip trays and display monthly filter logs.',
    },
    recommendedCalibrationIds: ['cal-dir-3'],
    spokenPitchQuestion: 'Why must a formal report avoid "Dear Sir" salutations?',
  },
  fbiseTranslationSpec: {
    mode: 'urdu_to_english_translation',
    studioLabel: 'Section C2 · Idiomatic Urdu-to-English Passage Translation (15 Marks)',
    examConditionLabel: 'RTL Nastaliq Source · Past-Habitual Lock & Zero L1 Calques',
    translationSpec: {
      passageTitle: 'گاؤں کا پرانا ڈاکخانہ (The Village Post Office — Form A)',
      urduPassageFull:
        'پرانے زمانے میں گاؤں کے لوگ ہر صبح چھوٹے ڈاکخانے کے باہر جمع ہوا کرتے تھے۔ بزرگ خط پڑھنے کے لیے سکول کے استاد سے مدد لیتے تھے۔ اگرچہ سڑکیں کچی تھیں، پھر بھی ڈاکیہ بارش اور دھوپ میں باقاعدگی سے ڈاک پہنچاتا تھا۔ لوگ صبر سے اپنے پیاروں کی خیریت کا انتظار کرتے تھے اور شام کو مطمئن ہو کر گھروں کو لوٹتے تھے۔',
      requiredAnchorTense: 'past',
      tenseGuidance:
        'Anchor every clause cleanly in past / past-habitual English ("used to gather", "sought", "delivered", "waited", "returned").',
      clauseAnchors: [
        {
          id: 'tr5a-1',
          clauseNumber: 1,
          urduClause: 'پرانے زمانے میں گاؤں کے لوگ ہر صبح چھوٹے ڈاکخانے کے باہر جمع ہوا کرتے تھے۔',
          label: 'Villagers used to gather outside the small post office every morning',
          keywordGroups: [
            ['post office', 'morning'],
            ['gather', 'post office'],
          ],
        },
        {
          id: 'tr5a-2',
          clauseNumber: 2,
          urduClause: 'بزرگ خط پڑھنے کے لیے سکول کے استاد سے مدد لیتے تھے۔',
          label: 'Elders asked the schoolteacher for help reading letters',
          keywordGroups: [
            ['teacher', 'letter'],
            ['elder', 'read'],
          ],
        },
        {
          id: 'tr5a-3',
          clauseNumber: 3,
          urduClause: 'اگرچہ سڑکیں کچی تھیں، پھر بھی ڈاکیہ بارش اور دھوپ میں باقاعدگی سے ڈاک پہنچاتا تھا۔',
          label: 'Despite unpaved roads, the postman delivered mail regularly in rain and sun',
          keywordGroups: [
            ['postman', 'deliver'],
            ['unpaved', 'mail'],
            ['rain', 'mail'],
          ],
        },
        {
          id: 'tr5a-4',
          clauseNumber: 4,
          urduClause: 'لوگ صبر سے اپنے پیاروں کی خیریت کا انتظار کرتے تھے اور شام کو مطمئن ہو کر گھروں کو لوٹتے تھے۔',
          label: 'Waited patiently for news of loved ones and returned home contented at dusk',
          keywordGroups: [
            ['patient', 'loved'],
            ['wait', 'news'],
            ['return', 'home'],
          ],
        },
      ],
      modelEnglishTranslation:
        'In earlier times, villagers used to gather outside the small post office every morning. Elderly residents sought help from the schoolteacher to read their letters. Although the roads were unpaved, the postman delivered mail regularly through rain and harsh sun. People waited patiently for news of their loved ones and returned home contented in the evening.',
    },
  },
};

const OB8_M5_FORM_B: OlevelArenaSimulationPack = {
  slotId: 'ob8-m5',
  formId: 'form_b',
  formLabel: 'Form B · BISE Supplementary Model',
  examCodeLabel: 'FBISE / BISE 100-Mark SLO Model Paper (3 Hours)',
  paperTitle: 'FBISE / BISE 100-Mark SLO Model — Form B (Sec A Grammar, Sec B Kiln Stanza/Précis, Sec C Report & Mountain Inn Translation)',
  examinerBriefingNote:
    'Zero-overlap Form B 3-hour board sitting covering unseen SLO syntax, kiln stanza paraphrase, 1/3 précis + title, formal science-lab report, and RTL Urdu translation.',
  durationMin: 180,
  maxMarks: 100,
  defaultTrack: 'pak_fbise_bise',
  fbiseSloGrammarSpec: {
    mode: 'fbise_slo_grammar_and_stanza',
    studioLabel: 'Section A · Unseen SLO Objective Grammar (Form B)',
    examConditionLabel: 'Knowledge · Understanding · Application',
    sloGrammarQuestions: [
      {
        id: 'm5b-s1',
        orderIndex: 1,
        cognitiveLevel: 'Knowledge',
        skillTag: 'Correlative Pair',
        sentenceStem: 'Hardly had the power returned ______ the lab computers rebooted.',
        questionText: 'Select the exact correlative partner for "Hardly".',
        options: ['than', 'then', 'that', 'when'],
        correctAnswer: 'when',
        explanation: '"Hardly / Scarcely ... when" is the fixed correlative pair.',
      },
      {
        id: 'm5b-s2',
        orderIndex: 2,
        cognitiveLevel: 'Understanding',
        skillTag: 'Adverbial Concession Clause',
        sentenceStem: 'Even though the uphill trail was icy, the hikers reached the ridge safely.',
        questionText: 'Classify "Even though the uphill trail was icy".',
        options: [
          'Adverbial clause of concession',
          'Prepositional phrase of time',
          'Gerund phrase acting as subject',
          'Relative clause modifying "ridge"',
        ],
        correctAnswer: 'Adverbial clause of concession',
        explanation: 'Has subject + finite verb ("trail was") expressing contrast.',
      },
      {
        id: 'm5b-s3',
        orderIndex: 3,
        cognitiveLevel: 'Understanding',
        skillTag: 'Gerund Subject',
        sentenceStem: 'Revising past papers under timed conditions strengthens exam stamina.',
        questionText: 'What grammatical role does "Revising past papers under timed conditions" play?',
        options: [
          'Prepositional phrase',
          'Gerund phrase serving as the subject',
          'Participial phrase modifying "stamina"',
          'Infinitive clause of purpose',
        ],
        correctAnswer: 'Gerund phrase serving as the subject',
        explanation: 'It occupies the noun subject slot ("It strengthens exam stamina").',
      },
      {
        id: 'm5b-s4',
        orderIndex: 4,
        cognitiveLevel: 'Application',
        skillTag: 'Transitional Contrast',
        sentenceStem: 'Online lectures expand rural reach; ______, unreliable bandwidth still interrupts live labs.',
        questionText: 'Choose the exact contrastive transition.',
        options: ['furthermore', 'consequently', 'nevertheless', 'therefore'],
        correctAnswer: 'nevertheless',
        explanation: 'Signals a direct obstacle contrasting the initial benefit.',
      },
      {
        id: 'm5b-s5',
        orderIndex: 5,
        cognitiveLevel: 'Application',
        skillTag: 'Third Conditional',
        sentenceStem: 'If the drainage culvert had been cleared earlier, the lane ______ flooded overnight.',
        questionText: 'Choose the grammatically consistent verb phrase.',
        options: ['will not have', 'would not be', 'had not been', 'would not have'],
        correctAnswer: 'would not have',
        explanation: 'Past unreal "If + had + V3" pairs with "would not have + V3".',
      },
    ],
  },
  fbiseStanzaSpec: {
    mode: 'fbise_slo_grammar_and_stanza',
    studioLabel: 'Section B1 · Poetry Stanza Reference & Analytical Paraphrase (Form B)',
    examConditionLabel: 'Fresh Modern Prose · Zero Lifting',
    stanzaSpec: {
      poemTitle: 'The Clay Kiln Keeper',
      poetLabel: 'Unseen Board SLO Verse (Salman Javed)',
      stanzaLines: [
        'From humble river mud his hands awake',
        'A cool clay pitcher shaped against the noon,',
        'Though furnace heat demands he bend and ache,',
        'His quiet vessels grant the road a boon.',
      ],
      referenceAnchors: [
        {
          id: 'rb1',
          label: 'Names "The Clay Kiln Keeper" by Salman Javed',
          keywordGroups: [
            ['clay', 'kiln'],
            ['salman', 'javed'],
          ],
        },
        {
          id: 'rb2',
          label: 'Frames theme of artisan endurance serving travellers',
          keywordGroups: [
            ['artisan'],
            ['potter'],
            ['craft'],
            ['endur'],
            ['service'],
          ],
        },
      ],
      paraphraseAnchors: [
        {
          id: 'pb1',
          label: 'Transforms ordinary river clay into cooling water vessels',
          keywordGroups: [
            ['potter', 'vessel'],
            ['clay', 'water'],
            ['earth', 'cool'],
            ['craft', 'jar'],
          ],
        },
        {
          id: 'pb2',
          label: 'Endures harsh kiln heat to bring relief to thirsty travellers',
          keywordGroups: [
            ['heat', 'relief'],
            ['hardship', 'traveller'],
            ['toil', 'others'],
            ['endur', 'thirst'],
          ],
        },
      ],
      modelReferenceContext:
        'These lines belong to the unseen poem "The Clay Kiln Keeper" by Salman Javed, celebrating a traditional potter’s endurance and service to ordinary travellers.',
      modelAnalyticalParaphrase:
        'Working with plain riverbank earth, the artisan crafts cooling earthen water jars to soften harsh midday heat. Even though tending the scorching oven causes physical hardship and fatigue, his patient toil symbolizes how humble craftsmanship brings welcome relief to weary people along dusty roads.',
    },
  },
  fbisePrecisSpec: {
    mode: 'summary_and_precis_compression',
    paperLabel: 'Section B2 · FBISE 1/3 Précis + Mandatory Suitable Title (Form B)',
    examConditionLabel: 'Source 165w -> Strict <= 70w Précis + 3–7 Word Title',
    passageTitle: 'Source Passage (165 Words): School Repair Cafés',
    passageIntro:
      'Write a 1/3 précis (<=70 words) with a suitable 3–7 word Title and zero opinions.',
    paragraphs: [
      {
        id: 'm5b-pr1',
        number: 1,
        label: '[¶1]',
        text: 'Student repair cafés invite teenagers to mend loose bicycle brakes, torn backpacks, and cracked lamp switches under technician guidance instead of discarding broken goods. Fixing everyday items reduces municipal landfill waste while saving households frequent replacement costs. Equally important, practical troubleshooting demystifies mechanics and builds self-reliance among pupils who rarely handle hand tools. Schools launching repair corners need only basic screwdrivers, clear safety goggles, and one retired craftsman willing to mentor two afternoons monthly.',
      },
    ],
    summaryPrecisSpec: {
      maxReadingMarks: 4,
      maxWritingMarks: 4,
      hardWordCeiling: 70,
      recommendedMinWords: 36,
      requiresPrecisTitle: true,
      sourceWordCount: 165,
      taskInstruction:
        'Supply a 3–7 word Title and summarize objectively within <=70 words.',
      contentPoints: [
        {
          id: 'prb1',
          label: 'Guided mending of everyday items cuts landfill waste',
          paragraphNumber: 1,
          keywordGroups: [['mend'], ['repair'], ['waste'], ['landfill']],
        },
        {
          id: 'prb2',
          label: 'Saves families replacement expenses',
          paragraphNumber: 1,
          keywordGroups: [['save', 'cost'], ['household', 'money'], ['expense']],
        },
        {
          id: 'prb3',
          label: 'Builds practical troubleshooting & self-reliance',
          paragraphNumber: 1,
          keywordGroups: [['self-reliance'], ['troubleshoot'], ['practical', 'skill']],
        },
        {
          id: 'prb4',
          label: 'Requires only modest tools, safety gear & volunteer mentoring',
          paragraphNumber: 1,
          keywordGroups: [['tool'], ['safety'], ['mentor'], ['retired']],
        },
      ],
      distractorTraps: [],
      modelTitle: 'Value of Student Repair Cafés',
      modelSummaryText:
        'School repair cafés guide teenagers in fixing broken everyday items, cutting landfill waste and lowering family replacement expenses. Hands-on troubleshooting also nurtures practical self-reliance. Campuses can establish these workshops affordably with simple hand tools, safety goggles, and occasional mentoring from retired technicians.',
    },
    spokenDefenseQuestion: 'Why must a précis compress details into general concepts?',
  },
  fbiseReportSpec: {
    mode: 'directed_writing',
    defaultTab: 'timed_studio',
    paperLabel: 'Section C1 · FBISE Formal Subheaded Report (Form B)',
    examConditionLabel: '200–280 Words · Objective Subheadings + Recommendations',
    directedSpec: {
      genre: 'formal_report',
      audienceLabel: 'Science Department Head',
      registerLabel: 'Objective Subheaded Formal Report',
      maxReadingMarks: 8,
      maxWritingMarks: 12,
      minWords: 120,
      maxWords: 310,
      formatChecklist: [
        'To / From / Subject header + clear subheadings',
        'Balanced recommendations with zero colonial clichés',
      ],
      taskInstruction:
        'Write a subheaded report to your Science Department Head auditing chemistry lab fume hoods and glassware labelling.',
      stimulusTexts: [
        {
          id: 'm5b-r1',
          label: 'Lab Inspection',
          authorVoice: 'Safety Prefect',
          text: 'One fume-hood fan rattled loudly and faded reagent labels slowed titration setup.',
          hiddenFlawHint: 'Recommend immediate servicing and laminated labels.',
        },
        {
          id: 'm5b-r2',
          label: 'Lab Technician Note',
          authorVoice: 'Senior Lab Assistant',
          text: 'Scheduling a Friday afternoon servicing check and color-coded bottle labels avoids disrupting exam practicals.',
          hiddenFlawHint: 'Protect mock practical schedule.',
        },
      ],
      synthesisAnchors: [
        {
          id: 'rb1',
          label: 'Notes faulty fume-hood fan & faded bottle labels',
          sourceTextId: 'm5b-r1',
          keywordGroups: [['fume'], ['label'], ['fan']],
        },
        {
          id: 'rb2',
          label: 'Recommends Friday servicing & color-coded labels',
          sourceTextId: 'm5b-r2',
          keywordGroups: [['friday'], ['color-coded'], ['laminat'], ['servicing']],
        },
      ],
      modelBand5Script:
        'To: Head of Science\nFrom: Year 11 Safety Prefects\nSubject: Chemistry Laboratory Ventilation & Labelling Review\n\nIntroduction\nThis report reviews safety readiness in Chemistry Lab B prior to next month’s board practical examinations.\n\nKey Findings\nDuring Tuesday’s walkthrough, the northern fume-hood fan rattled noticeably and pulled vapour slowly. Additionally, faded adhesive labels on reagent bottles delayed titration preparation and risked misidentification during timed assessments.\n\nRecommendations\nWhile closing the lab mid-week would disrupt revision groups, however, scheduling technician servicing on Friday afternoon resolves the ventilation fault without lost periods. Furthermore, replacing paper stickers with laminated color-coded labels will accelerate setup and safeguard student accuracy throughout exam season.',
    },
    redlineChallenge: {
      id: 'm5b-rl',
      title: 'Lab Report Repair',
      category: 'directed_writing',
      startingBandLabel: 'Band 3',
      targetBandLabel: 'Band 5',
      minWords: 45,
      maxWords: 160,
      stimulusContext: 'Science lab report.',
      flawedBand3Script:
        'Respected Sir, I beg to state labels are faded, kindly do the needful.',
      defects: [
        {
          id: 'rrb1',
          genomeId: 'EG-OB-08',
          label: 'Colonial formula',
          flawedSnippetPattern: 'respected\\s+sir|beg\\s+to\\s+state|do\\s+the\\s+needful',
          fixHint: 'Use To/From/Subject and subheadings.',
        },
      ],
      upgradedBand5Reference:
        'To: Head of Science. Subject: Lab Safety Review. Findings: Fume fan rattles and labels have faded. Recommendations: Schedule Friday servicing and apply laminated labels.',
    },
    recommendedCalibrationIds: ['cal-dir-3'],
    spokenPitchQuestion: 'How do subheadings raise readability for board examiners?',
  },
  fbiseTranslationSpec: {
    mode: 'urdu_to_english_translation',
    studioLabel: 'Section C2 · Idiomatic Urdu-to-English Passage Translation (Form B)',
    examConditionLabel: 'RTL Nastaliq Source · Past-Habitual Lock & Zero L1 Calques',
    translationSpec: {
      passageTitle: 'پہاڑی راستے کا مسافر خانہ (The Mountain Waystation — Form B)',
      urduPassageFull:
        'برسوں پہلے تاجر برف باری سے پہلے پہاڑی راستے کے مسافر خانے میں قیام کیا کرتے تھے۔ وہ لکڑی کی آگ کے گرد بیٹھ کر گرم چائے پیتے اور اگلے دن کے سفر پر سنجیدگی سے بحث کرتے تھے۔ اگرچہ ہوائیں تیز تھیں، پھر بھی میزبان ہر مسافر کا خندہ پیشانی سے استقبال کرتا تھا۔ صبح سویرے وہ تازہ دم ہو کر دوبارہ اپنے سفر پر روانہ ہو جاتے تھے۔',
      requiredAnchorTense: 'past',
      tenseGuidance:
        'Lock all four clauses consistently in past / past-habitual English ("used to stay", "sat", "discussed", "welcomed", "set out").',
      clauseAnchors: [
        {
          id: 'tr5b-1',
          clauseNumber: 1,
          urduClause: 'برسوں پہلے تاجر برف باری سے پہلے پہاڑی راستے کے مسافر خانے میں قیام کیا کرتے تھے۔',
          label: 'Years ago traders used to stay at the mountain inn before snowfall',
          keywordGroups: [
            ['trader', 'mountain'],
            ['inn', 'snow'],
            ['waystation'],
          ],
        },
        {
          id: 'tr5b-2',
          clauseNumber: 2,
          urduClause: 'وہ لکڑی کی آگ کے گرد بیٹھ کر گرم چائے پیتے اور اگلے دن کے سفر پر سنجیدگی سے بحث کرتے تھے۔',
          label: 'Sat by the wood fire drinking hot tea and seriously discussed the next day’s journey',
          keywordGroups: [
            ['fire', 'tea'],
            ['discuss', 'journey'],
          ],
        },
        {
          id: 'tr5b-3',
          clauseNumber: 3,
          urduClause: 'اگرچہ ہوائیں تیز تھیں، پھر بھی میزبان ہر مسافر کا خندہ پیشانی سے استقبال کرتا تھا۔',
          label: 'Despite fierce winds, the host welcomed every traveller warmly',
          keywordGroups: [
            ['wind', 'host'],
            ['welcom', 'traveller'],
          ],
        },
        {
          id: 'tr5b-4',
          clauseNumber: 4,
          urduClause: 'صبح سویرے وہ تازہ دم ہو کر دوبارہ اپنے سفر پر روانہ ہو جاتے تھے۔',
          label: 'At dawn they departed refreshed on their journey again',
          keywordGroups: [
            ['dawn', 'journey'],
            ['refresh', 'depart'],
            ['early', 'set out'],
          ],
        },
      ],
      modelEnglishTranslation:
        'Years ago, traders used to stay at the mountain waystation before snowfall began. They sat around the wood fire drinking hot tea and seriously discussed the next day’s journey. Although the winds were fierce, the host welcomed every traveller warmly. Early in the morning, they departed refreshed to continue their journey.',
    },
  },
};

const OB8_M6_FORM_A: OlevelArenaSimulationPack = {
  slotId: 'ob8-m6',
  formId: 'form_a',
  formLabel: 'Form A · Oral Endorsement Sitting',
  examCodeLabel: 'IGCSE 0510 / 0500 · 40 Marks -> Grade 1 (High) to Grade 5',
  paperTitle: 'IGCSE Oral Endorsement Arena — Form A (Offline Study Tablets vs. Printed Textbooks)',
  examinerBriefingNote:
    'Deliver your 2-minute opening stance (Early Half), then complete 2–3 live Socratic probing turns (Late Half) unlocking Claim, Concrete Example, and Nuanced Concession.',
  durationMin: 15,
  maxMarks: 40,
  defaultTrack: 'igcse_0510',
  oralVivaSpec: {
    mode: 'oral_endorsement_and_coop_viva',
    studioLabel: 'IGCSE Oral Endorsement Viva — Form A',
    examConditionLabel: '40 Marks · Separate Grade 1 (High)..5 · 2-Laptop Co-Op Ready',
    oralSpec: {
      topicId: 'ob8-m6-form-a-offline-tablets',
      topicTitle: 'Should Secondary Schools Replace Printed Textbooks With Offline Study Tablets?',
      candidateCardCue:
        'Present a clear 2-minute stance on whether secondary schools should shift from heavy printed textbooks to shared offline study tablets, then handle live examiner counter-probing calmly.',
      talkingPoints: [
        'Backpack weight, paper cost savings, and instant searchability of offline tablets',
        'Eye strain, screen-glare distractions, and power-outage charging realities',
        'Equity impact on families in low-bandwidth or rural communities',
        'A realistic hybrid policy combining core print workbooks with shared digital reference packs',
      ],
      openingExaminerQuestion:
        'Welcome to your IGCSE Oral Endorsement Arena (Form A). To open our discussion, should secondary schools replace printed textbooks entirely with offline tablets, or maintain a hybrid approach?',
      supportsCoopLab: true,
      peerRubricChecklist: [
        'Clear opening stance delivered naturally without memorized robotic formulas',
        'Grounded local school or household example explaining a real cause-and-effect link',
        'Balanced stakeholder concession addressing charging, eye strain, or family cost',
        'Steady conversational pacing with varied phrasing and zero L1 calques',
      ],
      modelGrade1HighResponse:
        'In my view, secondary schools should adopt a balanced hybrid model rather than replacing printed textbooks entirely with offline tablets. Specifically, in many Pakistani schools where power outages disrupt evening charging and siblings share devices at home, relying solely on screens creates real stress right before board examinations. On the other hand, bulky printed reference anthologies strain young spines and grow outdated quickly. Admittedly, offline tablets require upfront maintenance budgets and careful screen-time limits; however, pairing lightweight printed exam workbooks with shared offline reference tablets in classrooms captures searchable convenience without sacrificing eye comfort or equitable access.',
    },
  },
};

const OB8_M6_FORM_B: OlevelArenaSimulationPack = {
  slotId: 'ob8-m6',
  formId: 'form_b',
  formLabel: 'Form B · Oral Endorsement Sitting',
  examCodeLabel: 'IGCSE 0510 / 0500 · 40 Marks -> Grade 1 (High) to Grade 5',
  paperTitle: 'IGCSE Oral Endorsement Arena — Form B (Pedestrianizing Historic Bazaar Streets)',
  examinerBriefingNote:
    'Zero-overlap Form B Oral Endorsement sitting. Unlock all 3 discourse moves across your opening defense and live examiner pushback.',
  durationMin: 15,
  maxMarks: 40,
  defaultTrack: 'igcse_0510',
  oralVivaSpec: {
    mode: 'oral_endorsement_and_coop_viva',
    studioLabel: 'IGCSE Oral Endorsement Viva — Form B',
    examConditionLabel: '40 Marks · Separate Grade 1 (High)..5 · 2-Laptop Co-Op Ready',
    oralSpec: {
      topicId: 'ob8-m6-form-b-pedestrian-bazaars',
      topicTitle: 'Should Cities Pedestrianize Historic Bazaar Streets During Peak Hours?',
      candidateCardCue:
        'Evaluate whether historic bazaar streets should restrict motorbikes and cars during peak school and market hours, weighing public safety, air quality, and small-merchant deliveries.',
      talkingPoints: [
        'Pedestrian safety, reduced exhaust fumes, and preservation of heritage facades',
        'Delivery needs for wholesale shopkeepers and elderly visitors',
        'Shuttle parking hubs at bazaar entrances vs. chaotic narrow-lane gridlock',
        'Phased timed-window restrictions (e.g. 10 a.m.–8 p.m. car-free, dawn deliveries)',
      ],
      openingExaminerQuestion:
        'Welcome to Form B of your IGCSE Oral Endorsement Arena. Do you believe historic bazaar streets should close to motor traffic during daytime hours, or would that harm local shopkeepers too severely?',
      supportsCoopLab: true,
      peerRubricChecklist: [
        'Clear opening stance delivered naturally without memorized scripts',
        'Concrete civic/bazaar example linking traffic congestion to safety or trade',
        'Fair stakeholder concession addressing merchant deliveries or elderly access',
        'Natural conversational rhythm and zero L1 spoken calques',
      ],
      modelGrade1HighResponse:
        'My core argument is that historic bazaar lanes should introduce daytime pedestrian-only hours while keeping early-morning corridors open for supply deliveries. Specifically, across crowded old-city markets in Lahore and Peshawar, bumper-to-bumper motorbikes choke air quality and force families and school groups to squeeze past hot exhaust pipes, which actually drives shoppers away to suburban malls. Admittedly, merchants rightly worry that blocking delivery vans hurts wholesale restocking and inconveniences elderly customers. However, allowing commercial deliveries before nine in the morning and running quiet electric perimeter shuttles protects merchant supply chains while turning heritage streets into safer, busier walking destinations.',
    },
  },
};

export const OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID: Readonly<
  Record<string, Readonly<Record<OlevelMockFormId, OlevelArenaSimulationPack>>>
> = {
  'ob8-m2': {
    form_a: OB8_M2_FORM_A,
    form_b: OB8_M2_FORM_B,
  },
  'ob8-m3': {
    form_a: OB8_M3_FORM_A,
    form_b: OB8_M3_FORM_B,
  },
  'ob8-m4': {
    form_a: OB8_M4_FORM_A,
    form_b: OB8_M4_FORM_B,
  },
  'ob8-m5': {
    form_a: OB8_M5_FORM_A,
    form_b: OB8_M5_FORM_B,
  },
  'ob8-m6': {
    form_a: OB8_M6_FORM_A,
    form_b: OB8_M6_FORM_B,
  },
};
