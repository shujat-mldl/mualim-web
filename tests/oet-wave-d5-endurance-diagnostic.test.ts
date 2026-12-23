import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/oet/blueprint.ts';
import {
  OET_FULL_MOCK_FORM_A,
  OET_FULL_MOCK_FORM_B,
} from '../src/lib/oet/corpus-mock-endurance.ts';
import {
  buildPrescriptionFromSavedCriteria,
  computeOetReceptiveStaminaTelemetry,
  evaluateOetDiagnosticTriage,
  OET_DIAGNOSTIC_TRIAGE_QUESTIONS,
  OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC,
} from '../src/lib/oet/diagnostic-triage.ts';
import { evaluateOetListeningStudio } from '../src/lib/oet/listening-evaluator.ts';
import {
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
} from '../src/lib/oet/reading-evaluator.ts';
import { OET_CANONICAL_ERROR_GENOME_IDS } from '../src/lib/oet/recall-scheduler.ts';
import { buildDeterministicOetSpeakingEvaluation } from '../src/lib/oet/speaking-evaluator.ts';
import {
  buildDeterministicOetWritingEvaluation,
  extractOetLetterBody,
} from '../src/lib/oet/writing-evaluator.ts';
import type {
  OetActiveProfession,
  OetDiagnosticSkillDomain,
} from '../src/types/oet.ts';

