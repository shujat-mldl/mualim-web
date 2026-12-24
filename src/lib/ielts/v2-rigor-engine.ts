import type {
  IeltsBlindCalibrationEvaluation,
  IeltsBlindCalibrationVerdict,
  IeltsBlindExaminerAnchor,
  IeltsEnduranceFatigueTelemetry,
  IeltsMockFormId,
  IeltsPart3DiscourseMoveId,
  IeltsPart3ExaminerFollowUp,
  IeltsPart3ExaminerState,
  IeltsPart3ExaminerTurnDelta,
  IeltsWritingRedlineChallenge,
  IeltsWritingRedlineEvaluation,
} from '../../types/ielts.ts';

/**
 * Pure, deterministic (<2ms), client-safe IELTS v2.0 Depth Parity Engine
 * (Wave DEPTH-5):
 * - Mechanism A: Writing Band 6.0 -> 8.0 Redline Surgery (6 challenges)
 * - Mechanism B: Blind IELTS Examiner Calibration Lab (4 anchors: 5.5, 6.5, 7.5, 8.0)
 * - Mechanism C: Live Adaptive Speaking Part-3 Socratic Examiner State Machine
 * - Mechanism D: Form A vs. Form B Zero-Overlap Mock Overrides & Early-vs-Late
 *                Cognitive Fatigue Telemetry
 */

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function roundHalfBand(v: number): number {
  return Math.round(clamp(v, 4.0, 9.0) * 2) / 2;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/* ============================================================================
 * Mechanism A — IELTS Writing Band 6.0 -> 8.0 Redline Surgery (6 Challenges)
 * ========================================================================== */

export const IELTS_WRITING_REDLINE_CHALLENGES: readonly [
  IeltsWritingRedlineChallenge,
  ...IeltsWritingRedlineChallenge[],
] = [
  {
    id: 'redline-acad-t1-renewables',
    taskKind: 'academic_task1',
    badgeLabel: 'Academic Task 1 · Data Overview',
    title: 'Excise Raw Data Dumping & Add Macro Overview (Renewables Chart)',
    taskQuestion:
      'Summarize the main changes in electricity generation from solar, wind, and coal across 2010–2025.',
    flawedBand6Text:
      'In this modern era of globalization, electricity is very important for everyone. Firstly, in 2010 coal was 62% and solar was 4% and wind was 8%. Moreover, in 2015 coal was 51% and solar was 11% and wind was 16%. Furthermore, in 2020 coal was 38% and solar was 21% and wind was 25%. Additionally, in 2025 coal was 28% and solar was 34% and wind was 38%. In a nutshell, coal definitely vanished completely and 100% of countries will only use solar.',
    embeddedDefectPatterns: [
      {
        id: 'cliche_modern_era',
        label: 'Memorized Essay Cliché',
        snippet: 'modern era of globalization',
      },
      {
        id: 'cliche_nutshell',
        label: 'Formulaic Closing Cliché',
        snippet: 'in a nutshell',
      },
      {
        id: 'unhedged_absolute',
        label: 'Data Hallucination / Absolute',
        snippet: '100% of countries',
      },
      {
        id: 'mechanical_stack',
        label: 'Mechanical Linker Stack',
        snippet: 'moreover',
      },
    ],
    requiredCoreConcepts: ['solar', 'wind', 'coal', '2010', '2025'],
    minTargetWords: 70,
    modelBand8Text:
      'The chart compares shifts in electricity generation from solar, wind, and coal between 2010 and 2025. Overall, renewable sources expanded rapidly to overtake coal, which experienced a sustained decline over the fifteen-year period. In 2010, coal accounted for 62% of output, whereas wind and solar together supplied only 12%. By 2025, however, coal’s share had more than halved to 28%, while wind reached 38% and solar climbed more than eightfold to 34%. Although fossil generation remained substantial in the first decade, clean energy gradually became the dominant supply mix.',
  },
  {
    id: 'redline-gt-t1-housing-letter',
    taskKind: 'gt_task1',
    badgeLabel: 'General Training Task 1 · Semi-Formal Letter',
    title: 'Fix Tone Register Mismatch & Deferential Calques (Landlord Letter)',
    taskQuestion:
      'Write a semi-formal letter to your landlord reporting a persistent heating fault, explaining its impact, and requesting a repair schedule.',
    flawedBand6Text:
      'Respected Sir, kindly do the needful as soon as possible because I am sorry to bother you. Hey buddy, the heater in Flat 4B is totally broken and it is super freezing every single night. Moreover, my children are 100% guaranteed to get pneumonia immediately. Furthermore, you must fix it right now or I will definitely sue you. In a nutshell, kindly revert back today.',
    embeddedDefectPatterns: [
      {
        id: 'deferential_sir',
        label: 'Outdated Honorific / Calque',
        snippet: 'kindly do the needful',
      },
      {
        id: 'slang_clash',
        label: 'Informal Register Clash',
        snippet: 'hey buddy',
      },
      {
        id: 'cliche_nutshell',
        label: 'Cliché Closer',
        snippet: 'in a nutshell',
      },
      {
        id: 'unhedged_absolute',
        label: 'Sweeping Exaggeration',
        snippet: '100% guaranteed',
      },
    ],
    requiredCoreConcepts: ['heating', 'flat', 'repair', 'schedule', 'night'],
    minTargetWords: 70,
    modelBand8Text:
      'Dear Mr. Thompson, I am writing to report a persistent fault with the central heating system in Flat 4B, which stopped producing warm air on Tuesday evening. Because indoor temperatures drop sharply overnight, this issue has made sleeping and working from home increasingly difficult for our family. Could you please arrange for a qualified engineer to inspect the boiler and confirm a repair schedule by Thursday afternoon? I am flexible between 9:00 a.m. and 1:00 p.m. to provide access, and I would appreciate an update once a visit is booked. Kind regards, Tariq.',
  },
  {
    id: 'redline-t2-remote-work',
    taskKind: 'task2_essay',
    badgeLabel: 'Task 2 · Opinion & Trade-Offs',
    title: 'Strip Coaching Clichés & Hedge Claims (Remote Work Essay)',
    taskQuestion:
      'To what extent do the benefits of remote work outweigh the drawbacks for urban economies?',
    flawedBand6Text:
      'In this modern era of globalization, every coin has two sides when people embark on a journey of remote work. Firstly, employees save commute time. Moreover, offices stay empty. Furthermore, restaurants lose customers. Additionally, 100% of office towers will definitely collapse into ghost towns next year. In a nutshell, remote work has both good and bad sides.',
    embeddedDefectPatterns: [
      {
        id: 'cliche_modern_era',
        label: 'Memorized Opener',
        snippet: 'modern era of globalization',
      },
      {
        id: 'cliche_coin',
        label: 'Canned Idiom',
        snippet: 'every coin has two sides',
      },
      {
        id: 'cliche_journey',
        label: 'Cliché Metaphor',
        snippet: 'embark on a journey',
      },
      {
        id: 'unhedged_absolute',
        label: 'Sweeping Absolute',
        snippet: '100% of office towers',
      },
    ],
    requiredCoreConcepts: ['remote', 'commute', 'urban', 'office', 'hybrid'],
    minTargetWords: 80,
    modelBand8Text:
      'Widespread remote work offers substantial productivity gains for employees, yet its long-term impact on urban economies depends on how cities adapt downtown districts. By eliminating daily commuting, distributed arrangements tend to lower household transport costs and expand access to skilled roles outside major capitals. Conversely, declining weekday footfall can strain central transit networks and small hospitality businesses that rely on office workers. On balance, I believe the advantages outweigh the drawbacks provided municipalities encourage hybrid schedules and repurpose underused office stock into mixed-use housing.',
  },
  {
    id: 'redline-t2-ai-education',
    taskKind: 'task2_essay',
    badgeLabel: 'Task 2 · Discussion Essay',
    title: 'Replace Mechanical Linkers With Causal Mechanisms (AI in Schools)',
    taskQuestion:
      'Some believe generative AI tutors should replace standard homework, while others warn this erodes critical thinking. Discuss both views and give your opinion.',
    flawedBand6Text:
      'From the dawn of civilization, education has been a burning issue and every coin has two sides. Firstly, AI gives instant answers. Moreover, students become lazy. Furthermore, teachers have less work. Additionally, 100% of youths will definitely stop thinking forever. In a nutshell, AI should be used carefully.',
    embeddedDefectPatterns: [
      {
        id: 'cliche_dawn',
        label: 'Memorized Historical Hook',
        snippet: 'dawn of civilization',
      },
      {
        id: 'cliche_coin',
        label: 'Canned Idiom',
        snippet: 'every coin has two sides',
      },
      {
        id: 'unhedged_absolute',
        label: 'Sweeping Absolute',
        snippet: '100% of youths',
      },
      {
        id: 'cliche_nutshell',
        label: 'Cliché Closer',
        snippet: 'in a nutshell',
      },
    ],
    requiredCoreConcepts: ['tutor', 'homework', 'critical', 'thinking', 'feedback'],
    minTargetWords: 80,
    modelBand8Text:
      'Automated tutoring software can personalize practice at scale, yet unguided reliance on generated answers risks weakening students’ independent reasoning. Proponents point out that adaptive feedback helps learners in crowded classrooms identify grammar or calculation gaps immediately rather than waiting days for marked scripts. Critics rightly caution, however, that outsourcing essay drafting can erode critical thinking when students skip the struggle of structuring arguments themselves. In my view, schools should deploy AI tutors strictly for diagnostic feedback while keeping core homework and oral defense assessments human-evaluated.',
  },
  {
    id: 'redline-t2-urban-transit',
    taskKind: 'task2_essay',
    badgeLabel: 'Task 2 · Problem / Solution',
    title: 'Upgrade Vague Generalities to Hedged Policy Analysis (Congestion)',
    taskQuestion:
      'What are the primary causes of metropolitan traffic congestion, and what measures are most effective in reducing it?',
    flawedBand6Text:
      'In this modern era of globalization, traffic is a very big problem everywhere. Firstly, people buy many cars. Moreover, roads are small. Furthermore, buses are bad. Additionally, governments must ban 100% of cars immediately because every coin has two sides. In a nutshell, congestion is awful.',
    embeddedDefectPatterns: [
      {
        id: 'cliche_modern_era',
        label: 'Memorized Opener',
        snippet: 'modern era of globalization',
      },
      {
        id: 'cliche_coin',
        label: 'Canned Idiom',
        snippet: 'every coin has two sides',
      },
      {
        id: 'unhedged_absolute',
        label: 'Unrealistic Absolute',
        snippet: '100% of cars',
      },
      {
        id: 'cliche_nutshell',
        label: 'Formulaic Closer',
        snippet: 'in a nutshell',
      },
    ],
    requiredCoreConcepts: ['congestion', 'transit', 'pricing', 'commuter', 'urban'],
    minTargetWords: 80,
    modelBand8Text:
      'Severe traffic congestion in fast-growing metropolitan areas stems primarily from fragmented public transit and low-density suburban expansion that leaves commuters dependent on private cars. When bus corridors lack dedicated lanes, unpredictable travel times tend to push middle-income households toward personal vehicles, compounding peak-hour gridlock. Rather than imposing abrupt blanket bans, municipal authorities can curb congestion more effectively by pairing congestion pricing in central zones with frequent rapid-transit lines. In high-density cities where toll revenue funds reliable feeder buses, commuter car journeys typically decline without hurting local commerce.',
  },
  {
    id: 'redline-t2-public-health-sugar',
    taskKind: 'task2_essay',
    badgeLabel: 'Task 2 · Agree / Disagree',
    title: 'Convert One-Sided Sweeps Into Balanced Concession (Health Tax)',
    taskQuestion:
      'Governments should tax ultra-processed foods heavily to fund public healthcare. To what extent do you agree or disagree?',
    flawedBand6Text:
      'From the dawn of civilization, health is wealth and every coin has two sides. Firstly, junk food makes people sick. Moreover, hospitals are full. Furthermore, taxing sugar will 100% cure diabetes completely in one year. Additionally, people will embark on a journey to healthy eating. In a nutshell, I agree totally.',
    embeddedDefectPatterns: [
      {
        id: 'cliche_dawn',
        label: 'Memorized Hook',
        snippet: 'dawn of civilization',
      },
      {
        id: 'cliche_coin',
        label: 'Canned Idiom',
        snippet: 'every coin has two sides',
      },
      {
        id: 'cliche_journey',
        label: 'Cliché Metaphor',
        snippet: 'embark on a journey',
      },
      {
        id: 'unhedged_absolute',
        label: 'Unhedged Claim',
        snippet: '100% cure',
      },
    ],
    requiredCoreConcepts: ['tax', 'processed', 'healthcare', 'low-income', 'nutrition'],
    minTargetWords: 80,
    modelBand8Text:
      'I largely agree that targeted levies on ultra-processed foods can help curb diet-related illness and bolster public healthcare budgets, provided the revenue also subsidizes affordable fresh produce. High sugar and sodium levels tend to accelerate obesity and type-2 diabetes, placing preventable pressure on national clinics; tiered excise duties often prompt manufacturers to reformulate recipes voluntarily. Critics validly note that consumption taxes can fall disproportionately on low-income households if healthier staples remain costly. Pairing modest surcharges with nutrition subsidies and transparent front-of-pack labeling therefore offers a fairer, more durable public health intervention.',
  },
];

const ACADEMIC_HEDGING_RE =
  /\b(?:tend(?:s)?\s+to|can\s+(?:cut|lower|help|curb|personalize|accelerate|erode|strain|contribute)|often|typically|likely|may|provided\s+that?|in\s+high-density|gradually|largely|modest|generally|although|whereas|however|conversely)\b/i;

const OVERVIEW_OR_POSITION_RE =
  /\b(?:overall,|in\s+my\s+view|i\s+(?:largely\s+)?agree|on\s+balance|could\s+you\s+please|i\s+am\s+writing\s+to|depends\s+on|more\s+effectively|should\s+deploy|therefore\s+offers)\b/i;

const EXTRA_FATAL_CLICHES_RE =
  /\b(?:in\s+this\s+modern\s+era|every\s+coin\s+has\s+two\s+sides|in\s+a\s+nutshell|from\s+the\s+dawn\s+of\s+civilization|embark\s+on\s+a\s+journey|kindly\s+do\s+the\s+needful|100%\s+(?:of|guaranteed|cure))\b/gi;

export function evaluateIeltsWritingRedlineSurgery(params: {
  challengeId: string;
  editedText: string;
}): IeltsWritingRedlineEvaluation {
  const challenge =
    IELTS_WRITING_REDLINE_CHALLENGES.find((c) => c.id === params.challengeId) ??
    IELTS_WRITING_REDLINE_CHALLENGES[0];
  const clean = params.editedText.trim();
  const lower = clean.toLowerCase();
  const words = countWords(clean);

  const remainingFatalDefects: string[] = [];
  for (const defect of challenge.embeddedDefectPatterns) {
    if (lower.includes(defect.snippet.toLowerCase())) {
      remainingFatalDefects.push(`${defect.label} ("${defect.snippet}")`);
    }
  }

  // Catch any re-introduced global cliché not listed explicitly
  EXTRA_FATAL_CLICHES_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = EXTRA_FATAL_CLICHES_RE.exec(clean)) !== null) {
    const matchedText = m[0] ?? '';
    const matchedLower = matchedText.toLowerCase();
    const label = `Formulaic cliché ("${matchedText}")`;
    if (
      matchedLower &&
      !remainingFatalDefects.some((d) => d.toLowerCase().includes(matchedLower))
    ) {
      remainingFatalDefects.push(label);
    }
  }

  const totalDefectCount = challenge.embeddedDefectPatterns.length;
  const matchedEmbeddedStillPresent = challenge.embeddedDefectPatterns.filter(
    (d) => lower.includes(d.snippet.toLowerCase())
  ).length;
  const excisedDefectCount = Math.max(
    0,
    totalDefectCount - matchedEmbeddedStillPresent
  );

  const matchedCore = challenge.requiredCoreConcepts.filter((c) =>
    lower.includes(c.toLowerCase().slice(0, Math.min(5, c.length)))
  ).length;
  const preservedCoreConceptRatio =
    challenge.requiredCoreConcepts.length > 0
      ? matchedCore / challenge.requiredCoreConcepts.length
      : 1;

  const hedgingDetected = ACADEMIC_HEDGING_RE.test(clean);
  const overviewOrPositionDetected = OVERVIEW_OR_POSITION_RE.test(clean);

  let rawBand = 5.5;
  rawBand += (excisedDefectCount / Math.max(1, totalDefectCount)) * 1.4;
  rawBand += preservedCoreConceptRatio * 0.65;
  if (hedgingDetected) rawBand += 0.45;
  if (overviewOrPositionDetected) rawBand += 0.35;
  if (words >= challenge.minTargetWords) rawBand += 0.2;

  if (remainingFatalDefects.length > 0) {
    rawBand = Math.min(rawBand, 6.0);
  }
  if (words < Math.round(challenge.minTargetWords * 0.65)) {
    rawBand = Math.min(rawBand, 5.5);
  }
  if (preservedCoreConceptRatio < 0.6) {
    rawBand = Math.min(rawBand, 6.0);
  }

  const estimatedBand = roundHalfBand(rawBand);
  const passed =
    estimatedBand >= 7.5 &&
    remainingFatalDefects.length === 0 &&
    preservedCoreConceptRatio >= 0.6 &&
    words >= Math.round(challenge.minTargetWords * 0.75);

  const upgradeTips: string[] = [];
  if (remainingFatalDefects.length > 0) {
    upgradeTips.push(
      `Excise remaining Band 6.0 defect(s): ${remainingFatalDefects.slice(0, 2).join('; ')}.`
    );
  }
  if (!hedgingDetected) {
    upgradeTips.push(
      'Add measured academic hedging ("tend to", "can contribute to", "whereas", "provided that") to replace sweeping absolutes.'
    );
  }
  if (!overviewOrPositionDetected) {
    upgradeTips.push(
      challenge.taskKind === 'academic_task1'
        ? 'Insert a crisp "Overall," macro-trend overview summarizing major risers and fallers.'
        : 'Declare a clear position or polite action request directly.'
    );
  }
  if (words < challenge.minTargetWords) {
    upgradeTips.push(
      `Expand to at least ${challenge.minTargetWords} words (currently ${words}) while preserving every key concept.`
    );
  }
  if (upgradeTips.length === 0) {
    upgradeTips.push(
      'Clean Band 7.5–8.0 redline transformation — zero memorized clichés and sharp academic hedging.'
    );
  }

  return {
    challengeId: challenge.id,
    estimatedBand,
    passed,
    wordCount: words,
    remainingFatalDefects,
    excisedDefectCount,
    totalDefectCount,
    preservedCoreConceptRatio:
      Math.round(preservedCoreConceptRatio * 100) / 100,
    hedgingDetected,
    overviewOrPositionDetected,
    upgradeTips: upgradeTips.slice(0, 3),
  };
}

