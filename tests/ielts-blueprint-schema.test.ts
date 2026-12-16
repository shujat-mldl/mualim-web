import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { CURRICULUM_BLUEPRINT } from '../curriculum/blueprint.ts';
import {
  IELTS_ADVISORY_PREREQUISITE_CONFIG,
  IELTS_BLUEPRINT_CATALOG,
  IELTS_MACRO_THEMES,
  IELTS_MODULES_BLUEPRINT,
} from '../curriculum/ielts/blueprint.ts';
import {
  countIeltsAnswerWords,
  findIeltsForbiddenTerms,
  ieltsAuthoredSkillModuleFileSchema,
  ieltsAuthoredThemeModuleFileSchema,
  ieltsLessonBlueprintSlotSchema,
  ieltsRecallMockBlueprintSlotSchema,
  ieltsRichLessonContentSchema,
  ieltsRichThemeDossierContentSchema,
} from '../curriculum/ielts/schema.ts';
import { validateIeltsBlueprintCatalog } from '../scripts/validate-ielts.ts';
import type {
  IeltsMasteryStage,
  IeltsRichLessonContent,
  IeltsRichThemeDossierContent,
} from '../src/types/ielts.ts';

const ROOT = resolve(import.meta.dirname, '..');

function buildBaseFiveStageContent(
  mastery: IeltsMasteryStage
): IeltsRichLessonContent {
  return {
    overview: {
      examPaperLabel: 'IELTS Preparation Studio',
      timeBudgetLabel: '20–40 minutes timed execution',
      scoreWeightLabel: 'Contributes directly to Band 7.5+ target criteria',
      targetCriteria: ['TR', 'CC', 'LR', 'GRA'],
      band6CeilingTrap:
        'Relying on memorized openers or unsupported claims caps responses at Band 6.0.',
      band75TargetShift:
        'Anchor every claim in explicit evidence, precise collocations, and natural clause variety.',
      postU24ScopeNote:
        'Assumes foundational fluency from the 24 core Mualim units while keeping spiral-repair links open.',
      spiralBridges: [
        {
          coreUnitId: 'u7',
          coreLessonId: 'u7-l2',
          prerequisiteSkillLabel:
            'Paraphrasing core ideas cleanly in original syntax',
        },
      ],
    },
    eli5: {
      analogyTitle: 'The Courtroom Evidence Filter',
      everydayMentalModel:
        'Treat every exam prompt like a strict courtroom transcript where only verified evidence counts and assumptions are ruled out.',
      urduMentalModel:
        'امتحان کے ہر سوال کو عدالتی ثبوت کی طرح پرکھیں؛ صرف وہی بات درست ہے جو متن یا ڈیٹا میں واضح طور پر موجود ہو۔',
      oneLineTakeaway:
        'Separate what is directly stated from what merely feels plausible before committing to an answer.',
    },
    coreConcept: {
      principleTitle: 'Evidence-Anchored Precision Over Guesswork',
      explanation:
        'Band 7.5+ performance replaces vague summaries and template fillers with verifiable detail, calibrated hedging, and cohesive progression.',
      band6Specimen: {
        label: 'Band 6.0 Baseline Excerpt',
        excerpt:
          'Nowadays many people think solar energy is good for the environment because it reduces bad smoke.',
        weaknessSummary:
          'Uses generic memorized opener, imprecise vocabulary, and zero analytical mechanism.',
      },
      band8Specimen: {
        label: 'Band 8.0 Target Excerpt',
        excerpt:
          'Expanding grid-scale solar capacity lowers carbon intensity, although intermittent generation still demands investment in battery storage.',
        strengthSummary:
          'Pairs precise topic collocations with a concise concessive clause that signals nuanced control.',
      },
      criterionAnnotations: [
        {
          criterion: 'LR',
          note: 'Uses natural academic collocations such as "grid-scale solar capacity" and "carbon intensity".',
        },
        {
          criterion: 'GRA',
          note: 'Integrates a subordinate concessive clause cleanly without comma splices.',
        },
      ],
      trapEliminationSteps: [
        'Underline qualifiers such as "solely", "primarily", or "occasionally" before selecting an answer.',
        'Cross-check every synonym paraphrase against the exact logical scope of the source sentence.',
        'Verify word-limit and grammatical-fit constraints before moving to the next item.',
      ],
      microCheck: {
        prompt:
          'Upgrade this Band 6.0 sentence into natural Band 8.0 academic phrasing:',
        awkwardBand6Sentence:
          'Government should give more money to buses so traffic becomes less.',
        naturalBand8Sentence:
          'Targeted public funding for rapid bus networks can ease urban congestion.',
        why: 'Replaces vague verb phrases with concise nominalization and accurate topic collocation.',
      },
    },
    mastery,
    recall: {
      sprintTitle: 'Closed-Book 3-Minute Principle Recall',
      timeLimitSec: 180,
      closedBookRule: true,
      retrievalItems: [
        {
          id: 'rec-1',
          prompt:
            'What separates a False claim from a Not Given claim in IELTS Reading?',
          expectedKeyPoints: [
            'False directly contradicts explicit text information',
            'Not Given has no confirming or contradicting evidence in the passage',
          ],
          options: [
            'False contradicts the passage; Not Given cannot be confirmed or disproved from the text',
            'False uses synonyms; Not Given uses exact keywords',
          ],
          answer:
            'False contradicts the passage; Not Given cannot be confirmed or disproved from the text',
          explanation:
            'A direct factual contradiction yields False, whereas missing evidence yields Not Given.',
        },
      ],
      errorGenomeTags: ['qualifier_blindness', 'mechanical_linker_overuse'],
      spacedIntervalsDays: [1, 3, 7, 14],
    },
  };
}