const REPO_ROOT = process.cwd();
const ALL_FIVE_PROFESSIONS: readonly OetActiveProfession[] = [
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
];

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe('Wave OET-D5 — True 84-Item Form A & Form B Endurance Mocks, Cognitive Fatigue Telemetry & 12-Min Diagnostic Triage', () => {
  it('Test 1 — Form A & Form B True Exam-Length 42 L + 42 R (168 Items), Zero Overlap & 100% Verbatim Proof Parity', () => {
    const forms = [OET_FULL_MOCK_FORM_A, OET_FULL_MOCK_FORM_B] as const;

    const seenExtractIds = new Set<string>();
    const seenQuestionIds = new Set<string>();
    const seenPartATitles = new Set<string>();
    const seenPartCTitles = new Set<string>();

    let totalReceptiveItems = 0;

    for (const form of forms) {
      // 1. Listening: exact 42 items (24 Part A across 2x12 + 6 Part B 3-opt + 12 Part C 3-opt across 2x6)
      assert.equal(form.listeningPaper.singlePlayEnforced, true);
      assert.equal(form.listeningPaper.questions.length, 42);
      totalReceptiveItems += form.listeningPaper.questions.length;

      const listPartAExtracts = form.listeningPaper.extracts.filter(
        (e) => e.part === 'A'
      );
      const listPartBExtracts = form.listeningPaper.extracts.filter(
        (e) => e.part === 'B'
      );
      const listPartCExtracts = form.listeningPaper.extracts.filter(
        (e) => e.part === 'C'
      );
      assert.equal(listPartAExtracts.length, 2);
      assert.equal(listPartBExtracts.length, 6);
      assert.equal(listPartCExtracts.length, 2);

      for (const ex of form.listeningPaper.extracts) {
        assert.equal(
          seenExtractIds.has(ex.id),
          false,
          `Duplicate listening extract ID across forms: ${ex.id}`
        );
        seenExtractIds.add(ex.id);
        const exQs = form.listeningPaper.questions.filter(
          (q) => q.extractId === ex.id
        );
        if (ex.part === 'A') {
          assert.equal(exQs.length, 12, `${ex.id} must have 12 Part A gaps`);
        } else if (ex.part === 'B') {
          assert.equal(exQs.length, 1, `${ex.id} must have 1 Part B MCQ`);
        } else {
          assert.equal(exQs.length, 6, `${ex.id} must have 6 Part C MCQs`);
          const spokenWords = ex.turns.reduce(
            (sum, t) => sum + countWords(t.text),
            0
          );
          assert.ok(
            spokenWords >= 450,
            `${ex.id} Listening Part C must be >= 450 words, got ${spokenWords}`
          );
        }
      }

      const listeningKeyAnswers: Record<string, string> = {};
      for (const q of form.listeningPaper.questions) {
        assert.equal(
          seenQuestionIds.has(q.id),
          false,
          `Duplicate listening question ID: ${q.id}`
        );
        seenQuestionIds.add(q.id);
        if (q.kind === 'part_a_note_gap') {
          listeningKeyAnswers[q.id] = q.acceptedAnswers[0]!;
        } else {
          assert.equal(
            q.options.length,
            3,
            `Listening ${q.id} must strictly have 3 options`
          );
          assert.ok(q.options.includes(q.correctAnswer));
          listeningKeyAnswers[q.id] = q.correctAnswer;
        }
      }
      const listEval = evaluateOetListeningStudio(
        form.listeningPaper,
        listeningKeyAnswers
      );
      assert.equal(listEval.score, 42);
      assert.equal(listEval.total, 42);
      assert.equal(listEval.estimatedScaledScore, 500);

      // 2. Reading Part A: exact 20 items across 4 texts A-D (7 matching + 13 short-answer/completion)
      assert.equal(form.readingPartAPaper.timeLimitSeconds, 900);
      assert.equal(form.readingPartAPaper.texts.length, 4);
      assert.equal(form.readingPartAPaper.questions.length, 20);
      totalReceptiveItems += form.readingPartAPaper.questions.length;

      assert.equal(
        seenPartATitles.has(form.readingPartAPaper.clinicalTopic),
        false,
        'Form A and Form B must not share Reading Part A clinical topic'
      );
      seenPartATitles.add(form.readingPartAPaper.clinicalTopic);

      const textMatchCount = form.readingPartAPaper.questions.filter(
        (q) => q.kind === 'text_matching'
      ).length;
      const shortAndCompCount = form.readingPartAPaper.questions.filter(
        (q) => q.kind === 'short_answer' || q.kind === 'sentence_completion'
      ).length;
      assert.equal(textMatchCount, 7);
      assert.equal(shortAndCompCount, 13);

      const partAKeyAnswers: Record<string, string> = {};
      for (const q of form.readingPartAPaper.questions) {
        assert.equal(
          seenQuestionIds.has(q.id),
          false,
          `Duplicate Part A question ID: ${q.id}`
        );
        seenQuestionIds.add(q.id);
        const textBlock = form.readingPartAPaper.texts.find(
          (t) => t.id === q.sourceTextId
        );
        assert.ok(textBlock, `Missing Text ${q.sourceTextId} for ${q.id}`);
        const hay = [
          ...textBlock.paragraphs,
          ...(textBlock.structuredRows ?? []).flatMap((r) => [
            r.label,
            r.value,
            r.alertNote ?? '',
          ]),
        ]
          .join(' ')
          .toLowerCase();
        assert.ok(
          hay.includes(q.verbatimProofQuote.toLowerCase()),
          `${form.formId}:${q.id} verbatimProofQuote must appear verbatim in Text ${q.sourceTextId}`
        );
        partAKeyAnswers[q.id] = q.acceptedVerbatimAnswers[0]!;
      }
      const partAEval = evaluateOetReadingPartA(
        form.readingPartAPaper,
        partAKeyAnswers
      );
      assert.equal(partAEval.score, 20);
      assert.equal(partAEval.total, 20);
      assert.equal(partAEval.estimatedScaledScore, 500);

      // 3. Reading Parts B & C: exact 22 items (6 Part B 3-opt + 16 Part C 4-opt across two 760-900w 7-para articles)
      assert.equal(form.readingPartsBCPaper.timeLimitSeconds, 2700);
      assert.equal(form.readingPartsBCPaper.questions.length, 22);
      totalReceptiveItems += form.readingPartsBCPaper.questions.length;

      const readPartBExtracts = form.readingPartsBCPaper.extracts.filter(
        (e) => e.part === 'B'
      );
      const readPartCExtracts = form.readingPartsBCPaper.extracts.filter(
        (e) => e.part === 'C'
      );
      assert.equal(readPartBExtracts.length, 6);
      assert.equal(readPartCExtracts.length, 2);

      for (const ex of form.readingPartsBCPaper.extracts) {
        assert.equal(
          seenExtractIds.has(ex.id),
          false,
          `Duplicate reading extract ID: ${ex.id}`
        );
        seenExtractIds.add(ex.id);
        if (ex.part === 'C') {
          assert.equal(
            seenPartCTitles.has(ex.title),
            false,
            `Duplicate Part C title across forms: ${ex.title}`
          );
          seenPartCTitles.add(ex.title);
          assert.equal(
            ex.paragraphs.length,
            7,
            `${ex.id} must have exactly 7 paragraphs`
          );
          const wc = ex.paragraphs.reduce((s, p) => s + countWords(p), 0);
          assert.ok(
            wc >= 760 && wc <= 900,
            `${ex.id} Part C article word count must stay in 760..900, got ${wc}`
          );
          const extQs = form.readingPartsBCPaper.questions.filter(
            (q) => q.extractId === ex.id
          );
          assert.equal(extQs.length, 8);
          const overrideCount = extQs.filter((q) =>
            Boolean(q.clinicianKnowledgeOverrideOption)
          ).length;
          assert.ok(
            overrideCount >= 2,
            `${ex.id} must include >= 2 clinicianKnowledgeOverrideOption traps, got ${overrideCount}`
          );
        }
      }

      const partBCKeyAnswers: Record<string, string> = {};
      for (const q of form.readingPartsBCPaper.questions) {
        assert.equal(
          seenQuestionIds.has(q.id),
          false,
          `Duplicate Part BC question ID: ${q.id}`
        );
        seenQuestionIds.add(q.id);
        assert.equal(q.options.length, q.part === 'B' ? 3 : 4);
        assert.ok(q.options.includes(q.correctAnswer));
        const ext = form.readingPartsBCPaper.extracts.find(
          (e) => e.id === q.extractId
        );
        assert.ok(ext, `Missing extract ${q.extractId} for ${q.id}`);
        assert.ok(
          ext.paragraphs
            .join(' ')
            .toLowerCase()
            .includes(q.verbatimProofQuote.toLowerCase()),
          `${form.formId}:${q.id} verbatimProofQuote must appear verbatim in ${q.extractId}`
        );
        partBCKeyAnswers[q.id] = q.correctAnswer;
      }
      const partBCEval = evaluateOetReadingPartsBC(
        form.readingPartsBCPaper,
        partBCKeyAnswers
      );
      assert.equal(partBCEval.score, 22);
      assert.equal(partBCEval.total, 22);
      assert.equal(partBCEval.estimatedScaledScore, 500);
    }

    assert.equal(
      totalReceptiveItems,
      168,
      `Expected exactly 168 authored full-mock receptive items, got ${totalReceptiveItems}`
    );
  });

  it('Test 2 — 5-Profession Full-Mock Parity & Form A / Form B Wiring on Both o8-m2 & o8-m3', () => {
    const m2 = OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m2'];
    const m3 = OET_ARENA_PAPER_SETS_BY_SLOT_ID['o8-m3'];
    assert.ok(m2 && m3);

    assert.equal(m2.defaultExamForm, 'form_a');
    assert.equal(m3.defaultExamForm, 'form_b');
    assert.equal(m2.listeningPaper?.questions.length, 42);
    assert.equal(m3.listeningPaper?.questions.length, 42);
    assert.equal(m2.readingPartAPaper?.questions.length, 20);
    assert.equal(m3.readingPartAPaper?.questions.length, 20);
    assert.equal(m2.readingPartsBCPaper?.questions.length, 22);
    assert.equal(m3.readingPartsBCPaper?.questions.length, 22);

    for (const [slotId, ps] of [
      ['o8-m2', m2],
      ['o8-m3', m3],
    ] as const) {
      assert.ok(ps.examForms?.form_a, `${slotId} must expose examForms.form_a`);
      assert.ok(ps.examForms?.form_b, `${slotId} must expose examForms.form_b`);
      assert.ok(ps.writingCasePacketByProfession);
      assert.ok(ps.speakingCardsByProfession);

      for (const prof of ALL_FIVE_PROFESSIONS) {
        const pkt = ps.writingCasePacketByProfession[prof];
        assert.ok(pkt, `${slotId} missing Writing packet for ${prof}`);
        const ext = extractOetLetterBody(pkt.modelGradeALetter);
        const minW = prof === 'medicine' || prof === 'nursing' ? 180 : 165;
        const maxW = prof === 'medicine' || prof === 'nursing' ? 200 : 210;
        assert.ok(
          ext.bodyWordCount >= minW && ext.bodyWordCount <= maxW,
          `${slotId}/${prof} body words ${ext.bodyWordCount} out of ${minW}..${maxW}`
        );
        const wEval = buildDeterministicOetWritingEvaluation({
          packet: pkt,
          draftText: pkt.modelGradeALetter,
        });
        assert.equal(wEval.criteriaScores.purpose, 3);
        assert.ok(
          wEval.scaledScore >= 400,
          `${slotId}/${prof} Writing model scored ${wEval.scaledScore}`
        );

        const cards = ps.speakingCardsByProfession[prof];
        assert.ok(
          cards && cards.length === 2,
          `${slotId} missing Dual OSCE pair for ${prof}`
        );
        for (const card of cards) {
          const turns = card.exchanges.map((ex) => ({
            exchangeId: ex.id,
            transcript: ex.gradeBPlusClinicianModel,
            durationSec: 24,
            inputMode: 'voice' as const,
            phonationRatio: 0.74,
            longPauseCount: 0,
          }));
          const sEval = buildDeterministicOetSpeakingEvaluation({ card, turns });
          assert.ok(
            sEval.scaledScore >= 400 && sEval.ahpra360Ready,
            `${slotId}/${prof} OSCE card scored ${sEval.scaledScore}`
          );
        }
      }
    }
  });

  it('Test 3 — Cognitive Fatigue & Stamina Drop-Off Telemetry Engine (Q1–Q21 vs Q22–Q42 & 45s/Item Pace)', () => {
    // 1. Construct a severe Late-Half Listening drop-off: Early 20/21 (95%) -> Late 13/21 (62%) = 33pp drop
    const listeningQs = [...OET_FULL_MOCK_FORM_A.listeningPaper.questions].sort(
      (a, b) => a.questionNumber - b.questionNumber
    );
    const fatiguedAnswers: Record<string, string> = {};
    listeningQs.forEach((q, idx) => {
      const correctVal =
        q.kind === 'part_a_note_gap' ? q.acceptedAnswers[0]! : q.correctAnswer;
      const shouldBeCorrect = idx < 21 ? idx !== 0 : idx < 21 + 13;
      fatiguedAnswers[q.id] = shouldBeCorrect ? correctVal : 'WRONG_ANSWER';
    });
    const fatiguedListEval = evaluateOetListeningStudio(
      OET_FULL_MOCK_FORM_A.listeningPaper,
      fatiguedAnswers
    );

    const fatiguedTelemetry = computeOetReceptiveStaminaTelemetry({
      examForm: 'form_a',
      listeningPaper: OET_FULL_MOCK_FORM_A.listeningPaper,
      listeningResult: fatiguedListEval,
      readingPartAPaper: OET_FULL_MOCK_FORM_A.readingPartAPaper,
      partAElapsedSec: 840, // 840 / 20 = 42s/item -> meets <= 45s/item
    });

    assert.ok(fatiguedTelemetry.listeningHalfSplit);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.earlyCorrect, 20);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.earlyTotal, 21);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.earlyAccuracyPct, 95);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.lateCorrect, 13);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.lateTotal, 21);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.lateAccuracyPct, 62);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.dropOffPctPoints, 33);
    assert.equal(fatiguedTelemetry.listeningHalfSplit.fatigueDetected, true);
    assert.equal(fatiguedTelemetry.partASecondsPerItem, 42);
    assert.equal(fatiguedTelemetry.partAMeets45SecPace, true);

    // 2. Construct steady stamina: Early 19/21 (90%) -> Late 18/21 (86%) = 4pp drop -> fatigueDetected === false, slow Part A pace (1080s / 20 = 54s/item)
    const steadyAnswers: Record<string, string> = {};
    listeningQs.forEach((q, idx) => {
      const correctVal =
        q.kind === 'part_a_note_gap' ? q.acceptedAnswers[0]! : q.correctAnswer;
      const shouldBeCorrect = idx < 21 ? idx < 19 : idx < 21 + 18;
      steadyAnswers[q.id] = shouldBeCorrect ? correctVal : 'WRONG_ANSWER';
    });
    const steadyListEval = evaluateOetListeningStudio(
      OET_FULL_MOCK_FORM_A.listeningPaper,
      steadyAnswers
    );

    const steadyTelemetry = computeOetReceptiveStaminaTelemetry({
      examForm: 'form_b',
      listeningPaper: OET_FULL_MOCK_FORM_A.listeningPaper,
      listeningResult: steadyListEval,
      readingPartAPaper: OET_FULL_MOCK_FORM_B.readingPartAPaper,
      partAElapsedSec: 1080, // 54s/item -> exceeds 45s/item
    });

    assert.ok(steadyTelemetry.listeningHalfSplit);
    assert.equal(steadyTelemetry.listeningHalfSplit.fatigueDetected, false);
    assert.equal(steadyTelemetry.partASecondsPerItem, 54);
    assert.equal(steadyTelemetry.partAMeets45SecPace, false);
  });

  it('Test 4 — 12-Minute 4-Skill Clinical Diagnostic Triage & Personalized O1–O8 Prescription Engine', () => {
    assert.equal(OET_DIAGNOSTIC_TRIAGE_TIME_LIMIT_SEC, 720);
    assert.equal(OET_DIAGNOSTIC_TRIAGE_QUESTIONS.length, 12);

    const domainCounts = new Map<OetDiagnosticSkillDomain, number>();
    const genomeSet = new Set<string>();

    for (const q of OET_DIAGNOSTIC_TRIAGE_QUESTIONS) {
      domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1);
      genomeSet.add(q.errorGenomeId);
      assert.equal(q.options.length, 4);
      assert.ok(q.options.includes(q.correctAnswer));
      assert.ok(
        OET_AUTHORED_LESSONS_BY_ID[q.recommendedLessonId],
        `Triage ${q.id} recommendedLessonId ${q.recommendedLessonId} not found in OET_AUTHORED_LESSONS_BY_ID`
      );
    }

    assert.equal(domainCounts.size, 6);
    for (const [, count] of domainCounts.entries()) {
      assert.equal(count, 2, 'Each of the 6 diagnostic domains must have 2 items');
    }
    assert.equal(genomeSet.size, 12);
    for (const canonicalId of OET_CANONICAL_ERROR_GENOME_IDS) {
      assert.ok(
        genomeSet.has(canonicalId),
        `Diagnostic Triage bank missing canonical Error-Genome family ${canonicalId}`
      );
    }

    // Perfect 12/12 run
    const perfectAnswers: Record<string, string> = {};
    for (const q of OET_DIAGNOSTIC_TRIAGE_QUESTIONS) {
      perfectAnswers[q.id] = q.correctAnswer;
    }
    const perfectEval = evaluateOetDiagnosticTriage(
      perfectAnswers,
      'australia_ahpra'
    );
    assert.equal(perfectEval.correctCount, 12);
    assert.equal(perfectEval.accuracyPct, 100);
    assert.equal(perfectEval.triggeredErrorGenomeIds.length, 0);
    assert.ok(perfectEval.weakestCriteria.length >= 2);
    assert.ok(
      perfectEval.prescribedLessons.length >= 3 &&
        perfectEval.prescribedLessons.length <= 5
    );

    // Targeted Writing & Speaking miss profile
    const wsMissAnswers: Record<string, string> = { ...perfectAnswers };
    wsMissAnswers['triage-q9'] = 'WRONG';
    wsMissAnswers['triage-q10'] = 'WRONG';
    wsMissAnswers['triage-q11'] = 'WRONG';
    wsMissAnswers['triage-q12'] = 'WRONG';
    const wsEval = evaluateOetDiagnosticTriage(wsMissAnswers, 'uk_gmc');
    assert.equal(wsEval.correctCount, 8);
    assert.equal(wsEval.domainScores.writing.correct, 0);
    assert.equal(wsEval.domainScores.speaking.correct, 0);
    assert.equal(wsEval.triggeredErrorGenomeIds.length, 4);
    assert.ok(wsEval.prescribedLessons.some((p) => p.lessonId === 'o5-l1'));
    assert.ok(wsEval.prescribedLessons.some((p) => p.lessonId === 'o6-l2'));

    // Rehydration from saved weakestCriteria
    const rehydrated = buildPrescriptionFromSavedCriteria(
      wsEval.weakestCriteria
    );
    assert.ok(rehydrated.length >= 3 && rehydrated.length <= 5);
    assert.ok(rehydrated.some((p) => p.lessonId === 'o5-l1'));
  });

  it('Test 5 — Static CSS Braces, 12px Floor, Hygiene, Security & Stealth Roadmap Guardrails', () => {
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
    ]) {
      const css = readRepoFile(cssPath);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      assert.equal(
        opens,
        closes,
        `Unbalanced braces in ${cssPath}: ${opens} { vs ${closes} }`
      );
    }

    const oetCss = readRepoFile('src/app/(student)/oet/oet.css').replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    );
    const fontMatches = oetCss.match(/font-size:\s*([0-9.]+)(px|rem)/gi) ?? [];
    for (const m of fontMatches) {
      const parts = /([0-9.]+)(px|rem)/i.exec(m);
      if (!parts) continue;
      const px =
        parts[2]!.toLowerCase() === 'rem'
          ? parseFloat(parts[1]!) * 16
          : parseFloat(parts[1]!);
      assert.ok(px >= 12, `Sub-12px font size in oet.css: ${m}`);
    }

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|#4F46E5|#6366F1|#7C3AED|#8B5CF6|#9333EA|#A855F7|#FAF5FF|#581C87|#D8B4FE|--cobalt-|\bcobalt\b/i;
    const forbiddenPromptRe = /\bPrompt\b/;
    const forbiddenFutureVerticalRe =
      /\/career\b|\/pte\b|\/duolingo\b|\/olevel\b/i;

    const waveD5Files = [
      'src/types/oet.ts',
      'src/lib/oet/corpus-mock-endurance.ts',
      'src/lib/oet/diagnostic-triage.ts',
      'src/lib/oet/blueprint.ts',
      'src/lib/oet/queries.ts',
      'src/lib/oet/actions.ts',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/app/(student)/oet/oet.css',
    ];

    for (const rel of waveD5Files) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `Forbidden Cobalt/purple token in ${rel}`
      );
      assert.doesNotMatch(
        src,
        forbiddenPromptRe,
        `Forbidden "Prompt" jargon in ${rel}`
      );
      assert.doesNotMatch(
        src,
        forbiddenFutureVerticalRe,
        `Premature future vertical route in ${rel}`
      );
    }

    for (const clientFile of [
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
    ]) {
      const src = readRepoFile(clientFile);
      assert.doesNotMatch(src, /<h3[\s>]/i, `<h3> skip in ${clientFile}`);
      assert.doesNotMatch(
        src,
        /groq-grader/,
        `Server-only groq-grader imported in ${clientFile}`
      );
    }

    for (const serverFile of ['src/lib/oet/queries.ts', 'src/lib/oet/actions.ts']) {
      const src = readRepoFile(serverFile);
      assert.doesNotMatch(
        src,
        /service_role|createSupabaseAdminClient/i,
        `service_role forbidden in ${serverFile}`
      );
    }
  });
});