/* ============================================================================
 * Mechanism B — Blind IELTS Examiner Calibration Lab (4 Anchors: 5.5..8.0)
 * ========================================================================== */

export const IELTS_BLIND_EXAMINER_ANCHORS: readonly [
  IeltsBlindExaminerAnchor,
  ...IeltsBlindExaminerAnchor[],
] = [
  {
    id: 'anchor-band-55-cliche',
    paperKind: 'writing_task2',
    title: 'Specimen A — Urban University Fees (Task 2 Excerpt)',
    taskQuestion:
      'Should university tuition be free for all students regardless of family income?',
    specimenText:
      'In this modern era of globalization, education is very important for every country and every coin has two sides. Firstly, poor students cannot pay high fee so government should pay everything. Moreover, rich people also pay tax so they want free degree. Furthermore, 100% of students will become doctors and engineers if fee is zero. In a nutshell, free university is good and bad.',
    officialBand: 5.5,
    criterionBands: { TR: 5.0, CC: 5.5, LR: 5.5, GRA: 5.5 },
    examinerRationale:
      'Relies on memorized hooks ("modern era", "every coin has two sides", "in a nutshell"), front-loaded mechanical linkers, sweeping unhedged claims ("100%"), and no clear personal position.',
  },
  {
    id: 'anchor-band-65-competent',
    paperKind: 'writing_task2',
    title: 'Specimen B — Public Libraries vs. Digital Archives (Task 2 Excerpt)',
    taskQuestion:
      'Are physical public libraries still worth funding when most books are available online?',
    specimenText:
      'Although digital books are cheaper to store, I believe public libraries still deserve steady municipal funding. First, many low-income students rely on quiet library tables and shared computers to complete assignments without distraction. However, libraries do cost a lot to maintain and some branches have fewer visitors than before. Even so, turning libraries into community learning hubs makes them useful for both children and retired residents.',
    officialBand: 6.5,
    criterionBands: { TR: 7.0, CC: 6.5, LR: 6.5, GRA: 6.5 },
    examinerRationale:
      'Clear position and relevant examples with solid paragraph flow, but lexical range remains fairly everyday ("a lot", "useful") and complex clause variety is moderate rather than consistently precise.',
  },
  {
    id: 'anchor-band-75-strong',
    paperKind: 'speaking_part3',
    title: 'Specimen C — Automation & Youth Employment (Speaking Part 3)',
    taskQuestion:
      'How might workplace automation alter the skills secondary schools emphasize over the next decade?',
    specimenText:
      'Looking at the labor market as a whole, routine clerical tasks are being automated far more quickly than roles requiring interpersonal judgment or cross-disciplinary problem solving. Consequently, secondary curricula will likely shift away from rote memorization toward data literacy, collaborative project work, and ethical evaluation of automated outputs. That said, foundational numeracy and clear writing remain indispensable, because students cannot audit software recommendations unless they understand the underlying logic themselves.',
    officialBand: 7.5,
    criterionBands: { FC: 7.5, LR: 7.5, GRA: 7.5, P: 7.5 },
    examinerRationale:
      'Sustains abstract societal zoom-out, precise natural collocations ("interpersonal judgment", "rote memorization", "audit software recommendations"), and balanced concession ("That said...").',
  },
  {
    id: 'anchor-band-80-benchmark',
    paperKind: 'writing_task2',
    title: 'Specimen D — Congestion Pricing & Transit Equity (Task 2 Excerpt)',
    taskQuestion:
      'Is congestion pricing the fairest method to cut emissions in megacities?',
    specimenText:
      'Congestion pricing is rarely the fairest standalone instrument for curbing urban emissions, yet it becomes both equitable and highly effective when paired with ring-fenced public transit investment. Flat road tolls inevitably burden lower-wage shift workers who lack viable rail links, making unaccompanied charges socially regressive. Conversely, cities that reinvest toll receipts into frequent feeder buses and off-peak exemptions tend to slash peak-hour particulates while broadening mobility for car-free households. Fairness therefore hinges not on the fee itself, but on whether affordable alternatives precede enforcement.',
    officialBand: 8.0,
    criterionBands: { TR: 8.0, CC: 8.0, LR: 8.0, GRA: 8.0 },
    examinerRationale:
      'Nuanced, fully qualified thesis ("hinges not on... but on"), effortless cohesion without mechanical linkers, idiomatic academic precision ("ring-fenced", "socially regressive", "slash peak-hour particulates"), and error-free complex syntax.',
  },
];

