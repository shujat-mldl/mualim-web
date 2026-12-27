import {
  CURRICULUM_PILLAR_LABELS,
  DIRECT_POOL_SCHOOL_CODE,
  type CurriculumPillarId,
  type VoucherBundleId,
} from '../../types/commercial.ts';

/**
 * 100% deterministic, zero-network, zero-AI-quota interactive evaluation engine
 * for the public 3-minute /try studio across all 5 SpeakUp curriculum pillars.
 */

export interface PublicTryCalibratedPresets {
  weak: string;
  developing: string;
  mastery: string;
}

export interface PublicTryPillarChallenge {
  pillar: CurriculumPillarId;
  tabLabel: string;
  headline: string;
  examTag: string;
  timeEstimateLabel: string;
  sourceLabel: string;
  sourceText: string;
  taskBrief: string;
  starterDraft: string;
  calibratedPresets: PublicTryCalibratedPresets;
  modelAnswer: string;
  urduCoachTip: string;
  recommendedBundleId: VoucherBundleId | null;
}

export interface PublicTryEvaluationResult {
  pillar: CurriculumPillarId;
  scorePercent: number;
  readinessBadge: string;
  wordCount: number;
  strengths: string[];
  upgrades: string[];
  modelAnswer: string;
  recommendedBundleId: VoucherBundleId | null;
  recommendedSignupHref: string;
}

export interface PublicTrySessionSummary {
  pillarsSampledCount: number;
  totalPillarsCount: number;
  averageScorePercent: number;
  highestPillar: CurriculumPillarId | null;
  focusPillar: CurriculumPillarId | null;
  recommendedStartLabel: string;
  tailoredCtaCopy: string;
  directSignupHref: string;
}

const DIRECT_SIGNUP_HREF = `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`;

const OLEVEL_SOURCE_EXCERPT =
  'Across Lahore and Karachi, secondary schools that installed rooftop solar micro-grids eliminated afternoon classroom blackouts and kept computer labs running through peak summer heat. Although the initial inverter and panel investment strained annual budgets, campuses recovered their costs within thirty months through lower grid tariffs and redirected those electricity savings into science equipment and student reading libraries.';