function buildValidRichThemeDossier(): IeltsRichThemeDossierContent {
  return {
    overviewSummary:
      'High-frequency urban housing and municipal planning arguments calibrated for Band 7.5+ Task 2 essays and Speaking Part 3 pushback.',
    urduOverview:
      'شہری منصوبہ بندی، رہائش کی دستیابی اور پائیدار شہروں سے متعلق بینڈ 7.5+ علمی الفاظ اور متوازن دلائل۔',
    collocationClusters: [
      {
        phrase: 'mixed-use zoning reform',
        partOfSpeechOrPattern: 'noun phrase',
        avoidBand6Equivalent: 'making better city areas',
        band8ExampleSentence:
          'Mixed-use zoning reform reduces daily commuter distances by placing services beside residential blocks.',
        urduGloss: 'مخلوط استعمال کی شہری زوننگ اصلاح',
      },
      {
        phrase: 'affordable housing deficit',
        partOfSpeechOrPattern: 'noun phrase',
        avoidBand6Equivalent: 'not enough cheap houses',
        band8ExampleSentence:
          'Rapid urban migration has widened the affordable housing deficit across major metropolitan corridors.',
        urduGloss: 'کم لاگت رہائش کی شدید کمی',
      },
      {
        phrase: 'municipal infrastructure strain',
        partOfSpeechOrPattern: 'noun phrase',
        avoidBand6Equivalent: 'city pipes and roads getting full',
        band8ExampleSentence:
          'Unplanned sprawl places severe municipal infrastructure strain on water, transit, and drainage systems.',
        urduGloss: 'بلدیاتی بنیادی ڈھانچے پر دباؤ',
      },
      {
        phrase: 'urban heat-island mitigation',
        partOfSpeechOrPattern: 'noun phrase',
        avoidBand6Equivalent: 'stopping cities from getting too hot',
        band8ExampleSentence:
          'Expanding shaded green corridors remains the most cost-effective form of urban heat-island mitigation.',
        urduGloss: 'شہری حدت میں کمی کے اقدامات',
      },
    ],
    thesisDebatePairs: [
      {
        debateQuestion:
          'Should cities prioritize high-density vertical apartments over suburban housing expansion?',
        propositionThesis:
          'Vertical infill development preserves arable land and makes mass transit financially viable.',
        propositionMechanism:
          'Concentrating residents along rail lines lowers per-capita infrastructure maintenance and commuter emissions.',
        counterThesis:
          'Poorly planned high-rise clusters can erode social cohesion and strain green space.',
        counterMechanism:
          'Without mandated parks, daylight standards, and soundproofing, dense towers heighten resident stress.',
        balancedBand8Synthesis:
          'Mid-rise, transit-linked neighbourhoods paired with protected public parks capture density benefits without sacrificing livability.',
      },
      {
        debateQuestion:
          'Should governments cap urban rents or expand public housing construction?',
        propositionThesis:
          'Targeted rent stabilization protects low-income tenants from sudden displacement during booms.',
        propositionMechanism:
          'Predictable annual limits allow families to remain near schools and clinics rather than relocating to distant fringes.',
        counterThesis:
          'Rigid rent ceilings without new supply can discourage private maintenance and shrink rental listings.',
        counterMechanism:
          'When landlords cannot recover upkeep costs, older buildings deteriorate or exit the long-term rental market.',
        balancedBand8Synthesis:
          'Pairing moderate tenant protections with accelerated public-private housing supply addresses both short-term security and long-term scarcity.',
      },
    ],
    speakingPart3PracticePrompts: [
      'Why do younger professionals often accept smaller apartments in central districts over larger suburban homes?',
      'How might remote work change housing demand across secondary cities over the next decade?',
      'What responsibilities do municipal planners hold when redeveloping historic working-class neighbourhoods?',
    ],
  };
}