export function evaluateIeltsBlindCalibration(params: {
  anchorId: string;
  studentEstimatedBand: number;
}): IeltsBlindCalibrationEvaluation {
  const anchor =
    IELTS_BLIND_EXAMINER_ANCHORS.find((a) => a.id === params.anchorId) ??
    IELTS_BLIND_EXAMINER_ANCHORS[0];
  const studentEstimatedBand = roundHalfBand(params.studentEstimatedBand);
  const bandDelta =
    Math.round((studentEstimatedBand - anchor.officialBand) * 10) / 10;
  const absDelta = Math.abs(bandDelta);

  let verdict: IeltsBlindCalibrationVerdict;
  let coachingNote: string;

  if (absDelta === 0) {
    verdict = 'exact_match';
    coachingNote = `Exact Examiner Calibration (Band ${anchor.officialBand.toFixed(1)}) — your self-grading radar matches official IELTS descriptors.`;
  } else if (absDelta <= 0.5) {
    verdict = 'calibrated_within_half_band';
    coachingNote = `Well-Calibrated (within 0.5 band of official Band ${anchor.officialBand.toFixed(1)}). Review the criterion split below to sharpen precision.`;
  } else if (bandDelta > 0.5) {
    verdict = 'over_lenient';
    coachingNote = `Over-Lenient by +${bandDelta.toFixed(1)} bands — official examiners penalize memorized clichés, vague positions, and mechanical linkers strictly.`;
  } else {
    verdict = 'over_strict';
    coachingNote = `Over-Strict by ${bandDelta.toFixed(1)} bands — notice how natural precision and clear argument progression earn Band ${anchor.officialBand.toFixed(1)} without forced big words.`;
  }

  return {
    anchorId: anchor.id,
    studentEstimatedBand,
    officialBand: anchor.officialBand,
    bandDelta,
    verdict,
    calibrated: absDelta <= 0.5,
    criterionBands: anchor.criterionBands,
    examinerRationale: anchor.examinerRationale,
    coachingNote,
  };
}