export const PUBLIC_TRY_PILLAR_CHALLENGES: readonly PublicTryPillarChallenge[] =
  [
    {
      pillar: 'core_fluency',
      tabLabel: 'Core Fluency',
      headline: '24-Unit Core Spoken Fluency & L1 Repair',
      examTag: 'Free on Every Account',
      timeEstimateLabel: '35 sec check',
      sourceLabel: 'Common Everyday Spoken Slip',
      sourceText:
        "I am having two younger brothers and yesterday I didn't went to the university lab.",
      taskBrief:
        'Repair both high-frequency Urdu-to-English spoken slips (stative possession + double-past auxiliary) into crisp, natural everyday English.',
      starterDraft:
        "I am having two younger brothers and yesterday I didn't went to the university lab.",
      calibratedPresets: {
        weak: "I am having two younger brothers and yesterday I didn't went to the university lab.",
        developing:
          "I have two younger brothers, and yesterday I didn't went to the university computer lab because of rain.",
        mastery:
          "I have two younger brothers, and yesterday I didn't go to the university lab because I had to help them prepare for their science test.",
      },
      modelAnswer:
        "I have two younger brothers, and yesterday I didn't go to the university lab because I stayed home to help them study.",
      urduCoachTip:
        'ملکیت یا رشتوں کے لیے "am having" کی بجائے سادہ "have" استعمال کریں، اور "didn\'t" کے بعد ہمیشہ verb کی پہلی فارم "go" آتی ہے ("didn\'t went" نہیں)۔',
      recommendedBundleId: null,
    },
    {
      pillar: 'olevel',
      tabLabel: 'O-Level & Board',
      headline: 'O-Level, IGCSE & Board (1123 / 0500 / FBISE)',
      examTag: 'Paper 1 Summary + Register',
      timeEstimateLabel: '45 sec check',
      sourceLabel: 'Source Excerpt + Colonial Register Slip',
      sourceText: `${OLEVEL_SOURCE_EXCERPT}\n\nStudent letter closing to modernize: "Respected Principal, kindly do the needful and revert back regarding the solar panels."`,
      taskBrief:
        'Summarize the rooftop solar benefits in 20–45 words using your own words (no verbatim copying) and replace the outdated colonial phrasing with crisp modern register.',
      starterDraft:
        'Respected Principal, kindly do the needful and revert back regarding the solar panels because campuses recovered their costs within thirty months through lower grid tariffs.',
      calibratedPresets: {
        weak: 'Respected Principal, kindly do the needful and revert back regarding the solar panels. Secondary schools that installed rooftop solar micro-grids eliminated afternoon classroom blackouts and recovered their costs within thirty months through lower grid tariffs.',
        developing:
          'Dear Principal, schools across our cities that placed solar panels on their roofs managed to stop power cuts during busy afternoon lessons and also saved a large amount of money on monthly utility bills after two and a half years, so I am writing politely to ask if we could please discuss this idea for our campus very soon.',
        mastery:
          'Dear Principal, campus solar panels prevent afternoon outages, keep labs cool during summer, and pay for themselves within two and a half years, freeing funds for books and labs. Could you share an update on our proposal?',
      },
      modelAnswer:
        'Dear Principal, rooftop solar stops afternoon outages, keeps labs running in summer, and recoups setup expenses within two and a half years, freeing funds for libraries and science gear. Could we review a proposal this week?',
      urduCoachTip:
        'کیمبرج اور بورڈ سمری میں عبارت کو جوں کا توں نقل نہ کریں بلکہ 45 الفاظ کے اندر اپنے الفاظ میں مرکزی نکات لکھیں، اور "do the needful / revert back" کی بجائے سادہ رسمی انگریزی استعمال کریں۔',
      recommendedBundleId: 'olevel_board_pass',
    },
    {
      pillar: 'ielts',
      tabLabel: 'IELTS',
      headline: 'IELTS Academic & General (Band 8.0+)',
      examTag: 'Task 2 Thesis Upgrade',
      timeEstimateLabel: '40 sec check',
      sourceLabel: 'Band 6.0 Template-Cliché Thesis',
      sourceText:
        'Nowadays technology is a double-edged sword and every coin has two sides in education.',
      taskBrief:
        'Eliminate memorized Band 6.0 clichés and rewrite this into a sharp, hedged Band 8.0 concession-refutation thesis sentence.',
      starterDraft:
        'Nowadays technology is a double-edged sword and every coin has two sides in education.',
      calibratedPresets: {
        weak: 'Nowadays technology is a double-edged sword and every coin has two sides in education for students.',
        developing:
          'Although digital devices can sometimes distract learners in class, technology also helps students practice English faster.',
        mastery:
          'While unregulated screen time can fragment classroom attention, structured adaptive feedback measurably accelerates second-language mastery.',
      },
      modelAnswer:
        'While unregulated screen time can fragment classroom attention, structured adaptive feedback measurably accelerates second-language mastery.',
      urduCoachTip:
        'بینڈ 8 تھیسس میں "double-edged sword" اور "every coin has two sides" جیسے رٹے ہوئے محاورے نکال دیں، اور "While..." سے متوازن دلیل شروع کر کے واضح مؤقف پیش کریں۔',
      recommendedBundleId: 'ielts_band8_pass',
    },
    {
      pillar: 'oet',
      tabLabel: 'OET Healthcare',
      headline: 'OET Healthcare (Medicine, Nursing & Allied Professions)',
      examTag: 'Bedside OSCE & Empathy',
      timeEstimateLabel: '45 sec check',
      sourceLabel: 'Clinical Case Note',
      sourceText:
        '58yo patient — hypertensive urgency after stopping amlodipine 5mg because blood pressure felt normal; anxious about lifelong tablets.',
      taskBrief:
        'Translate the clinical note into empathetic, jargon-free bedside English that reassures the patient, explains why daily tablets protect silently, and ends with a teach-back check.',
      starterDraft:
        'You had hypertensive urgency because of non-adherence to amlodipine even though you felt asymptomatic.',
      calibratedPresets: {
        weak: 'You had hypertensive urgency due to non-adherence to your antihypertensive medication because you were asymptomatic. You must take lifelong tablets.',
        developing:
          'I understand you stopped your blood pressure tablets because you felt well, but high blood pressure stays silent and daily medicine protects your heart.',
        mastery:
          'I completely understand why taking a daily tablet feels daunting when you feel well. High blood pressure usually stays silent, so steady daily medicine quietly protects your heart and blood vessels. How does taking it with breakfast sound, and what questions do you have?',
      },
      modelAnswer:
        'I completely understand why taking a daily tablet feels daunting when you feel fine. High blood pressure usually stays silent, so steady daily medicine quietly protects your heart and vessels. Could you walk me through how you plan to fit it into your morning, and what questions are on your mind?',
      urduCoachTip:
        'مریض سے بات کرتے وقت "hypertensive urgency" یا "non-adherence" جیسے مشکل طبی الفاظ کی بجائے ہمدردی، سادہ وضاحت، اور آخر میں مریض کی سمجھ جانچنے والا سوال (teach-back) شامل کریں۔',
      recommendedBundleId: 'oet_clinical_pass',
    },
    {
      pillar: 'career',
      tabLabel: 'Career & Interviews',
      headline: 'Career & Executive Interviews (STAR & Salary Pushback)',
      examTag: 'Bar-Raiser STAR Ownership',
      timeEstimateLabel: '40 sec check',
      sourceLabel: 'Passive Team-Speak STAR Line',
      sourceText:
        'We worked hard on the checkout API and our team helped improve latency a lot.',
      taskBrief:
        'Convert vague collective "we/helped" phrasing into crisp first-person "I" ownership with an active impact verb and a concrete quantified metric delta.',
      starterDraft:
        'We worked hard on the checkout API and our team helped improve latency a lot.',
      calibratedPresets: {
        weak: 'We worked hard on the checkout API and our team helped improve latency a lot for customers.',
        developing:
          'I worked on the checkout API caching layer and reduced latency significantly across mobile orders.',
        mastery:
          'I redesigned the checkout caching layer, cutting p95 latency by 42% and recovering 18% of abandoned mobile carts within three weeks.',
      },
      modelAnswer:
        'I redesigned the checkout caching layer, cutting p95 latency by 42% and recovering 18% of abandoned mobile carts within three weeks.',
      urduCoachTip:
        'انٹرویو پینل "we helped" کی بجائے آپ کا ذاتی کردار سننا چاہتا ہے: جملہ "I" اور مضبوط action verb سے شروع کریں اور نتیجہ فیصد یا وقت کے واضح اعداد میں بیان کریں۔',
      recommendedBundleId: 'career_exec_pass',
    },
  ];

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'%$-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function countVerbatim4GramLifts(draft: string, source: string): number {
  const draftTokens = tokenizeWords(draft);
  const sourceTokens = tokenizeWords(source);
  if (draftTokens.length < 4 || sourceTokens.length < 4) return 0;

  const sourceGrams = new Set<string>();
  for (let i = 0; i <= sourceTokens.length - 4; i += 1) {
    sourceGrams.add(sourceTokens.slice(i, i + 4).join(' '));
  }

  let lifts = 0;
  for (let i = 0; i <= draftTokens.length - 4; i += 1) {
    const gram = draftTokens.slice(i, i + 4).join(' ');
    if (sourceGrams.has(gram)) {
      lifts += 1;
    }
  }
  return lifts;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function resolveReadinessBadge(
  pillar: CurriculumPillarId,
  scorePercent: number
): string {
  if (pillar === 'ielts') {
    if (scorePercent >= 85) return 'Band 8.0+ Thesis Signal';
    if (scorePercent >= 62) return 'Band 7.0 Developing';
    return 'Band 6.0 Template Risk';
  }
  if (pillar === 'oet') {
    if (scorePercent >= 85) return 'Grade B+ Bedside Clarity';
    if (scorePercent >= 62) return 'Borderline C+ Consultation';
    return 'Clinical Jargon Risk';
  }
  if (pillar === 'olevel') {
    if (scorePercent >= 85) return 'A* Own-Words & Register';
    if (scorePercent >= 62) return 'Grade B Developing Synthesis';
    return 'Lift / Register Penalty';
  }
  if (pillar === 'career') {
    if (scorePercent >= 85) return 'Strong Hire Ownership';
    if (scorePercent >= 62) return 'Lean Hire — Needs Metric';
    return 'Passive Team-Speak Risk';
  }
  if (scorePercent >= 85) return 'Natural Fluent Repair';
  if (scorePercent >= 62) return 'Partial L1 Repair';
  return 'Active L1 Transfer Slip';
}

