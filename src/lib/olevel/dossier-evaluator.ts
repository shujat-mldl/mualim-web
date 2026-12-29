import type {
  OlevelDossierActiveForgeSpec,
  OlevelDossierForgeEvaluation,
  OlevelErrorGenomeId,
  OlevelGenerativeRepairChallenge,
} from '../../types/olevel.ts';

/**
 * Pure, client-safe OB7 Active Sentence Forge and Spaced Recall Generative
 * Rewrite evaluator. Imports ONLY TypeScript types — ZERO corpus or blueprint
 * dependencies — so client components keep a minimal JS bundle.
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
    feedback =
      'Write a full upgraded sentence (at least 10 words) capturing the examiner rule.';
  } else if (!passed) {
    feedback = `Strong start — include the missing A* concept(s): ${missingConcepts.join(', ')}.`;
  } else {
    feedback =
      'Clean Band 5 / A* upgrade! All target concepts landed with zero flagged traps.';
  }

  return {
    passed,
    matchedConcepts,
    missingConcepts,
    forbiddenTrapHits,
    feedback,
  };
}

export const OLEVEL_GENERATIVE_REPAIR_CHALLENGES: Record<
  OlevelErrorGenomeId,
  OlevelGenerativeRepairChallenge
> = {
  'EG-OB-01': {
    errorGenomeId: 'EG-OB-01',
    dossierId: 'ob7-d1',
    title: 'Own-Words Paraphrase Repair (Zero Verbatim Lifting)',
    scenarioPrompt:
      'Source passage: "The caretaker remained fiercely reluctant to abandon the collapsing pier." Rewrite the lifted candidate reply completely in fresh own words.',
    flawedDraftLine:
      'The caretaker was fiercely reluctant to abandon the collapsing pier after sunset.',
    forgeSpec: {
      scenarioContext:
        'Replace the lifted phrase "fiercely reluctant to abandon the collapsing pier" with fresh own-words verbs and nouns.',
      flawedDraftLine:
        'The caretaker was fiercely reluctant to abandon the collapsing pier after sunset.',
      requiredConcepts: ['hesitated', 'leave', 'crumbling'],
      forbiddenTraps: ['fiercely reluctant', 'collapsing pier'],
      modelUpgradeLine:
        'The watchman hesitated to leave the crumbling jetty behind even as dusk settled over the harbour.',
      coachingTip:
        'Drop "reluctant" and "collapsing pier"; rebuild around fresh actions like "hesitated to leave" and "crumbling jetty".',
    },
  },
  'EG-OB-02': {
    errorGenomeId: 'EG-OB-02',
    dossierId: 'ob7-d4',
    title: 'Summary Continuous Prose & Compression Repair (<=150w)',
    scenarioPrompt:
      'Convert this wordy bulleted summary note into one tight, continuous own-words summary sentence combining two points (shade cooling + lower power bills).',
    flawedDraftLine:
      '- In addition to that, trees cool streets. - Also, homes pay less for electricity.',
    forgeSpec: {
      scenarioContext:
        'Eliminate bullet dashes and wordy filler ("in addition to that"); combine cooling shade and lower electricity costs into continuous prose.',
      flawedDraftLine:
        '- In addition to that, trees cool streets. - Also, homes pay less for electricity.',
      requiredConcepts: ['shade', 'streets', 'electricity'],
      forbiddenTraps: ['in addition to that', '- '],
      modelUpgradeLine:
        'Beyond casting cooling shade across baking streets, mature roadside trees steadily reduce household electricity costs during peak summer months.',
      coachingTip:
        'Open with a crisp 1-word pivot like "Beyond" and merge both points into one fluent sentence without bullets.',
    },
  },
  'EG-OB-03': {
    errorGenomeId: 'EG-OB-03',
    dossierId: 'ob7-d2',
    title: 'Writer’s Effects Connotation & Reader-Impact Zoom',
    scenarioPrompt:
      'Source phrase: "the lantern strangled the shadows." Upgrade this feature-spotting comment into literal meaning + connotation + emotional effect.',
    flawedDraftLine:
      'The writer uses personification in "strangled" which creates a vivid picture in the reader’s mind.',
    forgeSpec: {
      scenarioContext:
        'Remove the empty cliché "vivid picture" and unpack the suffocating/violent connotation of "strangled" plus its tense atmosphere.',
      flawedDraftLine:
        'The writer uses personification in "strangled" which creates a vivid picture in the reader’s mind.',
      requiredConcepts: ['strangled', 'suffocat', 'tension'],
      forbiddenTraps: ['vivid picture', 'reader’s mind', "reader's mind"],
      modelUpgradeLine:
        'The verb "strangled" connotes violent suffocation, implying that even light feels aggressive and leaving the reader gripped by claustrophobic tension.',
      coachingTip:
        'Quote the exact word ("strangled"), name its precise connotation ("suffocation"), and specify the emotional effect ("tension").',
    },
  },
  'EG-OB-04': {
    errorGenomeId: 'EG-OB-04',
    dossierId: 'ob7-d7',
    title: 'Descriptive Sensory Framing (Zero Action-Plot Drift)',
    scenarioPrompt:
      'Task: Describe a school courtyard before a monsoon downpour. Freeze time in concrete visual and atmospheric detail instead of narrating an action plot.',
    flawedDraftLine:
      'First I walked into the courtyard, then suddenly a boy tripped and everyone started shouting.',
    forgeSpec: {
      scenarioContext:
        'Cut the sequential plot verbs ("first I walked", "then suddenly") and build a frozen sensory image of slate clouds, humid stillness, and chalk dust.',
      flawedDraftLine:
        'First I walked into the courtyard, then suddenly a boy tripped and everyone started shouting.',
      requiredConcepts: ['clouds', 'stillness', 'dust'],
      forbiddenTraps: ['first i walked', 'then suddenly'],
      modelUpgradeLine:
        'Heavy slate clouds press low above the empty veranda, while a humid stillness holds stray chalk dust suspended along the brick steps.',
      coachingTip:
        'Keep the camera completely still: focus on light, air, and surface texture rather than "First... then suddenly".',
    },
  },
  'EG-OB-05': {
    errorGenomeId: 'EG-OB-05',
    dossierId: 'ob7-d5',
    title: 'Directed Writing Evaluative Counter-Argument Frame',
    scenarioPrompt:
      'Audience: School Governors. Replace this neutral fence-sitting sentence with a firm evaluative concession that exposes the hidden cost flaw in Text B.',
    flawedDraftLine:
      'Text A and Text B both have good points and bad points so either option works.',
    forgeSpec: {
      scenarioContext:
        'Drop neutral fence-sitting ("good points and bad points") and use a formal concession ("While" / "Although") to challenge Text B’s budget flaw.',
      flawedDraftLine:
        'Text A and Text B both have good points and bad points so either option works.',
      requiredConcepts: ['while', 'overlooks', 'cost'],
      forbiddenTraps: ['good points and bad points', 'either option works'],
      modelUpgradeLine:
        'While Text B highlights the immediate convenience of digital tablets, its proposal overlooks the recurring maintenance cost borne by families.',
      coachingTip:
        'Concede one modest merit with "While...", then pivot sharply to expose the practical flaw ("overlooks... cost").',
    },
  },
  'EG-OB-06': {
    errorGenomeId: 'EG-OB-06',
    dossierId: 'ob7-d9',
    title: 'Restrained Narrative Emotion (Zero Academy Clichés)',
    scenarioPrompt:
      'Upgrade this melodramatic cliché ending into a restrained physical gesture that earns genuine emotional weight.',
    flawedDraftLine:
      'The news hit me like a bolt from the blue and I cried rivers of tears.',
    forgeSpec: {
      scenarioContext:
        'Eliminate "bolt from the blue" and "rivers of tears"; show quiet shock through hands, silence, and a grounded everyday object.',
      flawedDraftLine:
        'The news hit me like a bolt from the blue and I cried rivers of tears.',
      requiredConcepts: ['folded', 'silence', 'trembled'],
      forbiddenTraps: ['bolt from the blue', 'rivers of tears'],
      modelUpgradeLine:
        'In the sudden silence of the hallway, I folded the letter twice before realizing how steadily my fingers trembled against the paper.',
      coachingTip:
        'Show emotion through one restrained physical action ("folded", "trembled") inside quiet space instead of memorized idioms.',
    },
  },
  'EG-OB-07': {
    errorGenomeId: 'EG-OB-07',
    dossierId: 'ob7-d10',
    title: 'Comma-Splice Surgery With Band 5 Semicolon Control',
    scenarioPrompt:
      'Repair this comma splice cleanly using a semicolon (;) or crisp subordinating contrast between the two independent clauses.',
    flawedDraftLine:
      'The invigilator checked the clock, nobody lifted a pen from the exam desk.',
    forgeSpec: {
      scenarioContext:
        'Replace the illegal bare comma splice with a deliberate semicolon (;) linking the two closely related clauses.',
      flawedDraftLine:
        'The invigilator checked the clock, nobody lifted a pen from the exam desk.',
      requiredConcepts: [';', 'clock', 'desk'],
      forbiddenTraps: ['clock, nobody'],
      modelUpgradeLine:
        'The invigilator glanced at the wall clock; across the silent hall, nobody lifted a pen from the exam desk.',
      coachingTip:
        'Place a semicolon (;) directly between the two complete clauses instead of joining them with a bare comma.',
    },
  },
  'EG-OB-08': {
    errorGenomeId: 'EG-OB-08',
    dossierId: 'ob7-d6',
    title: 'Colonial Petition & Pakistani L1 Calque Unlearning',
    scenarioPrompt:
      'Rewrite this formal letter opening in crisp modern Cambridge register without archaic petition formulas or L1 prepositions.',
    flawedDraftLine:
      'Respected Sir, I beg to state that students cannot cope up before giving the exam.',
    forgeSpec: {
      scenarioContext:
        'Remove "Respected Sir", "beg to state", "cope up", and "giving the exam"; write a courteous modern opening using "manage" and "sitting".',
      flawedDraftLine:
        'Respected Sir, I beg to state that students cannot cope up before giving the exam.',
      requiredConcepts: ['dear principal', 'manage', 'sitting'],
      forbiddenTraps: ['respected sir', 'beg to state', 'cope up', 'giving the exam'],
      modelUpgradeLine:
        'Dear Principal, I am writing to share practical steps that help Year 11 candidates manage workload calmly before sitting their final examinations.',
      coachingTip:
        'Open with "Dear Principal," use "manage" (or "cope with", never "cope up"), and write "sitting/taking" an exam.',
    },
  },
  'EG-OB-09': {
    errorGenomeId: 'EG-OB-09',
    dossierId: 'ob7-d3',
    title: 'Distinct 2-Mark Point Split (Zero Synonym Bundling)',
    scenarioPrompt:
      'A 2-mark Q1 item asks for two distinct reasons the coastal ferry closed. Split this bundled synonym answer into two genuinely separate causes (storm waves + damaged pier).',
    flawedDraftLine:
      'The ferry closed because the weather was terrible and the storm was very bad.',
    forgeSpec: {
      scenarioContext:
        'Replace repeated weather synonyms ("terrible", "very bad") with two distinct textual causes separated cleanly ("First...; second...").',
      flawedDraftLine:
        'The ferry closed because the weather was terrible and the storm was very bad.',
      requiredConcepts: ['first', 'second', 'pier'],
      forbiddenTraps: ['weather was terrible', 'very bad'],
      modelUpgradeLine:
        'First, surging coastal swells made docking hazardous; second, high tides fractured the timber pier support beams.',
      coachingTip:
        'Structure 2-mark replies with "First...; second..." and verify that Point 2 introduces a brand-new concrete cause.',
    },
  },
  'EG-OB-10': {
    errorGenomeId: 'EG-OB-10',
    dossierId: 'ob7-d11',
    title: 'Tense-Anchor Lock (Zero Past/Present Drift)',
    scenarioPrompt:
      'Lock every verb in this past-tense narrative / translation sentence consistently into the past tense without sliding back into present verbs.',
    flawedDraftLine:
      'Yesterday the headmaster entered the library and suddenly notices that every lamp flickers loudly.',
    forgeSpec: {
      scenarioContext:
        'Convert the stray present verbs ("notices", "flickers") cleanly into consistent past tense ("noticed", "flickered").',
      flawedDraftLine:
        'Yesterday the headmaster entered the library and suddenly notices that every lamp flickers loudly.',
      requiredConcepts: ['entered', 'noticed', 'flickered'],
      forbiddenTraps: ['notices', 'flickers'],
      modelUpgradeLine:
        'Yesterday the headmaster entered the quiet library and immediately noticed that two overhead lamps flickered above the reading tables.',
      coachingTip:
        'Audit every finite verb in the sentence so all actions stay anchored in past tense ("entered... noticed... flickered").',
    },
  },
  'EG-OB-11': {
    errorGenomeId: 'EG-OB-11',
    dossierId: 'ob7-d4',
    title: 'Objective Third-Person Précis & Mandatory Title Repair',
    scenarioPrompt:
      'Rewrite this opinion-injected FBISE/BISE précis line into strictly objective third-person prose with a crisp centered-style title prefix.',
    flawedDraftLine:
      'In my opinion, I strongly believe every citizen should save clean rainwater for the future.',
    forgeSpec: {
      scenarioContext:
        'Remove first-person judgment ("In my opinion", "I strongly believe") and include a crisp "Title:" line plus objective third-person phrasing.',
      flawedDraftLine:
        'In my opinion, I strongly believe every citizen should save clean rainwater for the future.',
      requiredConcepts: ['title:', 'rainwater', 'conserving'],
      forbiddenTraps: ['in my opinion', 'i strongly believe'],
      modelUpgradeLine:
        'Title: Urban Rainwater Conservation. Conserving seasonal rainwater safeguards municipal supplies and eases dry-month shortages across growing neighbourhoods.',
      coachingTip:
        'Begin with a crisp "Title:" (3–7 words) and rewrite in neutral third person with zero "I" or "my opinion".',
    },
  },
  'EG-OB-12': {
    errorGenomeId: 'EG-OB-12',
    dossierId: 'ob7-d12',
    title: 'Oral Endorsement 3-Move Expansion (Claim -> Example -> Concession)',
    scenarioPrompt:
      'Expand this flat 1-sentence IGCSE Oral Endorsement reply into a natural 3-move spoken response (clear stance + local example + balanced concession).',
    flawedDraftLine:
      'Yes, school libraries are very good for students and that is all.',
    forgeSpec: {
      scenarioContext:
        'Drop "that is all" and expand into Stance -> Concrete School Example -> Balanced Concession ("although" / "however").',
      flawedDraftLine:
        'Yes, school libraries are very good for students and that is all.',
      requiredConcepts: ['libraries', 'example', 'although'],
      forbiddenTraps: ['that is all', 'very good for students'],
      modelUpgradeLine:
        'School libraries remain essential for independent research; for example, quiet archive access helped our class verify history sources, although digital catalogues still need updating.',
      coachingTip:
        'Build three spoken beats: clear stance, concrete "for example" evidence, and a balanced "although" concession.',
    },
  },
};

export function buildOlevelGenerativeRecallChallenge(
  genomeId: OlevelErrorGenomeId
): OlevelGenerativeRepairChallenge {
  return (
    OLEVEL_GENERATIVE_REPAIR_CHALLENGES[genomeId] ??
    OLEVEL_GENERATIVE_REPAIR_CHALLENGES['EG-OB-01']
  );
}

export function evaluateOlevelGenerativeRecallRewrite(
  genomeId: OlevelErrorGenomeId,
  draft: string
): OlevelDossierForgeEvaluation {
  const challenge = buildOlevelGenerativeRecallChallenge(genomeId);
  const normDraft = normalizeForMatch(draft);
  const normFlawed = normalizeForMatch(challenge.flawedDraftLine);

  if (normDraft.length > 0 && normDraft === normFlawed) {
    return {
      passed: false,
      matchedConcepts: [],
      missingConcepts: [...challenge.forgeSpec.requiredConcepts],
      forbiddenTrapHits: [...challenge.forgeSpec.forbiddenTraps],
      feedback:
        'You copied the flawed sentence verbatim — actively rewrite it using the examiner fix rule before advancing.',
    };
  }

  return evaluateOlevelDossierForgeAttempt(challenge.forgeSpec, draft);
}