/* ============================================================================
 * Mechanism C — Live Adaptive Speaking Part-3 Socratic Examiner State Machine
 * ========================================================================== */

const PART3_PERSONAL_ANECDOTE_RE =
  /\b(?:my\s+(?:cousin|brother|sister|uncle|aunt|father|mother|friend|neighbor|neighbour|house|family\s+bought)|last\s+week\s+i\s+(?:went|bought)|in\s+my\s+own\s+house)\b/i;

const PART3_SOCIETAL_ZOOM_RE =
  /\b(?:society|societal|governments?|municipal|policy|policies|regulations?|generations?|workforce|economies|economy|public|communities|citizens|industries|structural|broadly|in\s+general|urban\s+populations?|younger\s+workers?|older\s+generations?|nationwide|across\s+countries)\b/i;

const PART3_CAUSAL_COMPARISON_RE =
  /\b(?:because|consequently|therefore|leads?\s+to|drives?|results?\s+in|stems?\s+from|compared\s+(?:to|with)|whereas|in\s+contrast|unlike|rather\s+than|more\s+quickly\s+than|less\s+likely\s+to|mechanism|incentiv(?:e|es|ize))\b/i;

const PART3_CONCESSION_FUTURE_RE =
  /\b(?:although|even\s+though|that\s+said|admittedly|on\s+the\s+other\s+hand|however|critics\s+argue|backfire|downside|trade-?off|long-?term|over\s+the\s+next\s+decade|in\s+the\s+future|provided\s+that|unless|balance)\b/i;