export function getPublicTryChallenge(
  pillar: CurriculumPillarId
): PublicTryPillarChallenge {
  const found = PUBLIC_TRY_PILLAR_CHALLENGES.find((c) => c.pillar === pillar);
  return found ?? PUBLIC_TRY_PILLAR_CHALLENGES[0]!;
}

/**
 * Evaluates a public /try draft deterministically in < 2ms with zero AI or DB calls.
 */
export function evaluatePublicTryAttempt(
  pillar: CurriculumPillarId,
  draftText: string
): PublicTryEvaluationResult {
  const challenge = getPublicTryChallenge(pillar);
  const trimmed = draftText.trim();
  const lower = trimmed.toLowerCase();
  const wordCount = countWords(trimmed);

  const strengths: string[] = [];
  const upgrades: string[] = [];

  if (wordCount < 5) {
    return {
      pillar,
      scorePercent: 10,
      readinessBadge: resolveReadinessBadge(pillar, 10),
      wordCount,
      strengths: ['Draft canvas ready for your response.'],
      upgrades: [
        'Write at least one full sentence (or pick a sample draft above) to run an instant diagnostic.',
      ],
      modelAnswer: challenge.modelAnswer,
      recommendedBundleId: challenge.recommendedBundleId,
      recommendedSignupHref: DIRECT_SIGNUP_HREF,
    };
  }

  let score = 40;

  if (pillar === 'core_fluency') {
    score = 32;
    const hasStativeSlip = /\bam\s+having\b|\bwas\s+having\b/.test(lower);
    const hasStativeFix = /\bi\s+have\b/.test(lower);
    const hasDoublePastSlip =
      /\bdidn['’]?t\s+went\b|\bdid\s+not\s+went\b/.test(lower);
    const hasDoublePastFix =
      /\bdidn['’]?t\s+go\b|\bdid\s+not\s+go\b/.test(lower);
    const hasReasonExtension =
      /\bbecause\b|\bsince\b|\bso\b|\bwhile\b/.test(lower) && wordCount >= 18;

    if (!hasStativeSlip && hasStativeFix) {
      score += 28;
      strengths.push('Fixed stative possession ("I have" instead of "I am having").');
    } else {
      score -= 10;
      upgrades.push(
        'Replace "I am having" with "I have" when talking about family or possessions.'
      );
    }

    if (!hasDoublePastSlip && hasDoublePastFix) {
      score += 28;
      strengths.push(
        'Fixed the double-past auxiliary ("didn\'t go" instead of "didn\'t went").'
      );
    } else {
      score -= 10;
      upgrades.push(
        'Use base verb "go" after "didn\'t" ("didn\'t go", never "didn\'t went").'
      );
    }

    if (hasReasonExtension) {
      score += 12;
      strengths.push(
        'Extended the sentence naturally with a clear reason clause.'
      );
    } else {
      upgrades.push(
        'Add a natural "because..." clause to build longer spoken turns.'
      );
    }
  } else if (pillar === 'olevel') {
    score = 34;
    const calques = [
      'do the needful',
      'revert back',
      'respected principal',
      'respected sir',
    ];
    const hitCalques = calques.filter((phrase) => lower.includes(phrase));
    const verbatimLifts = countVerbatim4GramLifts(trimmed, OLEVEL_SOURCE_EXCERPT);

    if (hitCalques.length === 0) {
      score += 22;
      strengths.push('Eliminated colonial calques for crisp modern Cambridge register.');
    } else {
      score -= Math.min(20, hitCalques.length * 10);
      upgrades.push(
        `Remove outdated phrasing (${hitCalques.join(', ')}) and use clear modern formal English.`
      );
    }

    if (verbatimLifts === 0) {
      score += 20;
      strengths.push('Zero verbatim 4-gram lifting from the source passage.');
    } else {
      score -= Math.min(24, verbatimLifts * 8);
      upgrades.push(
        `Detected ${verbatimLifts} verbatim 4-word lift${verbatimLifts > 1 ? 's' : ''} from the passage — paraphrase key ideas in your own words.`
      );
    }

    if (wordCount >= 20 && wordCount <= 45) {
      score += 14;
      strengths.push(`Hit the tight 20–45 word summary budget (${wordCount} words).`);
    } else if (wordCount > 45) {
      score -= 8;
      upgrades.push(
        `Trim your draft to 45 words or fewer (currently ${wordCount} words) to protect Paper 1 concision marks.`
      );
    } else {
      upgrades.push(
        `Expand slightly into the 20–45 word range (currently ${wordCount} words) so all key points are covered.`
      );
    }

    const synthesisSignals = [
      /\b(outages?|power cuts?|blackouts?|electricity)\b/,
      /\b(labs?|cool|summer|heat|classrooms?)\b/,
      /\b(two and a half|30 months|pay for themselves|recoup|savings?|funds?|bills?)\b/,
      /\b(dear principal|update|proposal|review|books|libraries|science)\b/,
    ];
    const matchedPoints = synthesisSignals.filter((re) => re.test(lower)).length;
    if (matchedPoints >= 3) {
      score += 10;
      strengths.push('Synthesized power continuity, cost payback, and campus reinvestment.');
    } else {
      upgrades.push(
        'Include all three core summary points: fewer outages, 2.5-year payback, and funds freed for labs/books.'
      );
    }
  } else if (pillar === 'ielts') {
    score = 34;
    const cliches = [
      'double-edged sword',
      'every coin has two sides',
      'nowadays',
      'in this modern era',
    ];
    const foundCliches = cliches.filter((phrase) => lower.includes(phrase));
    const hasConcession =
      /\b(while|although|whereas|despite|even though)\b/.test(lower);
    const hasAcademicPrecision =
      /\b(unregulated|fragment|structured|adaptive|measurably|accelerates|mastery|acquisition|cognitive|evidence|outcomes?|sustained|disciplined)\b/.test(
        lower
      );
    const hasHedging =
      /\b(can|may|often|tends? to|measurably|significantly|meaningfully)\b/.test(
        lower
      );

    if (foundCliches.length === 0) {
      score += 24;
      strengths.push('Zero memorized Band 6.0 template clichés.');
    } else {
      score -= Math.min(22, foundCliches.length * 11);
      upgrades.push(
        `Purge examiner-flagged clichés (${foundCliches.join(', ')}) — they cap Lexical Resource near Band 6.0.`
      );
    }

    if (hasConcession) {
      score += 20;
      strengths.push('Uses Band 8.0 concession-refutation syntax ("While / Although...").');
    } else {
      upgrades.push(
        'Open with a subordinate concession ("While...", "Although...") before stating your precise position.'
      );
    }

    if (hasAcademicPrecision) {
      score += 14;
      strengths.push('Demonstrates topic-specific academic collocations.');
    } else {
      upgrades.push(
        'Upgrade general words like "helps students" with precise collocations (e.g., "adaptive feedback accelerates mastery").'
      );
    }

    if (hasHedging && wordCount >= 14) {
      score += 8;
      strengths.push('Calibrated academic hedging avoids overgeneralization.');
    } else {
      upgrades.push(
        'Add careful hedging ("can", "measurably") so claims read academically nuanced.'
      );
    }
  } else if (pillar === 'oet') {
    score = 34;
    const jargonTerms = [
      'hypertensive urgency',
      'non-adherence',
      'asymptomatic',
      'antihypertensive',
      'compliance',
    ];
    const hitJargon = jargonTerms.filter((term) => lower.includes(term));
    const hasEmpathy =
      /\b(understand|common to feel|natural|reassuring|hear that|makes sense|daunting|worried|worry)\b/.test(
        lower
      );
    const hasPlainExplain =
      /\b(silent|quietly|steady|protect|heart|vessels?|without symptoms|feel fine|feel well|daily)\b/.test(
        lower
      );
    const hasTeachBack =
      /\b(how does|walk me through|what questions|in your own words|does that make sense|on your mind|fit it into)\b/.test(
        lower
      );

    if (hitJargon.length === 0) {
      score += 22;
      strengths.push('Translated clinical notes into jargon-free patient language.');
    } else {
      score -= Math.min(24, hitJargon.length * 10);
      upgrades.push(
        `Replace biomedical jargon (${hitJargon.join(', ')}) with warm everyday explanations.`
      );
    }

    if (hasEmpathy) {
      score += 16;
      strengths.push('Validated the patient’s anxiety about daily tablets first.');
    } else {
      upgrades.push(
        'Open by validating the patient’s concern ("I completely understand why taking a daily tablet feels daunting...").'
      );
    }

    if (hasPlainExplain) {
      score += 14;
      strengths.push('Clearly explained how silent blood pressure needs steady daily protection.');
    } else {
      upgrades.push(
        'Explain plainly that high blood pressure stays silent and steady daily medicine protects the heart.'
      );
    }

    if (hasTeachBack) {
      score += 14;
      strengths.push('Closed with a patient-centered teach-back / question check.');
    } else {
      upgrades.push(
        'Add a collaborative teach-back check ("How does taking it with breakfast sound, and what questions do you have?").'
      );
    }
  } else if (pillar === 'career') {
    score = 32;
    const hasFirstPerson = /\bi\b/.test(lower);
    const hasPassiveWe =
      /\bwe\b|\bour team\b|\bhelped\b|\bworked hard\b/.test(lower);
    const hasMetric =
      /\d+\s*%|\d+\s*(ms|sec|s|x|days?|weeks?|hrs?|hours?)\b|\b(pkr|usd|rs\.?)\s*\d+|\$\s*\d+/i.test(
        trimmed
      );
    const hasImpactVerb =
      /\b(cut|cutting|reduced|reducing|automated|recovered|recovering|shipped|increased|redesigned|rebuilt|eliminated|accelerated|saved|trimmed|boosted)\b/.test(
        lower
      );

    if (hasFirstPerson && !hasPassiveWe) {
      score += 24;
      strengths.push('Clear first-person "I" ownership with zero passive team-speak.');
    } else if (hasFirstPerson) {
      score += 12;
      upgrades.push('Trim remaining "we / helped" phrasing so your direct ownership stands out.');
    } else {
      score -= 10;
      upgrades.push('Switch from collective "we / our team helped" to first-person "I" ownership.');
    }

    if (hasMetric) {
      score += 24;
      strengths.push('Anchored impact with a concrete quantified metric delta.');
    } else {
      upgrades.push(
        'Add a specific quantified delta (e.g., "42% latency drop", "18% recovered carts", or timeframe).'
      );
    }

    if (hasImpactVerb) {
      score += 20;
      strengths.push('Used a decisive causal action verb ("redesigned", "cutting", "recovering").');
    } else {
      upgrades.push(
        'Lead with a causal verb like "redesigned", "cut", "automated", or "recovered" instead of "worked on".'
      );
    }
  }

  const finalScore = clampScore(score);

  if (strengths.length === 0) {
    strengths.push('Draft evaluated cleanly across SpeakUp rubric signals.');
  }
  if (upgrades.length === 0) {
    upgrades.push(
      'Strong response! Open a free account to test spoken delivery, timed papers, and spaced recall.'
    );
  }

  return {
    pillar,
    scorePercent: finalScore,
    readinessBadge: resolveReadinessBadge(pillar, finalScore),
    wordCount,
    strengths,
    upgrades,
    modelAnswer: challenge.modelAnswer,
    recommendedBundleId: challenge.recommendedBundleId,
    recommendedSignupHref: DIRECT_SIGNUP_HREF,
  };
}

/**
 * Aggregates tried pillars from a visitor's public /try session into an actionable
 * summary card with recommended starting path and direct signup link.
 */
export function summarizePublicTrySession(
  evaluationsByPillar: Partial<Record<CurriculumPillarId, PublicTryEvaluationResult>>
): PublicTrySessionSummary {
  const entries = Object.values(evaluationsByPillar).filter(
    (entry): entry is PublicTryEvaluationResult => Boolean(entry)
  );
  const pillarsSampledCount = entries.length;

  if (pillarsSampledCount === 0) {
    return {
      pillarsSampledCount: 0,
      totalPillarsCount: PUBLIC_TRY_PILLAR_CHALLENGES.length,
      averageScorePercent: 0,
      highestPillar: null,
      focusPillar: 'core_fluency',
      recommendedStartLabel: '24-Unit Core Spoken Fluency + Diagnostic Triage',
      tailoredCtaCopy:
        'Try any 1–2 scenarios above, then open a free account for all 24 Core Fluency Units plus free Unit 1 Lesson 1 & Dossier 1 previews across every exam studio.',
      directSignupHref: DIRECT_SIGNUP_HREF,
    };
  }

  const avg = Math.round(
    entries.reduce((sum, item) => sum + item.scorePercent, 0) /
      pillarsSampledCount
  );
  const sortedHigh = [...entries].sort((a, b) => b.scorePercent - a.scorePercent);
  const sortedLow = [...entries].sort((a, b) => a.scorePercent - b.scorePercent);
  const highestPillar = sortedHigh[0]?.pillar ?? null;
  const focusPillar = sortedLow[0]?.pillar ?? 'core_fluency';
  const focusLabel = CURRICULUM_PILLAR_LABELS[focusPillar];

  return {
    pillarsSampledCount,
    totalPillarsCount: PUBLIC_TRY_PILLAR_CHALLENGES.length,
    averageScorePercent: avg,
    highestPillar,
    focusPillar,
    recommendedStartLabel: `${focusLabel} Diagnostic + Unit 1 Lesson 1`,
    tailoredCtaCopy:
      avg >= 80
        ? `Strong ${avg}% demo signal across ${pillarsSampledCount} studio${pillarsSampledCount > 1 ? 's' : ''}! Lock in full timed simulations and spaced error-genome recall.`
        : `Your fastest score lift starts in ${focusLabel}. Open a free account to complete your baseline diagnostic and Unit 1 Lesson 1 immediately.`,
    directSignupHref: DIRECT_SIGNUP_HREF,
  };
}
