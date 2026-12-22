import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_SPECIALTY_DOSSIERS,
  OET_DIAGNOSTIC_BASELINE_DRILLS,
  OET_MODULE_CATALOG,
} from '../src/lib/oet/blueprint.ts';
import { evaluateOetListeningStudio } from '../src/lib/oet/listening-evaluator.ts';
import {
  evaluateOetReadingPartA,
  evaluateOetReadingPartsBC,
} from '../src/lib/oet/reading-evaluator.ts';
import {
  computeNextOetRecallState,
  normalizeOetErrorGenomeId,
  OET_CANONICAL_ERROR_GENOME_IDS,
  OET_SPACED_INTERVALS_DAYS,
  permuteOetRecallOptions,
  summarizeOetRecallVaultMetrics,
} from '../src/lib/oet/recall-scheduler.ts';
import { buildDeterministicOetSpeakingEvaluation } from '../src/lib/oet/speaking-evaluator.ts';
import {
  buildDeterministicOetWritingEvaluation,
  extractOetLetterBody,
} from '../src/lib/oet/writing-evaluator.ts';
import type { OetRecallQueueItem } from '../src/types/oet.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OET-5 — O7 12-Specialty Dossiers, O8 Spaced Error-Genome Vault & 6-Mode Mock Arena', () => {
  it('Test 1 — Post-Wave-OET-6 Graduation Contract, Route-Scoped CSS, Heading Hygiene & Server-Only Groq Boundary', () => {
    // Clutter-free entry surfaces stay free of unrequested /oet banners
    const clutterFreeEntryFiles = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const file of clutterFreeEntryFiles) {
      const src = readRepoFile(file);
      assert.doesNotMatch(
        src,
        /\/oet\b|\bOET\b/,
        `Entry clutter contract breached in ${file}`
      );
    }

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsBlock = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:[\s\S]*?\];/
    );
    assert.ok(examsBlock, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    assert.ok(
      examsBlock[0].indexOf("href: '/ielts'") > 0 &&
        examsBlock[0].indexOf("href: '/oet'") >
          examsBlock[0].indexOf("href: '/ielts'"),
      'Topbar EXAMS_DROPDOWN_ITEMS must keep /ielts strictly before /oet'
    );
    assert.doesNotMatch(
      topbar,
      /\/career|\/interviews|\/pte\b|\/duolingo|\/olevel|\/board-prep/i
    );

    // oet.css balanced braces, >= 12px floor, zero Cobalt/purple
    const oetCss = readRepoFile('src/app/(student)/oet/oet.css');
    assert.equal(
      (oetCss.match(/\{/g) || []).length,
      (oetCss.match(/\}/g) || []).length,
      'oet.css braces must balance'
    );
    const cssClean = oetCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const sub12Px = [...cssClean.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter(
      (m) => m[1] !== undefined && parseFloat(m[1]) < 12
    );
    const sub12Rem = [...cssClean.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/g)].filter(
      (m) => m[1] !== undefined && parseFloat(m[1]) < 0.75
    );
    assert.deepEqual(sub12Px, [], 'oet.css must enforce >= 12px floor');
    assert.deepEqual(sub12Rem, [], 'oet.css must enforce >= 0.75rem floor');

    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    const forbiddenPromptRe = /\bPrompt\b/;

    const oetWave5Files = [
      'src/app/(student)/oet/oet.css',
      'src/lib/oet/recall-scheduler.ts',
      'src/lib/oet/corpus-dossiers-arena.ts',
      'src/lib/oet/queries.ts',
      'src/lib/oet/actions.ts',
      'src/app/(student)/oet/simulations/[slotId]/page.tsx',
      'src/components/features/oet/OetRecallVaultClient.tsx',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
    ];

    for (const rel of oetWave5Files) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `Forbidden Cobalt/purple token found in ${rel}`
      );
      assert.doesNotMatch(
        src,
        forbiddenPromptRe,
        `Forbidden "Prompt" jargon found in ${rel}`
      );
    }

    // Zero <h3 heading skips & zero server-only Groq grader imports in client components
    for (const clientPath of [
      'src/components/features/oet/OetRecallVaultClient.tsx',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
    ]) {
      const src = readRepoFile(clientPath);
      assert.doesNotMatch(
        src,
        /<h3\b/i,
        `${clientPath} must not skip heading hierarchy with <h3>`
      );
      assert.doesNotMatch(
        src,
        /writing-groq-grader|speaking-groq-grader/,
        `${clientPath} must NEVER import server-only Groq graders directly`
      );
    }

    // Zero service_role usage in RLS-scoped queries & actions
    for (const serverPath of ['src/lib/oet/queries.ts', 'src/lib/oet/actions.ts']) {
      const src = readRepoFile(serverPath);
      assert.doesNotMatch(
        src,
        /service_role|createSupabaseAdminClient/i,
        `${serverPath} must strictly use RLS-scoped createSupabaseServerClient()`
      );
    }
  });

  it('Test 2 — Spaced Clinical Error-Genome Scheduler (1d -> 3d -> 7d -> 14d, Reset-on-Miss & Deterministic Permutation)', () => {
    assert.deepEqual([...OET_SPACED_INTERVALS_DAYS], [1, 3, 7, 14]);
    assert.equal(OET_CANONICAL_ERROR_GENOME_IDS.length, 12);

    const baseMs = Date.parse('2026-10-18T10:00:00.000Z');
    const step1 = computeNextOetRecallState({
      currentIntervalIndex: 0,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step1.nextIntervalIndex, 1);
    assert.equal(step1.nextIntervalDays, 3);
    assert.equal(step1.mastered, false);

    const step2 = computeNextOetRecallState({
      currentIntervalIndex: 1,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step2.nextIntervalIndex, 2);
    assert.equal(step2.nextIntervalDays, 7);
    assert.equal(step2.mastered, false);

    const step3 = computeNextOetRecallState({
      currentIntervalIndex: 2,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step3.nextIntervalIndex, 3);
    assert.equal(step3.nextIntervalDays, 14);
    assert.equal(step3.mastered, false);

    const step4 = computeNextOetRecallState({
      currentIntervalIndex: 3,
      wasCorrect: true,
      nowMs: baseMs,
    });
    assert.equal(step4.nextIntervalIndex, 3);
    assert.equal(step4.nextIntervalDays, 14);
    assert.equal(step4.mastered, true);

    // Wrong answer at ANY stage resets immediately to 1d (index 0), mastered: false
    const reset = computeNextOetRecallState({
      currentIntervalIndex: 3,
      wasCorrect: false,
      nowMs: baseMs,
    });
    assert.equal(reset.nextIntervalIndex, 0);
    assert.equal(reset.nextIntervalDays, 1);
    assert.equal(reset.mastered, false);

    // Canonical normalization across all 12 families + EG-OET code prefixes
    for (let i = 0; i < OET_CANONICAL_ERROR_GENOME_IDS.length; i += 1) {
      const id = OET_CANONICAL_ERROR_GENOME_IDS[i]!;
      assert.equal(normalizeOetErrorGenomeId(id), id);
      const code = `EG-OET-${String(i + 1).padStart(2, '0')}`;
      assert.equal(normalizeOetErrorGenomeId(code), id);
    }

    // Deterministic FNV-1a permutation preserves all 4 exact options
    const opts: [string, string, string, string] = [
      'Option Alpha',
      'Option Beta',
      'Option Gamma',
      'Option Delta',
    ];
    const p1 = permuteOetRecallOptions(opts, 'card-1:0');
    const p2 = permuteOetRecallOptions(opts, 'card-1:0');
    assert.deepEqual(p1, p2);
    assert.deepEqual([...p1].sort(), [...opts].sort());

    // Vault metrics summary
    const sampleItems: OetRecallQueueItem[] = [
      { ...OET_DIAGNOSTIC_BASELINE_DRILLS[0]!, mastered: false, isDueNow: true },
      { ...OET_DIAGNOSTIC_BASELINE_DRILLS[0]!, id: 'dup-0', mastered: false, isDueNow: false },
      { ...OET_DIAGNOSTIC_BASELINE_DRILLS[2]!, mastered: true, isDueNow: false },
    ];
    const summary = summarizeOetRecallVaultMetrics(sampleItems);
    assert.equal(summary.totalQueued, 3);
    assert.equal(summary.dueNowCount, 1);
    assert.equal(summary.activeLearningCount, 2);
    assert.equal(summary.masteredCount, 1);
    assert.equal(summary.topWeakFamilyId, 'eg_oet_01_jargon_leakage');
  });

  it('Test 3 — Complete O7 12-Specialty Dossiers (144 Lay Pairs, Pharmacology Safety Rules & Quizzes)', () => {
    const o7 = OET_MODULE_CATALOG.find((m) => m.id === 'o7');
    assert.ok(o7?.specialtyDossiers);
    assert.equal(o7.specialtyDossiers.length, 12);
    assert.equal(OET_AUTHORED_SPECIALTY_DOSSIERS.length, 12);

    let totalPairs = 0;
    let femaleVoices = 0;
    let maleVoices = 0;

    for (const dossier of o7.specialtyDossiers) {
      assert.equal(
        dossier.contentStatus,
        'authored',
        `${dossier.id} must be authored`
      );
      assert.equal(
        dossier.previewPairs.length,
        4,
        `${dossier.id} preserves 4 previewPairs`
      );
      assert.ok(
        dossier.pairs.length >= 12,
        `${dossier.id} must have >= 12 lay pairs, got ${dossier.pairs.length}`
      );
      totalPairs += dossier.pairs.length;

      for (const pair of dossier.pairs) {
        if (pair.speakerGender === 'female') femaleVoices += 1;
        else maleVoices += 1;
        assert.ok(pair.biomedicalTerm.trim().length > 2);
        assert.ok(pair.patientLayPhrase.trim().length > 8);
        assert.ok(pair.gradedModalFrame.trim().length > 12);
      }

      assert.ok(
        dossier.pharmacologySafetyRule.trim().length >= 30,
        `${dossier.id} must provide a detailed pharmacologySafetyRule`
      );
      assert.equal(dossier.quickQuizCheck.options.length, 3);
      assert.ok(
        dossier.quickQuizCheck.options.includes(
          dossier.quickQuizCheck.correctAnswer
        ),
        `${dossier.id} quickQuizCheck correctAnswer must appear in options`
      );
      assert.ok(dossier.quickQuizCheck.explanation.trim().length >= 20);
    }

    assert.ok(totalPairs >= 144, `Expected >= 144 O7 pairs, got ${totalPairs}`);
    assert.ok(femaleVoices >= 50 && maleVoices >= 50);
  });

  it('Test 4 — Complete O8 6-Mode Mock & Blitz Arena (100% of O1–O8 Live, Zero Upcoming/Preview Items)', () => {
    // Verify 100% of O1–O8 catalog items are authored (zero upcoming or preview_ready!)
    for (const mod of OET_MODULE_CATALOG) {
      for (const lesson of mod.lessons ?? []) {
        assert.equal(
          lesson.contentStatus,
          'authored',
          `Lesson ${lesson.id} must be authored`
        );
      }
      for (const dossier of mod.specialtyDossiers ?? []) {
        assert.equal(
          dossier.contentStatus,
          'authored',
          `Dossier ${dossier.id} must be authored`
        );
      }
      for (const slot of mod.mockSlots ?? []) {
        assert.equal(
          slot.contentStatus,
          'authored',
          `Arena slot ${slot.id} must be authored`
        );
      }
    }

    // o8-m1 provides all 12 canonical Error-Genome baseline drills
    assert.equal(OET_DIAGNOSTIC_BASELINE_DRILLS.length, 12);
    const coveredFamilies = new Set(
      OET_DIAGNOSTIC_BASELINE_DRILLS.map((d) => d.errorGenomeTag)
    );
    assert.equal(coveredFamilies.size, 12);
    for (const drill of OET_DIAGNOSTIC_BASELINE_DRILLS) {
      assert.equal(drill.options.length, 4);
      assert.ok(drill.options.includes(drill.correctAnswer));
    }

    // Validate o8-m2, o8-m3, o8-m4, o8-m5, o8-m6 against official evaluators
    for (const slotId of ['o8-m2', 'o8-m3', 'o8-m4', 'o8-m5', 'o8-m6']) {
      const ps = OET_ARENA_PAPER_SETS_BY_SLOT_ID[slotId];
      assert.ok(ps, `Missing paperSet for ${slotId}`);

      if (slotId === 'o8-m2' || slotId === 'o8-m3') {
        assert.ok(ps.listeningPaper, `${slotId} requires listeningPaper`);
        assert.ok(ps.readingPartAPaper, `${slotId} requires readingPartAPaper`);
        assert.ok(
          ps.readingPartsBCPaper,
          `${slotId} requires readingPartsBCPaper`
        );
        assert.ok(
          ps.writingCasePacketByProfession,
          `${slotId} requires writingCasePacketByProfession`
        );
        assert.ok(
          ps.speakingCardsByProfession,
          `${slotId} requires speakingCardsByProfession`
        );
      }

      if (ps.listeningPaper) {
        assert.equal(ps.listeningPaper.singlePlayEnforced, true);
        const keyAnswers: Record<string, string> = {};
        for (const q of ps.listeningPaper.questions) {
          if (q.kind === 'part_bc_mcq') {
            assert.equal(q.options.length, 3, `Listening ${q.id} must have 3 options`);
            keyAnswers[q.id] = q.correctAnswer;
          } else {
            keyAnswers[q.id] = q.acceptedAnswers[0]!;
          }
        }
        const ev = evaluateOetListeningStudio(ps.listeningPaper, keyAnswers);
        assert.equal(ev.score, ev.total);
        assert.equal(ev.estimatedScaledScore, 500);
      }

      if (ps.readingPartAPaper) {
        if (slotId === 'o8-m4') {
          assert.ok(
            ps.readingPartAPaper.questions.length >= 16,
            `o8-m4 blitz must have >= 16 questions`
          );
        }
        const keyAnswers: Record<string, string> = {};
        for (const q of ps.readingPartAPaper.questions) {
          const textBlock = ps.readingPartAPaper.texts.find(
            (t) => t.id === q.sourceTextId
          );
          assert.ok(textBlock);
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
            `Part A proof quote must be verbatim substring on ${slotId}:${q.id}`
          );
          keyAnswers[q.id] = q.acceptedVerbatimAnswers[0]!;
        }
        const ev = evaluateOetReadingPartA(ps.readingPartAPaper, keyAnswers);
        assert.equal(ev.score, ev.total);
        assert.equal(ev.estimatedScaledScore, 500);
      }

      if (ps.readingPartsBCPaper) {
        const keyAnswers: Record<string, string> = {};
        for (const q of ps.readingPartsBCPaper.questions) {
          assert.equal(
            q.options.length,
            q.part === 'B' ? 3 : 4,
            `Reading ${q.id} option count mismatch`
          );
          const ext = ps.readingPartsBCPaper.extracts.find(
            (e) => e.id === q.extractId
          );
          assert.ok(ext);
          assert.ok(
            ext.paragraphs
              .join(' ')
              .toLowerCase()
              .includes(q.verbatimProofQuote.toLowerCase()),
            `Part B/C proof quote must be verbatim substring on ${slotId}:${q.id}`
          );
          keyAnswers[q.id] = q.correctAnswer;
        }
        const ev = evaluateOetReadingPartsBC(ps.readingPartsBCPaper, keyAnswers);
        assert.equal(ev.score, ev.total);
      }

      if (ps.writingCasePacketByProfession) {
        for (const prof of ['medicine', 'nursing'] as const) {
          const pkt = ps.writingCasePacketByProfession[prof];
          assert.ok(pkt.caseNotes.length >= 10);
          const ext = extractOetLetterBody(pkt.modelGradeALetter);
          assert.ok(
            ext.bodyWordCount >= 180 && ext.bodyWordCount <= 200,
            `${slotId} ${prof} model body words must stay within 180..200, got ${ext.bodyWordCount}`
          );
          const ev = buildDeterministicOetWritingEvaluation({
            packet: pkt,
            draftText: pkt.modelGradeALetter,
          });
          assert.equal(ev.criteriaScores.purpose, 3);
          assert.ok(
            ev.scaledScore >= 400,
            `${slotId} ${prof} model must score >= 400, got ${ev.scaledScore}`
          );
        }
      }

      if (ps.speakingCardsByProfession) {
        for (const prof of ['medicine', 'nursing'] as const) {
          const [card1, card2] = ps.speakingCardsByProfession[prof];
          for (const card of [card1, card2]) {
            assert.ok(card.exchanges.length >= 3);
            assert.ok(card.interlocutorSecretBrief.trim().length >= 30);
            const turns = card.exchanges.map((ex) => ({
              exchangeId: ex.id,
              transcript: ex.gradeBPlusClinicianModel,
              durationSec: 32,
              inputMode: 'voice' as const,
              phonationRatio: 0.65,
              longPauseCount: 0,
            }));
            const ev = buildDeterministicOetSpeakingEvaluation({ card, turns });
            assert.ok(
              ev.scaledScore >= 400 && ev.ahpra360Ready,
              `${slotId} ${prof} OSCE card must score >= 400 & ahpra360Ready, got ${ev.scaledScore}`
            );
          }
        }
      }
    }
  });
});