const PART3_CANNED_IDIOM_PATTERNS: readonly RegExp[] = [
  /\bevery\s+coin\s+has\s+two\s+sides\b/gi,
  /\bat\s+the\s+end\s+of\s+the\s+day\b/gi,
  /\bin\s+a\s+nutshell\b/gi,
  /\bin\s+this\s+modern\s+era\b/gi,
  /\bfrom\s+the\s+dawn\s+of\s+civilization\b/gi,
];

const PART3_ONE_SIDED_ABSOLUTE_RE =
  /\b(?:100%|always\s+(?:bad|good|true|works)|never\s+(?:works|helps)|everyone\s+must|totally\s+impossible|zero\s+downsides)\b/i;

export function createInitialPart3ExaminerState(): IeltsPart3ExaminerState {
  return {
    unlockedMoves: [],
    turnCount: 0,
    personalDriftCount: 0,
    cannedIdiomCount: 0,
    saturatedBand8Ready: false,
    trajectory: [],
  };
}

export function advanceIeltsPart3ExaminerState(params: {
  prevState: IeltsPart3ExaminerState;
  candidateTranscript: string;
  durationSec?: number;
}): {
  nextState: IeltsPart3ExaminerState;
  delta: IeltsPart3ExaminerTurnDelta;
} {
  const clean = params.candidateTranscript.trim();
  const turnIndex = params.prevState.turnCount + 1;

  const cannedIdiomsFlagged: string[] = [];
  for (const re of PART3_CANNED_IDIOM_PATTERNS) {
    re.lastIndex = 0;
    const match = re.exec(clean);
    if (match?.[0]) cannedIdiomsFlagged.push(match[0]);
  }

  const hasSocietalZoom = PART3_SOCIETAL_ZOOM_RE.test(clean);
  const personalAnecdoteDrift =
    PART3_PERSONAL_ANECDOTE_RE.test(clean) && !hasSocietalZoom;
  const oneSidedAbsoluteFlagged =
    PART3_ONE_SIDED_ABSOLUTE_RE.test(clean) &&
    !PART3_CONCESSION_FUTURE_RE.test(clean);

  const unlockedSet = new Set<IeltsPart3DiscourseMoveId>(
    params.prevState.unlockedMoves
  );
  const newlyUnlockedMoves: IeltsPart3DiscourseMoveId[] = [];
  const wordCount = countWords(clean);

  if (wordCount >= 14 && cannedIdiomsFlagged.length === 0) {
    if (
      hasSocietalZoom &&
      !personalAnecdoteDrift &&
      !unlockedSet.has('SOCIETAL_GENERALIZATION')
    ) {
      unlockedSet.add('SOCIETAL_GENERALIZATION');
      newlyUnlockedMoves.push('SOCIETAL_GENERALIZATION');
    }
    if (
      PART3_CAUSAL_COMPARISON_RE.test(clean) &&
      !unlockedSet.has('CAUSAL_MECHANISM_OR_COMPARISON')
    ) {
      unlockedSet.add('CAUSAL_MECHANISM_OR_COMPARISON');
      newlyUnlockedMoves.push('CAUSAL_MECHANISM_OR_COMPARISON');
    }
    if (
      PART3_CONCESSION_FUTURE_RE.test(clean) &&
      !oneSidedAbsoluteFlagged &&
      !unlockedSet.has('CONCESSION_OR_FUTURE_IMPLICATION')
    ) {
      unlockedSet.add('CONCESSION_OR_FUTURE_IMPLICATION');
      newlyUnlockedMoves.push('CONCESSION_OR_FUTURE_IMPLICATION');
    }
  }

  const unlockedMoves = Array.from(unlockedSet);
  const saturatedBand8Ready = unlockedMoves.length === 3;

  const delta: IeltsPart3ExaminerTurnDelta = {
    turnIndex,
    candidateExcerpt: clean.slice(0, 160),
    newlyUnlockedMoves,
    personalAnecdoteDrift,
    cannedIdiomsFlagged,
    oneSidedAbsoluteFlagged,
  };

  const nextState: IeltsPart3ExaminerState = {
    unlockedMoves,
    turnCount: turnIndex,
    personalDriftCount:
      params.prevState.personalDriftCount + (personalAnecdoteDrift ? 1 : 0),
    cannedIdiomCount:
      params.prevState.cannedIdiomCount + cannedIdiomsFlagged.length,
    saturatedBand8Ready,
    trajectory: [...params.prevState.trajectory, delta],
  };

  return { nextState, delta };
}