describe('IELTS Phase-1 & Phase-2 Empty Skeleton Blueprint & Validator', () => {
  it('passes validateIeltsBlueprintCatalog() with 40 skill lessons, 12 M7 dossiers, 7 M8 slots, 24/24 core units bridged, and 100% taxonomy coverage', () => {
    const report = validateIeltsBlueprintCatalog();

    assert.equal(
      report.ok,
      true,
      `Expected 0 validation errors, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.errors.length, 0);
    assert.equal(report.hardLocked, false);
    assert.equal(IELTS_ADVISORY_PREREQUISITE_CONFIG.hardLocked, false);
    assert.equal(
      IELTS_ADVISORY_PREREQUISITE_CONFIG.recommendedCoreUnitCount,
      24
    );

    // Exact Phase-2 structural counts
    assert.equal(report.counts.modules, 8);
    assert.equal(report.counts.skillLessons, 40);
    assert.deepEqual(report.counts.lessonsPerModule, {
      m1: 4,
      m2: 9,
      m3: 7,
      m4: 8,
      m5: 6,
      m6: 6,
    });
    assert.equal(report.counts.macroThemes, 12);
    assert.equal(report.counts.themeDossiers, 12);
    assert.equal(report.counts.recallMockSlots, 7);
    assert.equal(report.counts.uniqueCoreUnitsBridged, 24);

    // 100% taxonomy coverage
    assert.equal(report.coverage.readingArchetypes, 12);
    assert.equal(report.coverage.writingTask1Genres, 10);
    assert.equal(report.coverage.writingTask2Genres, 5);
    assert.equal(report.coverage.listeningSections, 4);
    assert.equal(report.coverage.listeningArchetypes, 6);
    assert.equal(report.coverage.speakingPartFocuses, 4);
    assert.equal(report.coverage.macroThemesAcrossSkillLessons, 12);
  });

  it('resolves every spiral bridge across all 24/24 core units and keeps Phase-1/2 source files free of forbidden terms and @/ aliases', () => {
    const unitMap = new Map<string, Set<string>>();
    for (const unit of CURRICULUM_BLUEPRINT) {
      unitMap.set(unit.id, new Set(unit.lessons.map((lesson) => lesson.id)));
    }

    let bridgeCount = 0;
    const bridgedUnits = new Set<string>();
    for (const mod of IELTS_MODULES_BLUEPRINT) {
      for (const lesson of mod.lessons ?? []) {
        assert.equal(lesson.contentStatus, 'empty_skeleton');
        assert.ok(
          lesson.spiralBridges.length >= 1 && lesson.spiralBridges.length <= 3
        );
        for (const bridge of lesson.spiralBridges) {
          const unitLessons = unitMap.get(bridge.coreUnitId);
          assert.ok(
            unitLessons,
            `Unknown coreUnitId "${bridge.coreUnitId}" in ${lesson.id}`
          );
          assert.ok(
            unitLessons.has(bridge.coreLessonId),
            `Unknown coreLessonId "${bridge.coreLessonId}" in ${lesson.id}`
          );
          bridgedUnits.add(bridge.coreUnitId);
          bridgeCount += 1;
        }
      }
    }
    assert.ok(bridgeCount >= 40);
    assert.equal(bridgedUnits.size, 24);

    // Confirm GT Reading Section 1 & Section 2 lessons both exist in M2
    const m2Lessons = IELTS_MODULES_BLUEPRINT[1]?.lessons ?? [];
    const gtReadingLessons = m2Lessons.filter(
      (l) => l.track === 'general_training'
    );
    assert.equal(gtReadingLessons.length, 2);
    assert.equal(gtReadingLessons[0]?.id, 'ielts-m2-l8');
    assert.equal(gtReadingLessons[1]?.id, 'ielts-m2-l9');

    const filesToCheck = [
      'src/types/ielts.ts',
      'curriculum/ielts/schema.ts',
      'curriculum/ielts/blueprint.ts',
    ];
    for (const rel of filesToCheck) {
      const content = readFileSync(resolve(ROOT, rel), 'utf8');
      assert.deepEqual(
        findIeltsForbiddenTerms(content),
        [],
        `Forbidden term detected in ${rel}`
      );
      assert.equal(
        content.includes('@/'),
        false,
        `Unexpected @/ alias in ${rel}`
      );
    }

    assert.equal(IELTS_MACRO_THEMES.length, 12);
    assert.equal(IELTS_BLUEPRINT_CATALOG.modules.length, 8);
  });

  it('enforces authentic single-paper One-Skill-Retake rules in M8 and rejects mixed papers or mismatched lesson slots', () => {
    const sampleM3Academic = IELTS_MODULES_BLUEPRINT[2]?.lessons?.[0];
    assert.ok(sampleM3Academic);

    assert.equal(
      ieltsLessonBlueprintSlotSchema.safeParse({
        ...sampleM3Academic,
        estimatedTotalMin: sampleM3Academic.estimatedTotalMin + 5,
      }).success,
      false
    );

    assert.equal(
      ieltsLessonBlueprintSlotSchema.safeParse({
        ...sampleM3Academic,
        track: 'academic',
        writingTask1Genres: ['gt_formal_letter'],
      }).success,
      false
    );

    // Reject mixed-paper one_skill_retake (['reading', 'listening'])
    const badMixedRetake = ieltsRecallMockBlueprintSlotSchema.safeParse({
      id: 'ielts-m8-s4',
      moduleId: 'm8',
      orderIndex: 4,
      title: 'Invalid Bundled Retake',
      mode: 'one_skill_retake',
      track: 'both',
      coveredPapers: ['reading', 'listening'],
      durationMin: 90,
      contentStatus: 'empty_skeleton',
    });
    assert.equal(badMixedRetake.success, false);

    // Reject half-writing one_skill_retake (['writing_task1'] alone)
    const badHalfWriting = ieltsRecallMockBlueprintSlotSchema.safeParse({
      id: 'ielts-m8-s6',
      moduleId: 'm8',
      orderIndex: 6,
      title: 'Invalid Half Writing Retake',
      mode: 'one_skill_retake',
      track: 'both',
      coveredPapers: ['writing_task1'],
      durationMin: 20,
      contentStatus: 'empty_skeleton',
    });
    assert.equal(badHalfWriting.success, false);

    // Accept authentic single-paper Writing retake (['writing_task1', 'writing_task2'])
    const validWritingRetake = ieltsRecallMockBlueprintSlotSchema.safeParse({
      id: 'ielts-m8-s6',
      moduleId: 'm8',
      orderIndex: 6,
      title: 'One-Skill Retake Simulator: Writing Crucible',
      mode: 'one_skill_retake',
      track: 'both',
      coveredPapers: ['writing_task1', 'writing_task2'],
      durationMin: 60,
      contentStatus: 'empty_skeleton',
    });
    assert.equal(validWritingRetake.success, true);
  });
});

describe('IELTS 5-Stage Rich Lesson Content Schema Round-Trip & Phase-2 Guardrails', () => {
  it('accepts valid 5-stage payloads across Reading (with subTextTitle), Academic Task 1 (single & mixed_charts), GT Task 1, Task 2, Listening (with mapPlanSpec), and Speaking', () => {
    // 1. Reading with GT multi-text subTextTitle, hyphenated 1-word answer, verbatim proofQuote, and Not Given null proof
    const readingPayload = buildBaseFiveStageContent({
      kind: 'reading',
      timeLimitMin: 20,
      passageTitle: 'Urban Canopy Cooling & Transit Hub Notices',
      paragraphs: [
        {
          label: 'A',
          subTextTitle: 'Notice 1: Municipal Tree-Lined Corridor Study',
          text: 'Municipal forestry records indicate that shaded avenues lowered afternoon pavement temperatures by four degrees Celsius across three monitored districts.',
        },
        {
          label: 'B',
          subTextTitle: 'Notice 2: Express Shuttle Check-In Rules',
          text: 'Passengers holding monthly passes must complete digital check-in ten minutes prior to departure at the west terminal kiosk.',
        },
      ],
      questions: [
        {
          id: 'r-q1',
          archetype: 'true_false_not_given',
          prompt:
            'Shaded streets recorded lower afternoon surface temperatures in monitored districts.',
          options: ['True', 'False', 'Not Given'],
          acceptedAnswers: ['True'],
          proofParagraphLabel: 'A',
          proofQuote:
            'shaded avenues lowered afternoon pavement temperatures by four degrees Celsius',
          explanation:
            'Paragraph A explicitly confirms the four-degree temperature reduction.',
        },
        {
          id: 'r-q2',
          archetype: 'true_false_not_given',
          prompt:
            'Local residents paid a dedicated municipal tax to fund tree planting.',
          options: ['True', 'False', 'Not Given'],
          acceptedAnswers: ['Not Given'],
          proofParagraphLabel: null,
          proofQuote: null,
          explanation:
            'Neither notice mentions municipal taxation or resident funding mechanisms.',
        },
        {
          id: 'r-q3',
          archetype: 'short_answer',
          prompt:
            'What must monthly pass holders finish ten minutes before departure? (ONE WORD ONLY)',
          maxWords: 1,
          acceptedAnswers: ['check-in'],
          proofParagraphLabel: 'B',
          proofQuote: 'complete digital check-in ten minutes prior to departure',
          explanation:
            'Official IELTS marking counts hyphenated "check-in" as one word.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(readingPayload).success,
      true
    );

    // 2a. Academic Task 1 single chart
    const academicTask1Payload = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'academic',
      genre: 'line_graph',
      prompt:
        'The line graph illustrates renewable electricity generation across two countries between 2010 and 2024. Summarize the information by selecting and reporting the main features.',
      visualDataset: {
        visualKind: 'line',
        chartTitle:
          'Renewable Share of National Electricity Generation (2010–2024)',
        unitLabel: '% of total generation',
        categories: ['2010', '2015', '2020', '2024'],
        series: [
          { name: 'Country A', values: [18, 26, 41, 55] },
          { name: 'Country B', values: [12, 15, 22, 34] },
        ],
      },
      requiredOverviewTrends: [
        'Both nations recorded sustained upward growth in renewable share over the 14-year span.',
      ],
      band8ModelResponse:
        'The line graph compares the proportion of electricity generated from renewable sources in Country A and Country B between 2010 and 2024. Overall, both nations experienced uninterrupted expansion in clean power generation, with Country A maintaining a substantial lead throughout the period and surpassing half of total output by 2024.',
      rubricFocusNotes: {
        TA: 'Presents a clear synthesis overview before citing benchmark figures.',
        CC: 'Groups comparative milestones logically rather than narrating year by year.',
        LR: 'Uses accurate trend collocations such as "uninterrupted expansion" and "substantial lead".',
        GRA: 'Combines participle clauses and accurate past-tense reporting verbs.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(academicTask1Payload).success,
      true
    );

    // 2b. Academic Task 1 dual-visual mixed_charts
    const mixedChartsPayload = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'academic',
      genre: 'mixed_charts',
      prompt:
        'The bar chart and table compare university scholarship applications and completion rates by faculty in 2023. Summarize the main features and make comparisons.',
      visualDataset: {
        visualKind: 'bar',
        chartTitle: 'Scholarship Applications by Faculty (2023)',
        unitLabel: 'applications',
        categories: ['Engineering', 'Public Health', 'Humanities'],
        series: [{ name: 'Applicants', values: [420, 310, 195] }],
        secondaryChart: {
          visualKind: 'table',
          chartTitle: 'Degree Completion Rate by Faculty (2023)',
          unitLabel: '% completed',
          categories: ['Engineering', 'Public Health', 'Humanities'],
          series: [{ name: 'Completion Rate', values: [88, 92, 85] }],
        },
      },
      requiredOverviewTrends: [
        'Engineering attracted the largest applicant pool, whereas Public Health posted the highest completion rate.',
      ],
      band8ModelResponse:
        'The bar chart shows scholarship applications across three faculties in 2023, while the accompanying table reports their respective degree completion rates. Overall, although Engineering drew more than twice as many applicants as Humanities, Public Health achieved the strongest completion figure at 92 percent.',
      rubricFocusNotes: {
        TA: 'Synthesizes both visuals in a unified overview without treating them as disconnected reports.',
        CC: 'Pairs cross-visual comparisons logically across body paragraphs.',
        LR: 'Uses natural quantitative contrast phrases.',
        GRA: 'Demonstrates accurate concessive clauses and comparative structures.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(mixedChartsPayload).success,
      true
    );

    // 3. GT Task 1 3-bullet letter
    const gtTask1Payload = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'general_training',
      genre: 'gt_formal_letter',
      prompt:
        'You recently attended a professional training seminar where an essential workshop session was cancelled without prior notice. Write a formal letter to the seminar coordinator.',
      letterBullets: [
        'Explain which workshop session you registered to attend',
        'Describe how the cancellation affected your work schedule',
        'Request a specific remedy such as a recording or rescheduled session',
      ],
      requiredOverviewTrends: [
        'Maintain formal register consistently from salutation through "Yours faithfully".',
      ],
      band8ModelResponse:
        'Dear Sir or Madam, I am writing regarding the Data Governance Workshop scheduled for 14 May as part of your annual seminar programme, which was cancelled without advance notice. Having arranged formal study leave from my employer specifically for this module, I would appreciate access to a recorded briefing or priority placement in the next scheduled cohort. Yours faithfully, Nadia Tariq',
      rubricFocusNotes: {
        TA: 'Addresses all three prompt bullets with clear formal purpose.',
        CC: 'Separates context, impact, and requested resolution into distinct paragraphs.',
        LR: 'Maintains consistent formal correspondence phrasing without colloquial drift.',
        GRA: 'Controls perfect participle and polite modal structures accurately.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(gtTask1Payload).success,
      true
    );

    // 4. Writing Task 2
    const task2Payload = buildBaseFiveStageContent({
      kind: 'writing_task2',
      timeLimitMin: 40,
      minWords: 250,
      genre: 'discussion_both_views',
      prompt:
        'Some people argue that universities should prioritize job-ready technical skills, while others believe higher education should focus on broad analytical research. Discuss both views and give your own opinion.',
      copiedPromptPhrasesToDiscount: [
        'prioritize job-ready technical skills',
        'focus on broad analytical research',
      ],
      mechanicalLinkerWatchlist: ['Firstly', 'Secondly', 'In a nutshell'],
      ideaSupportHints: [
        'Contrast immediate graduate employability with long-term adaptability during technological shifts.',
        'Explain how interdisciplinary curricula combine applied labs with critical inquiry.',
      ],
      band8ModelEssay:
        'Debates over university curricula often pit immediate vocational readiness against foundational intellectual inquiry. Proponents of career-aligned training emphasize that rapid technological turnover demands graduates who can contribute from their first week of employment. Conversely, advocates of broad academic scholarship contend that narrow technical training risks rapid obsolescence unless anchored in critical reasoning. In my view, universities serve students best when they embed practical studios inside rigorous analytical frameworks.',
      rubricFocusNotes: {
        TR: 'Develops both perspectives evenly and sustains an unambiguous thesis.',
        CC: 'Uses thematic progression and referencing rather than mechanical sentence-initial linkers.',
        LR: 'Employs precise register collocations such as "rapid obsolescence" and "critical inquiry".',
        GRA: 'Demonstrates flexible complex subordination and zero run-on sentences.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(task2Payload).success,
      true
    );

    // 5. Listening Section 2 with spatial SVG mapPlanSpec & 1 speaker monologue
    const listeningMapPayload = buildBaseFiveStageContent({
      kind: 'listening',
      playedOnce: true,
      previewSeconds: 30,
      section: 2,
      contextSummary:
        'A museum curator briefs visitors on the redeveloped ground-floor gallery layout using north-up compass directions.',
      mapPlanSpec: {
        title: 'Civic Heritage Museum — Ground Floor Plan',
        entranceLabel: 'South Main Entrance',
        compassOrientation: 'north_up',
        fixedLandmarks: [
          { label: 'Central Courtyard', xPct: 50, yPct: 50 },
          { label: 'Ticket Desk', xPct: 50, yPct: 86 },
        ],
        candidateZones: [
          { letter: 'A', xPct: 20, yPct: 25 },
          { letter: 'B', xPct: 80, yPct: 25 },
          { letter: 'C', xPct: 20, yPct: 70 },
        ],
      },
      scriptTurns: [
        {
          speaker: 'Curator',
          voiceHint: 'female',
          line: 'Welcome to the newly renovated Civic Heritage Museum. Standing at the South Main Entrance, you can see the Central Courtyard straight ahead.',
        },
        {
          speaker: 'Curator',
          voiceHint: 'female',
          line: 'The textile archive used to sit on the eastern wing, but last autumn we relocated it to the far northwest corner past the courtyard.',
          isDistractorTurn: true,
        },
      ],
      questions: [
        {
          id: 'l-map-1',
          archetype: 'map_plan_diagram_labelling',
          prompt: 'Textile Archive location (Write the correct letter A–C)',
          maxWords: 1,
          acceptedAnswers: ['A'],
          distractorTrapNote:
            'The curator mentions the old eastern wing location first before clarifying the northwest corner relocation.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(listeningMapPayload).success,
      true
    );

    // 6. Speaking full 3-part simulation (>=4 Part 1, Cue Card, >=3 Part 3)
    const speakingFullPayload = buildBaseFiveStageContent({
      kind: 'speaking',
      partFocus: 'full_3_part_simulation',
      part1Questions: [
        'Do you prefer commuting by public transport or walking in your neighbourhood?',
        'What kinds of public spaces do residents visit most on weekends?',
        'Have parks or footpaths in your area changed in recent years?',
        'Would you like to live in a quieter town or a busy metropolitan hub in the future?',
      ],
      cueCard: {
        topicPrompt:
          'Describe a public space in your city that was recently improved.',
        bulletPrompts: [
          'Where this public space is located',
          'What changes were made to it',
          'How local residents use it today',
          'Explain why these improvements matter to the community',
        ],
        prepSeconds: 60,
        speakSeconds: 120,
        modelTemporalSpineNotes: [
          'Past baseline: narrow unpaved footpath beside the canal bridge',
          'Present transformation: shaded seating, lighting, and accessible ramps',
          'Future impact: safer evening walks for older residents and families',
        ],
      },
      part3FollowUps: [
        {
          question:
            'Should municipal budgets prioritize public parks over wider roads for private cars?',
          examinerPushbackProbe:
            'What would you say to commuters who argue that narrower lanes worsen traffic congestion?',
          band8SampleAngle:
            'Acknowledge short-term commuter friction while explaining induced demand and reliable mass transit alternatives.',
        },
        {
          question:
            'How does accessible public design influence mental wellbeing in dense cities?',
          examinerPushbackProbe:
            'Do you think private developers should finance public plazas near commercial towers?',
          band8SampleAngle:
            'Distinguish between municipal stewardship and developer zoning contributions.',
        },
        {
          question:
            'Why do some urban renovation projects fail to attract older residents?',
          examinerPushbackProbe:
            'Could community consultation slow down urgent infrastructure upgrades?',
          band8SampleAngle:
            'Weigh brief upfront consultation delays against the long-term cost of underused spaces.',
        },
      ],
      rubricFocusNotes: {
        FC: 'Sustains connected speech across 120 seconds using clear temporal signposts.',
        LR: 'Deploys natural urban-planning collocations such as "accessible ramps" and "induced demand".',
        GRA: 'Shifts fluently across past passive, present perfect, and conditional speculation.',
        P: 'Uses contrastive stress on policy trade-offs and steady chunking.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingFullPayload).success,
      true
    );
  });

  it('enforces Phase-2 Reading verbatim proofQuote, maxWords, mixed_charts secondaryChart, Listening mapPlanSpec & speaker counts, and conditional Speaking partFocus', () => {
    // 1. countIeltsAnswerWords hyphen rule
    assert.equal(countIeltsAnswerWords('check-in'), 1);
    assert.equal(countIeltsAnswerWords('  well-being  '), 1);
    assert.equal(countIeltsAnswerWords('carbon tax'), 2);
    assert.equal(countIeltsAnswerWords('no more than three'), 4);

    // 2. Reading verbatim proofQuote mismatch rejected + maxWords overflow rejected
    const readingBadQuote = buildBaseFiveStageContent({
      kind: 'reading',
      timeLimitMin: 20,
      passageTitle: 'Coastal Wetland Restoration Benchmarks',
      paragraphs: [
        {
          label: 'A',
          text: 'Mangrove belts along the estuary absorbed nearly half of peak storm-surge wave energy during monsoon measurements.',
        },
      ],
      questions: [
        {
          id: 'r-1',
          archetype: 'true_false_not_given',
          prompt:
            'Mangrove belts reduced storm-surge wave energy in the estuary.',
          options: ['True', 'False', 'Not Given'],
          acceptedAnswers: ['True'],
          proofParagraphLabel: 'A',
          proofQuote: 'paraphrased quote that does not appear verbatim in paragraph A',
          explanation: 'Paragraph A confirms the reduction directly.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(readingBadQuote).success,
      false
    );

    const readingMaxWordsOverflow = buildBaseFiveStageContent({
      kind: 'reading',
      timeLimitMin: 20,
      passageTitle: 'Coastal Wetland Restoration Benchmarks',
      paragraphs: [
        {
          label: 'A',
          text: 'Mangrove belts along the estuary absorbed nearly half of peak storm-surge wave energy during monsoon measurements.',
        },
      ],
      questions: [
        {
          id: 'r-2',
          archetype: 'short_answer',
          prompt: 'What absorbed storm-surge wave energy? (ONE WORD ONLY)',
          maxWords: 1,
          acceptedAnswers: ['mangrove belts'],
          proofParagraphLabel: 'A',
          proofQuote: 'Mangrove belts along the estuary',
          explanation: 'Two words violates maxWords=1.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(readingMaxWordsOverflow).success,
      false
    );

    // 3. Writing Task 1 mixed_charts without secondaryChart rejected
    const mixedMissingSecondary = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'academic',
      genre: 'mixed_charts',
      prompt: 'Summarize both charts comparing enrolment and graduation trends.',
      visualDataset: {
        visualKind: 'bar',
        chartTitle: 'Enrolment by Year',
        unitLabel: 'students',
        categories: ['2020', '2022'],
        series: [{ name: 'Total', values: [120, 160] }],
      },
      requiredOverviewTrends: ['Enrolment climbed across both years.'],
      band8ModelResponse:
        'Overall, enrolment rose significantly from 120 to 160 students between 2020 and 2022, reflecting steady demand across core faculties during the two-year review period.',
      rubricFocusNotes: {
        TA: 'Clear overview and benchmark figures.',
        CC: 'Logical comparative grouping.',
        LR: 'Precise academic collocations.',
        GRA: 'Accurate past-tense reporting verbs.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(mixedMissingSecondary).success,
      false
    );

    // 4a. Listening map_plan_diagram_labelling without mapPlanSpec rejected
    const listeningMissingMap = buildBaseFiveStageContent({
      kind: 'listening',
      playedOnce: true,
      previewSeconds: 30,
      section: 2,
      contextSummary:
        'A park ranger explains the orientation of new botanical garden trails.',
      scriptTurns: [
        { speaker: 'Ranger', line: 'Welcome to the botanical trail orientation.' },
        { speaker: 'Ranger', line: 'The fern conservatory lies to the north.' },
      ],
      questions: [
        {
          id: 'l-1',
          archetype: 'map_plan_diagram_labelling',
          prompt: 'Fern Conservatory location',
          maxWords: 1,
          acceptedAnswers: ['B'],
          distractorTrapNote: 'Ranger contrasts old entrance with north wing.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(listeningMissingMap).success,
      false
    );

    // 4b. Listening Section 1 requires exactly 2 speakers (1 speaker rejected)
    const listeningSec1OneSpeaker = buildBaseFiveStageContent({
      kind: 'listening',
      playedOnce: true,
      previewSeconds: 30,
      section: 1,
      contextSummary: 'A receptionist records a housing inquiry over the phone.',
      scriptTurns: [
        { speaker: 'Clerk', line: 'Good morning, housing desk speaking.' },
        { speaker: 'Clerk', line: 'Your reference number is 4829.' },
      ],
      questions: [
        {
          id: 'l-s1',
          archetype: 'form_note_table_completion',
          prompt: 'Reference number (ONE NUMBER)',
          maxWords: 1,
          acceptedAnswers: ['4829'],
          distractorTrapNote: 'Caller confirms the corrected digits at the end.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(listeningSec1OneSpeaker).success,
      false
    );

    // 4c. Listening Section 4 monologue rejects 3 speakers
    const listeningSec4ThreeSpeakers = buildBaseFiveStageContent({
      kind: 'listening',
      playedOnce: true,
      previewSeconds: 30,
      section: 4,
      contextSummary: 'An academic lecture on marine acoustics and coral larvae.',
      scriptTurns: [
        { speaker: 'Lecturer', line: 'Today we examine underwater soundscapes.' },
        { speaker: 'Student A', line: 'Does boat noise interfere with larvae?' },
        { speaker: 'Student B', line: 'And what about shipping lanes?' },
      ],
      questions: [
        {
          id: 'l-s4',
          archetype: 'sentence_summary_completion',
          prompt: 'Marine larvae navigate using reef ______ (ONE WORD)',
          maxWords: 1,
          acceptedAnswers: ['soundscapes'],
          distractorTrapNote: 'Lecturer contrasts light cues with soundscapes.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(listeningSec4ThreeSpeakers).success,
      false
    );

    // 4d. Listening maxWords overflow rejected
    const listeningMaxWordsOverflow = buildBaseFiveStageContent({
      kind: 'listening',
      playedOnce: true,
      previewSeconds: 30,
      section: 1,
      contextSummary: 'A caller books a municipal community hall slot.',
      scriptTurns: [
        { speaker: 'Clerk', line: 'Which room would you like to reserve?' },
        { speaker: 'Caller', line: 'The large upstairs conference room please.' },
      ],
      questions: [
        {
          id: 'l-mw',
          archetype: 'short_answer',
          prompt: 'Room booked (NO MORE THAN TWO WORDS)',
          maxWords: 2,
          acceptedAnswers: ['large upstairs conference room'],
          distractorTrapNote: 'Four words exceeds maxWords=2.',
        },
      ],
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(listeningMaxWordsOverflow).success,
      false
    );

    // 5. Conditional Speaking partFocus enforcement
    const speakingPart1Only = buildBaseFiveStageContent({
      kind: 'speaking',
      partFocus: 'part1_interview',
      part1Questions: [
        'Do you enjoy working from a quiet library or at home?',
        'How has your daily schedule changed over the past year?',
        'What helps you stay focused during busy weekdays?',
        'Do you prefer planning tasks on paper or digitally?',
      ],
      rubricFocusNotes: {
        FC: 'Expands answers naturally to 3 sentences without pauses.',
        LR: 'Uses everyday work-routine collocations accurately.',
        GRA: 'Controls present perfect and habitual tense switches.',
        P: 'Maintains clear sentence stress and rising-falling intonation.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingPart1Only).success,
      true
    );

    const speakingPart1TooFew = structuredClone(speakingPart1Only);
    if (speakingPart1TooFew.mastery.kind === 'speaking') {
      speakingPart1TooFew.mastery.part1Questions = [
        'Only one question should be rejected.',
      ];
    }
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingPart1TooFew).success,
      false
    );

    const speakingPart2Only = buildBaseFiveStageContent({
      kind: 'speaking',
      partFocus: 'part2_long_turn',
      cueCard: {
        topicPrompt: 'Describe a historical site you would like to visit.',
        bulletPrompts: [
          'Where the site is located',
          'How you first learned about it',
          'What you would expect to see there',
          'Explain why this site interests you',
        ],
        prepSeconds: 60,
        speakSeconds: 120,
        modelTemporalSpineNotes: [
          'First exposure in a documentary',
          'Architectural highlights to inspect',
          'Why preservation matters today',
        ],
      },
      rubricFocusNotes: {
        FC: 'Sustains 120 seconds with clear temporal transitions.',
        LR: 'Uses heritage collocations naturally.',
        GRA: 'Balances conditional and descriptive clauses.',
        P: 'Maintains clear chunking throughout long turns.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingPart2Only).success,
      true
    );

    const speakingPart2MissingCard = buildBaseFiveStageContent({
      kind: 'speaking',
      partFocus: 'part2_long_turn',
      rubricFocusNotes: {
        FC: 'Sustains 120 seconds with clear temporal transitions.',
        LR: 'Uses heritage collocations naturally.',
        GRA: 'Balances conditional and descriptive clauses.',
        P: 'Maintains clear chunking throughout long turns.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingPart2MissingCard).success,
      false
    );

    const speakingPart3MissingFollowUps = buildBaseFiveStageContent({
      kind: 'speaking',
      partFocus: 'part3_discussion',
      part3FollowUps: [
        {
          question: 'Why do cities invest in museum preservation?',
          examinerPushbackProbe:
            'Should museums charge higher fees to stay self-funded?',
          band8SampleAngle:
            'Weigh cultural access against operating revenue through tiered ticketing.',
        },
      ],
      rubricFocusNotes: {
        FC: 'Handles pushback without losing coherence.',
        LR: 'Uses abstract policy collocations.',
        GRA: 'Deploys speculative conditionals accurately.',
        P: 'Uses contrastive stress to clarify stance.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(speakingPart3MissingFollowUps)
        .success,
      false
    );
  });

  it('rejects eli5 without Urdu, Not Given with fake proof, missing proofQuote, mismatched Task 1, identical microCheck, and forbidden terms', () => {
    const validReading = buildBaseFiveStageContent({
      kind: 'reading',
      timeLimitMin: 20,
      passageTitle: 'Coastal Wetland Restoration Benchmarks',
      paragraphs: [
        {
          label: 'A',
          text: 'Mangrove belts along the estuary absorbed nearly half of peak storm-surge wave energy during monsoon measurements.',
        },
      ],
      questions: [
        {
          id: 'r-1',
          archetype: 'true_false_not_given',
          prompt:
            'Mangrove belts reduced storm-surge wave energy in the estuary.',
          options: ['True', 'False', 'Not Given'],
          acceptedAnswers: ['True'],
          proofParagraphLabel: 'A',
          proofQuote: 'absorbed nearly half of peak storm-surge wave energy',
          explanation: 'Paragraph A confirms the reduction directly.',
        },
      ],
    });

    // 1. Missing Nastaliq Urdu script
    const noUrdu = structuredClone(validReading);
    noUrdu.eli5.urduMentalModel =
      'Roman Urdu only without Nastaliq script must be rejected.';
    assert.equal(ieltsRichLessonContentSchema.safeParse(noUrdu).success, false);

    // 2. Reading Not Given supplying fake proofParagraphLabel
    const fakeNotGivenProof = structuredClone(validReading);
    if (fakeNotGivenProof.mastery.kind === 'reading') {
      fakeNotGivenProof.mastery.questions.push({
        id: 'r-ng',
        archetype: 'true_false_not_given',
        prompt: 'Fishermen voted unanimously to expand the sanctuary.',
        options: ['True', 'False', 'Not Given'],
        acceptedAnswers: ['Not Given'],
        proofParagraphLabel: 'A',
        proofQuote: null,
        explanation: 'Not mentioned in the text.',
      });
    }
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(fakeNotGivenProof).success,
      false
    );

    // 3. Grounded True/False item omitting proofQuote
    const missingProofQuote = structuredClone(validReading);
    if (
      missingProofQuote.mastery.kind === 'reading' &&
      missingProofQuote.mastery.questions[0]
    ) {
      missingProofQuote.mastery.questions[0].proofQuote = null;
    }
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(missingProofQuote).success,
      false
    );

    // 4a. Academic Task 1 using gt_* genre
    const academicWithGtGenre = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'academic',
      genre: 'gt_formal_letter',
      prompt: 'Write a report summarizing the chart trends across two decades.',
      visualDataset: {
        visualKind: 'bar',
        chartTitle: 'Solar Output',
        unitLabel: 'GWh',
        categories: ['2015', '2020'],
        series: [{ name: 'Grid A', values: [10, 20] }],
      },
      requiredOverviewTrends: ['Output doubled between 2015 and 2020.'],
      band8ModelResponse:
        'Overall, solar output doubled between 2015 and 2020 across Grid A, rising steadily from 10 GWh to 20 GWh over the five-year measurement period with consistent annual gains.',
      rubricFocusNotes: {
        TA: 'Clear overview and accurate figures.',
        CC: 'Logical grouping across benchmarks.',
        LR: 'Precise trend collocations.',
        GRA: 'Accurate past tense and comparative clauses.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(academicWithGtGenre).success,
      false
    );

    // 4b. Academic Task 1 omitting visualDataset
    const academicMissingVisual = buildBaseFiveStageContent({
      kind: 'writing_task1',
      timeLimitMin: 20,
      minWords: 150,
      track: 'academic',
      genre: 'bar_chart',
      prompt:
        'Summarize the bar chart comparing rail ridership across four cities.',
      requiredOverviewTrends: ['Ridership rose across all four transit networks.'],
      band8ModelResponse:
        'Overall, rail ridership increased across all four metropolitan transit networks during the decade, with the sharpest expansion occurring on suburban commuter corridors.',
      rubricFocusNotes: {
        TA: 'Clear overview and accurate figures.',
        CC: 'Logical grouping across benchmarks.',
        LR: 'Precise trend collocations.',
        GRA: 'Accurate past tense and comparative clauses.',
      },
    });
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(academicMissingVisual).success,
      false
    );

    // 5. Identical microCheck sentences
    const identicalMicroCheck = structuredClone(validReading);
    identicalMicroCheck.coreConcept.microCheck.naturalBand8Sentence =
      identicalMicroCheck.coreConcept.microCheck.awkwardBand6Sentence;
    assert.equal(
      ieltsRichLessonContentSchema.safeParse(identicalMicroCheck).success,
      false
    );

    // 6. Forbidden exam-board / grade / non-academic terms
    const forbiddenTokens = [
      'CE' + 'FR',
      'Mat' + 'ric',
      'IG' + 'CSE',
      'L' + '1',
      'spider' + '-web',
      'play' + 'ers',
    ];
    for (const token of forbiddenTokens) {
      const polluted = structuredClone(validReading);
      polluted.overview.postU24ScopeNote = `Aligned to ${token} benchmark targets for advanced learners.`;
      assert.equal(
        ieltsRichLessonContentSchema.safeParse(polluted).success,
        false,
        `Expected schema to reject forbidden token "${token}"`
      );
    }
  });

  it('validates M7 rich theme dossiers and authored M1–M7 JSON file envelopes while rejecting paper/mastery mismatches', () => {
    const validDossier = buildValidRichThemeDossier();
    assert.equal(
      ieltsRichThemeDossierContentSchema.safeParse(validDossier).success,
      true
    );

    // Reject M7 collocation without Urdu gloss
    const badDossierNoUrdu = structuredClone(validDossier);
    if (badDossierNoUrdu.collocationClusters[0]) {
      badDossierNoUrdu.collocationClusters[0].urduGloss = 'No Urdu script here';
    }
    assert.equal(
      ieltsRichThemeDossierContentSchema.safeParse(badDossierNoUrdu).success,
      false
    );

    // Reject M7 collocation where phrase === avoidBand6Equivalent
    const badDossierSamePhrase = structuredClone(validDossier);
    if (badDossierSamePhrase.collocationClusters[0]) {
      badDossierSamePhrase.collocationClusters[0].avoidBand6Equivalent =
        badDossierSamePhrase.collocationClusters[0].phrase;
    }
    assert.equal(
      ieltsRichThemeDossierContentSchema.safeParse(badDossierSamePhrase).success,
      false
    );

    // Validate authored skill module JSON file envelope (M2 sample)
    const m2Slot1 = IELTS_MODULES_BLUEPRINT[1]?.lessons?.[0];
    assert.ok(m2Slot1);
    const validReadingContent = buildBaseFiveStageContent({
      kind: 'reading',
      timeLimitMin: 20,
      passageTitle: 'Clean Grid Storage Milestones',
      paragraphs: [
        {
          label: 'A',
          text: 'Battery arrays stabilized regional voltage fluctuations within milliseconds during peak evening demand.',
        },
      ],
      questions: [
        {
          id: 'm2-q1',
          archetype: 'true_false_not_given',
          prompt:
            'Battery arrays helped stabilize voltage during peak evening demand.',
          options: ['True', 'False', 'Not Given'],
          acceptedAnswers: ['True'],
          proofParagraphLabel: 'A',
          proofQuote:
            'Battery arrays stabilized regional voltage fluctuations within milliseconds',
          explanation: 'Paragraph A confirms rapid voltage stabilization.',
        },
      ],
    });

    const authoredSkillModule = {
      id: 'm2',
      orderIndex: 2,
      code: 'M2',
      title: 'IELTS Reading Precision: All 12 Archetypes & Proof-Span Evidence',
      paperFocus: 'reading',
      track: 'both',
      deliveryWave: 2,
      lessons: [
        {
          ...m2Slot1,
          contentStatus: 'authored',
          content: validReadingContent,
        },
      ],
    };
    assert.equal(
      ieltsAuthoredSkillModuleFileSchema.safeParse(authoredSkillModule).success,
      true
    );

    // Reject authored skill module when mastery.kind !== lesson.paper
    const mismatchedMasteryModule = structuredClone(authoredSkillModule);
    if (mismatchedMasteryModule.lessons[0]) {
      mismatchedMasteryModule.lessons[0].content = buildBaseFiveStageContent({
        kind: 'orientation',
        triageItems: [
          {
            id: 't-1',
            skill: 'reading',
            prompt: 'Which answer indicates missing textual evidence?',
            options: ['True', 'False', 'Not Given'],
            answer: 'Not Given',
            explanation: 'Not Given means no supporting or contradicting proof.',
            fallbackBridge: {
              coreUnitId: 'u7',
              coreLessonId: 'u7-l1',
              prerequisiteSkillLabel: 'Checking textual claims accurately',
            },
          },
        ],
      });
    }
    assert.equal(
      ieltsAuthoredSkillModuleFileSchema.safeParse(mismatchedMasteryModule)
        .success,
      false
    );

    // Validate authored M7 theme module JSON file envelope (all 12 dossiers)
    const m7BlueprintDossiers = IELTS_MODULES_BLUEPRINT[6]?.themeDossiers ?? [];
    assert.equal(m7BlueprintDossiers.length, 12);
    const authoredThemeModule = {
      id: 'm7',
      orderIndex: 7,
      code: 'M7',
      title: 'Band 7.5+ Idea Bank, Collocation Clusters & Thesis Debate Vault',
      paperFocus: 'idea_bank',
      track: 'both',
      deliveryWave: 6,
      themeDossiers: m7BlueprintDossiers.map((slot) => ({
        ...slot,
        contentStatus: 'authored',
        content: validDossier,
      })),
    };
    assert.equal(
      ieltsAuthoredThemeModuleFileSchema.safeParse(authoredThemeModule).success,
      true
    );
  });
});