export function buildDeterministicPart3FollowUp(params: {
  state: IeltsPart3ExaminerState;
  lastDelta: IeltsPart3ExaminerTurnDelta;
  topicLabel?: string;
}): IeltsPart3ExaminerFollowUp {
  const { state, lastDelta } = params;

  if (state.saturatedBand8Ready) {
    return {
      examinerCue: '[Nods approvingly and closes Part-3 dossier]',
      examinerReply:
        'Thank you — you demonstrated abstract societal analysis, causal comparison, and balanced concession cleanly. That completes this Part 3 discussion at Band 8.0 discourse depth.',
      shouldWrapUp: true,
      targetMove: null,
    };
  }

  if (lastDelta.personalAnecdoteDrift) {
    return {
      examinerCue: '[Interrupts personal anecdote politely to lift register]',
      examinerReply:
        'That is an interesting personal example — stepping back to society as a whole, why do you think governments or institutions struggle to regulate that trend broadly?',
      shouldWrapUp: state.turnCount >= 4,
      targetMove: 'SOCIETAL_GENERALIZATION',
    };
  }

  if (lastDelta.cannedIdiomsFlagged.length > 0) {
    return {
      examinerCue: '[Probes past memorized phrase for authentic analysis]',
      examinerReply:
        'Setting aside general sayings, could you explain in your own words one specific economic or social trade-off that policymakers face here?',
      shouldWrapUp: state.turnCount >= 4,
      targetMove: 'CAUSAL_MECHANISM_OR_COMPARISON',
    };
  }

  if (lastDelta.oneSidedAbsoluteFlagged) {
    return {
      examinerCue: '[Introduces Socratic counter-argument]',
      examinerReply:
        'Some economists argue the opposite — under what conditions might that policy backfire or create unintended downsides over the next decade?',
      shouldWrapUp: state.turnCount >= 4,
      targetMove: 'CONCESSION_OR_FUTURE_IMPLICATION',
    };
  }

  if (!state.unlockedMoves.includes('SOCIETAL_GENERALIZATION')) {
    return {
      examinerCue: '[Steers toward macro societal zoom-out]',
      examinerReply:
        'Zooming out beyond individual choices, how does this shift affect wider communities and public infrastructure nationwide?',
      shouldWrapUp: state.turnCount >= 4,
      targetMove: 'SOCIETAL_GENERALIZATION',
    };
  }

  if (!state.unlockedMoves.includes('CAUSAL_MECHANISM_OR_COMPARISON')) {
    return {
      examinerCue: '[Requests causal mechanism or generational comparison]',
      examinerReply:
        'What underlying mechanism drives that difference compared with how previous generations handled the same challenge?',
      shouldWrapUp: state.turnCount >= 4,
      targetMove: 'CAUSAL_MECHANISM_OR_COMPARISON',
    };
  }

  return {
    examinerCue: '[Tests balanced concession & future implication]',
    examinerReply:
      'Some critics argue the opposite — under what circumstances might that approach fail, and how do you expect it to evolve over the next ten years?',
    shouldWrapUp: state.turnCount >= 4,
    targetMove: 'CONCESSION_OR_FUTURE_IMPLICATION',
  };
}

/* ============================================================================
 * Mechanism D — Form A vs. Form B Zero-Overlap Mock Overrides &
 * Early-vs-Late (Q1–Q20 vs. Q21–Q40) Cognitive Fatigue Telemetry
 * ========================================================================== */

export interface IeltsMockFormBProductiveOverrides {
  academicTask1Prompt: string;
  academicTask1RequiredOverviewTrends: string[];
  academicTask1ModelResponse: string;
  gtTask1Prompt: string;
  gtTask1Bullets: [string, string, string];
  gtTask1ModelResponse: string;
  task2Prompt: string;
  task2CopiedPhrases: string[];
  task2ModelEssay: string;
  speakingPart1Questions: string[];
  speakingPart2Topic: string;
  speakingPart2Bullets: [string, string, string, string];
  speakingPart3Questions: {
    question: string;
    examinerPushbackProbe: string;
    band8SampleAngle: string;
  }[];
}

export const IELTS_MOCK_FORM_B_OVERRIDES: IeltsMockFormBProductiveOverrides = {
  academicTask1Prompt:
    'Form B · The data compares municipal water consumption across residential, agricultural, and industrial sectors in four coastal regions between 2005 and 2025. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
  academicTask1RequiredOverviewTrends: [
    'agricultural water share declined steadily due to drip irrigation',
    'residential demand grew modestly alongside urban population',
    'industrial recycling stabilized factory water withdrawals',
  ],
  academicTask1ModelResponse:
    'The figures illustrate changes in municipal water usage across three economic sectors in four coastal regions from 2005 to 2025. Overall, agriculture remained the largest single consumer throughout the period despite a marked decline in its share, whereas residential demand rose steadily and industrial withdrawals plateaued following recycling mandates.',
  gtTask1Prompt:
    'Form B · Your neighborhood community center plans to replace its quiet evening study room with a noisy weekend arcade. Write a formal letter to the local council chair expressing your concern.',
  gtTask1Bullets: [
    'Explain how students and remote workers currently rely on the evening study room',
    'Describe the specific disruption an arcade would cause to nearby learners',
    'Propose an alternative space or shared schedule that satisfies both groups',
  ],
  gtTask1ModelResponse:
    'Dear Councillor Malik, I am writing to express concern regarding the proposal to convert the evening study room at Riverside Community Center into a weekend arcade. Each evening, more than forty secondary students and adult learners depend on that quiet room for exam preparation and reliable workspace. Installing high-volume arcade equipment would disrupt surrounding study bays and remove one of the district’s few free quiet venues. Might the council consider allocating the unused ground-floor annex for weekend recreation instead, preserving the upstairs room for silent study? Yours sincerely, Sana Iqbal.',
  task2Prompt:
    'Form B · Many cities are investing heavily in autonomous delivery drones rather than expanding regional rail links for freight transport. Do the advantages of prioritizing drone logistics outweigh the disadvantages?',
  task2CopiedPhrases: [
    'autonomous delivery drones',
    'expanding regional rail links',
    'freight transport',
  ],
  task2ModelEssay:
    'While unmanned aerial logistics can accelerate last-mile medical and urgent parcel deliveries, prioritizing drone fleets over regional freight rail carries steeper long-term economic and environmental drawbacks. Electric rail corridors move thousands of tonnes per trip at minimal per-unit energy cost, relieving highway congestion between ports and inland warehouses. By contrast, small battery-powered aircraft remain constrained by payload weight, airspace noise regulations, and severe weather interruptions. Consequently, municipalities achieve far greater resilience by modernizing bulk rail networks first and reserving drones for specialized remote or emergency routes.',
  speakingPart1Questions: [
    'How often do you visit public parks or green spaces in your neighborhood?',
    'Do you prefer reading printed newspapers or getting daily news from short audio briefings?',
    'What kind of weather makes it easiest for you to stay productive during the week?',
  ],
  speakingPart2Topic:
    'Form B · Describe a practical skill you learned from a mentor, colleague, or family member outside a formal classroom.',
  speakingPart2Bullets: [
    'What the practical skill was and who taught it to you',
    'Why you decided to learn it at that stage of your life',
    'What obstacles you faced while practicing it',
    'Explain how that skill continues to help you today',
  ],
  speakingPart3Questions: [
    {
      question:
        'Why do some societies value formal university degrees more highly than hands-on vocational apprenticeships?',
      examinerPushbackProbe:
        'Could employer hiring filters be reinforcing that bias even when technical trades earn higher wages?',
      band8SampleAngle:
        'Contrast signaling prestige in corporate hiring with modern labor shortages in skilled trades and propose dual apprenticeship pathways.',
    },
    {
      question:
        'How will rapid shifts in workplace technology change the way adults reskill mid-career over the next twenty years?',
      examinerPushbackProbe:
        'Should governments or private employers carry the primary financial responsibility for lifelong retraining?',
      band8SampleAngle:
        'Weigh modular micro-credentials and co-funded national training accounts against the risk of mid-career displacement.',
    },
  ],
};

export function computeIeltsEnduranceFatigueTelemetry(params: {
  formId: IeltsMockFormId;
  itemOutcomes: readonly boolean[];
}): IeltsEnduranceFatigueTelemetry {
  const total = params.itemOutcomes.length;
  if (total < 2) {
    return {
      formId: params.formId,
      totalItemsEvaluated: total,
      earlyHalfCount: total,
      lateHalfCount: 0,
      earlyAccuracyPct: total === 1 && params.itemOutcomes[0] ? 100 : 0,
      lateAccuracyPct: 0,
      dropOffPctPoints: 0,
      cognitiveFatigueDetected: false,
      pacingPrescription:
        'Complete a full receptive section (Reading or Listening) to unlock Early-Half vs. Late-Half stamina telemetry.',
    };
  }

  const splitIdx = Math.ceil(total / 2);
  const earlySlice = params.itemOutcomes.slice(0, splitIdx);
  const lateSlice = params.itemOutcomes.slice(splitIdx);

  const earlyCorrect = earlySlice.filter(Boolean).length;
  const lateCorrect = lateSlice.filter(Boolean).length;

  const earlyAccuracyPct = Math.round((earlyCorrect / earlySlice.length) * 100);
  const lateAccuracyPct = Math.round((lateCorrect / lateSlice.length) * 100);
  const dropOffPctPoints = earlyAccuracyPct - lateAccuracyPct;
  const cognitiveFatigueDetected = dropOffPctPoints >= 15;

  const pacingPrescription = cognitiveFatigueDetected
    ? `Late-Half Cognitive Fatigue Alert (-${dropOffPctPoints}pp drop from Q1–Q${splitIdx} to Q${splitIdx + 1}–Q${total}): Cap Passage 1 at 16m, avoid perfectionist stalls on early blanks, and protect 24m for Passage 3 / Section 4 concentration.`
    : dropOffPctPoints > 5
      ? `Mild Late-Half Drift (-${dropOffPctPoints}pp): Keep a 10-second posture reset between Passage 2 and Passage 3 to hold Band 7.5+ accuracy through Q${total}.`
      : `Steady Full-Exam Stamina (${earlyAccuracyPct}% early vs. ${lateAccuracyPct}% late): Concentration held cleanly through the hardest late sections.`;

  return {
    formId: params.formId,
    totalItemsEvaluated: total,
    earlyHalfCount: earlySlice.length,
    lateHalfCount: lateSlice.length,
    earlyAccuracyPct,
    lateAccuracyPct,
    dropOffPctPoints,
    cognitiveFatigueDetected,
    pacingPrescription,
  };
}
