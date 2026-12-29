import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { saveOlevelLessonStageAction } from '../src/lib/olevel/actions.ts';
import {
  OB7_GENRE_DOSSIERS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import {
  OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID,
  OLEVEL_RECALL_BASELINE_DRILLS,
} from '../src/lib/olevel/corpus-dossiers-arena.ts';
import { OB1_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob1.ts';
import { OB2_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob2.ts';
import { OB3_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob3.ts';
import { OB4_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob4.ts';
import { OB5_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob5.ts';
import { OB6_AUTHORED_LESSONS } from '../src/lib/olevel/corpus-ob6.ts';
import { OLEVEL_DIAGNOSTIC_ITEMS } from '../src/lib/olevel/diagnostic-triage.ts';
import {
  buildOlevelStage2ContrastSpotCheck,
  buildOlevelStage3FadedScaffold,
  computeOlevelUnlockedMaxStage,
  isOlevelStageAccessible,
} from '../src/lib/olevel/mark-scheme-math.ts';
import { OLEVEL_PAPER2_CALIBRATION_SCRIPTS } from '../src/lib/olevel/paper2-writing-evaluator.ts';
import { getDevPreviewOlevelStore } from '../src/lib/olevel/queries.ts';
import {
  auditOlevelMcqBankPsychometrics,
  permuteOlevelMcqOptions,
  type OlevelMcqAuditEntry,
} from '../src/lib/olevel/recall-scheduler.ts';
import type { OlevelAuthoredLessonEntry } from '../src/types/olevel.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function extractLessonMcqs(
  lessons: readonly OlevelAuthoredLessonEntry[]
): OlevelMcqAuditEntry[] {
  const out: OlevelMcqAuditEntry[] = [];
  for (const l of lessons) {
    const lid = l.slot.id;
    out.push({
      id: `${lid}:s1`,
      options: l.content.examinerBriefing.microCheck.options,
      correctAnswer: l.content.examinerBriefing.microCheck.correctAnswer,
    });
    for (const t of l.content.commandWordTriage.items) {
      out.push({
        id: `${lid}:s3:${t.id}`,
        options: t.options,
        correctAnswer: t.correctAnswer,
      });
    }
    for (const r of l.content.genomeRecall.items) {
      out.push({
        id: `${lid}:s5:${r.id}`,
        options: r.options,
        correctAnswer: r.correctAnswer,
      });
    }
    const bo = l.content.boardOralStudio;
    if (bo?.sloGrammarQuestions) {
      for (const q of bo.sloGrammarQuestions) {
        out.push({
          id: `${lid}:slo:${q.id}`,
          options: q.options,
          correctAnswer: q.correctAnswer,
        });
      }
    }
    if (bo?.listeningSpec?.questions) {
      for (const q of bo.listeningSpec.questions) {
        if (q.options && q.options.length > 0 && q.correctAnswer) {
          out.push({
            id: `${lid}:listen:${q.id}`,
            options: q.options,
            correctAnswer: q.correctAnswer,
          });
        }
      }
    }
  }
  return out;
}

function extractDossierArenaMcqs(): OlevelMcqAuditEntry[] {
  const out: OlevelMcqAuditEntry[] = [];
  for (const d of OB7_GENRE_DOSSIERS) {
    if (d.quickQuizCheck) {
      out.push({
        id: `${d.id}:quiz`,
        options: d.quickQuizCheck.options,
        correctAnswer: d.quickQuizCheck.correctAnswer,
      });
    }
  }
  for (const d of OLEVEL_RECALL_BASELINE_DRILLS) {
    out.push({
      id: `recall:${d.itemKey}`,
      options: d.options,
      correctAnswer: d.correctAnswer,
    });
  }
  for (const [slotId, forms] of Object.entries(
    OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID
  )) {
    for (const [formId, pack] of Object.entries(forms)) {
      if (pack.eslListeningSpec?.listeningSpec?.questions) {
        for (const q of pack.eslListeningSpec.listeningSpec.questions) {
          if (q.options && q.options.length > 0 && q.correctAnswer) {
            out.push({
              id: `${slotId}:${formId}:listen:${q.id}`,
              options: q.options,
              correctAnswer: q.correctAnswer,
            });
          }
        }
      }
      if (pack.fbiseSloGrammarSpec?.sloGrammarQuestions) {
        for (const q of pack.fbiseSloGrammarSpec.sloGrammarQuestions) {
          out.push({
            id: `${slotId}:${formId}:slo:${q.id}`,
            options: q.options,
            correctAnswer: q.correctAnswer,
          });
        }
      }
    }
  }
  return out;
}

describe('Wave OB-R2 — 341-Item MCQ Psychometric Debiasing, Sequential Stage Gating, Active Contrast/Faded Scaffolds & Mastery Integrity', () => {
  it('Test 1 — 341-Item Full-Bank Psychometric Debiasing Audit Across All 8 Corpus Groups', () => {
    const groups: Record<string, OlevelMcqAuditEntry[]> = {
      diagnostic: OLEVEL_DIAGNOSTIC_ITEMS.map((i) => ({
        id: i.id,
        options: i.options,
        correctAnswer: i.correctAnswer,
      })),
      ob1: extractLessonMcqs(OB1_AUTHORED_LESSONS),
      ob2: extractLessonMcqs(OB2_AUTHORED_LESSONS),
      ob3: extractLessonMcqs(OB3_AUTHORED_LESSONS),
      ob4: extractLessonMcqs(OB4_AUTHORED_LESSONS),
      ob5: extractLessonMcqs(OB5_AUTHORED_LESSONS),
      ob6: extractLessonMcqs(OB6_AUTHORED_LESSONS),
      dossiers_arena: extractDossierArenaMcqs(),
    };

    const allItems: OlevelMcqAuditEntry[] = [];
    for (const [groupName, items] of Object.entries(groups)) {
      allItems.push(...items);
      const report = auditOlevelMcqBankPsychometrics(items);

      assert.equal(
        report.allCorrectIncluded,
        true,
        `${groupName} has item missing correctAnswer in options: ${report.violatingItemIds.join(', ')}`
      );
      assert.equal(
        report.allOptionsUnique,
        true,
        `${groupName} has duplicate option strings: ${report.violatingItemIds.join(', ')}`
      );
      assert.equal(
        report.zeroBoilerplateDuplicateSuffixes,
        true,
        `${groupName} has duplicate trailing 5-word distractor suffix: ${report.violatingItemIds.join(', ')}`
      );
      assert.ok(
        report.firstOptionCorrectPct <= 42,
        `${groupName} firstOptionCorrectPct must be <= 42%, got ${report.firstOptionCorrectPct}%`
      );
      assert.ok(
        report.strictlyLongestCorrectPct <= 38,
        `${groupName} strictlyLongestCorrectPct must be <= 38%, got ${report.strictlyLongestCorrectPct}%`
      );
    }

    assert.ok(
      allItems.length >= 335,
      `Expected >= 335 authored MCQ items across O-Level bank, got ${allItems.length}`
    );

    const combined = auditOlevelMcqBankPsychometrics(allItems);
    assert.equal(combined.allCorrectIncluded, true);
    assert.equal(combined.allOptionsUnique, true);
    assert.equal(combined.zeroBoilerplateDuplicateSuffixes, true);
    assert.ok(combined.firstOptionCorrectPct <= 42);
    assert.ok(combined.strictlyLongestCorrectPct <= 38);
  });

  it('Test 2 — permuteOlevelMcqOptions Arity, Determinism & 6-Surface Client Wiring', () => {
    const opts3 = ['Alpha', 'Beta', 'Gamma'] as const;
    const snap3 = [...opts3];
    const p3a = permuteOlevelMcqOptions(opts3, 'ob1-l1:s1:try0');
    const p3b = permuteOlevelMcqOptions(opts3, 'ob1-l1:s1:try0');
    assert.deepEqual(opts3, snap3, 'Must not mutate original 3-option array');
    assert.deepEqual(p3a, p3b, 'Identical seeds must yield identical order');
    assert.deepEqual([...p3a].sort(), [...opts3].sort());

    const opts4 = ['One', 'Two', 'Three', 'Four'] as const;
    const p4a = permuteOlevelMcqOptions(opts4, 'diag:ob-diag-01:run1');
    const p4b = permuteOlevelMcqOptions(opts4, 'diag:ob-diag-01:run1');
    assert.deepEqual(p4a, p4b);
    assert.deepEqual([...p4a].sort(), [...opts4].sort());

    // Varied seeds must produce multiple distinct permutations across 12 runs
    const seenOrders = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      seenOrders.add(
        permuteOlevelMcqOptions(opts4, `seed-variation-${i}`).join('|')
      );
    }
    assert.ok(seenOrders.size >= 4, 'Expected distinct permutations across seeds');

    // Verify all 6 UI MCQ surfaces wire permuteOlevelMcqOptions
    const wiredSurfaces = [
      'src/components/features/olevel/OlevelHubClient.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx',
      'src/components/features/olevel/OlevelDossierPageClient.tsx',
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx',
    ];
    for (const rel of wiredSurfaces) {
      assert.match(
        readRepoFile(rel),
        /permuteOlevelMcqOptions\(/,
        `${rel} must permute MCQ options via permuteOlevelMcqOptions`
      );
    }
  });

  it('Test 3 — Sequential Stage Gating, Stage 2 Active Spot-Check & Stage 3 Faded Analytical Scaffold Across All 40 Lessons', () => {
    assert.equal(computeOlevelUnlockedMaxStage([]), 0);
    assert.equal(computeOlevelUnlockedMaxStage([0]), 1);
    assert.equal(computeOlevelUnlockedMaxStage([0, 1]), 2);
    assert.equal(computeOlevelUnlockedMaxStage([0, 1, 2]), 3);
    assert.equal(computeOlevelUnlockedMaxStage([0, 1, 2, 3]), 4);
    assert.equal(computeOlevelUnlockedMaxStage([0, 1, 2, 3, 4]), 4);

    assert.equal(isOlevelStageAccessible(0, []), true);
    assert.equal(isOlevelStageAccessible(1, []), false);
    assert.equal(isOlevelStageAccessible(4, []), false);
    assert.equal(isOlevelStageAccessible(1, [0]), true);
    assert.equal(isOlevelStageAccessible(2, [0]), false);
    assert.equal(isOlevelStageAccessible(3, [0, 1, 2]), true);
    assert.equal(isOlevelStageAccessible(4, [0, 1, 2]), false);
    assert.equal(isOlevelStageAccessible(4, [0, 1, 2, 3]), true);
    assert.equal(isOlevelStageAccessible(-1, [0, 1, 2, 3, 4]), false);
    assert.equal(isOlevelStageAccessible(5, [0, 1, 2, 3, 4]), false);

    // Every one of the 40 authored lessons builds valid Stage 2 Spot-Check and Stage 3 Faded Frame
    const allLessons = Object.values(OLEVEL_AUTHORED_LESSONS_BY_ID);
    assert.equal(allLessons.length, 40);

    for (const lesson of allLessons) {
      const s2 = buildOlevelStage2ContrastSpotCheck(lesson);
      assert.equal(s2.options.length, 3, `${lesson.slot.id} Stage 2 must have 3 options`);
      assert.equal(
        new Set(s2.options.map((o) => o.trim())).size,
        3,
        `${lesson.slot.id} Stage 2 options must be unique`
      );
      assert.ok(
        s2.options.includes(s2.correctAnswer),
        `${lesson.slot.id} Stage 2 options must include correctAnswer`
      );
      assert.ok(s2.correctAnswer.trim().length > 10);

      const s3 = buildOlevelStage3FadedScaffold(lesson);
      assert.equal(s3.options.length, 3, `${lesson.slot.id} Stage 3 faded frame must have 3 options`);
      assert.equal(
        new Set(s3.options.map((o) => o.trim())).size,
        3,
        `${lesson.slot.id} Stage 3 faded options must be unique`
      );
      assert.ok(
        s3.options.includes(s3.correctAnswer),
        `${lesson.slot.id} Stage 3 faded options must include correctAnswer`
      );
      assert.ok(
        s3.fadedStemWithBlank.includes('[ ______ ]'),
        `${lesson.slot.id} Stage 3 faded stem must include [ ______ ]`
      );
    }
  });

  it('Test 4 — Paper 2 Mastery Integrity: Blind Calibration & Redline Surgery Cannot Bypass Timed Studio Essay Writing', async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const savedAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const savedGroq = process.env.GROQ_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.GROQ_API_KEY;

    try {
      const lessonId = 'ob4-l2';
      const store = getDevPreviewOlevelStore();
      delete store.progressByLessonId[lessonId];

      const lesson = OLEVEL_AUTHORED_LESSONS_BY_ID[lessonId]!;
      assert.ok(lesson.content.paper2Studio, 'ob4-l2 must define paper2Studio');
      const p2Spec = lesson.content.paper2Studio!;

      // 1. 100%-accurate Blind Calibration submission must NOT unlock Stage 4 Mastery
      const calScript = OLEVEL_PAPER2_CALIBRATION_SCRIPTS[0]!;
      const calRes = await saveOlevelLessonStageAction({
        lessonId,
        moduleId: 'ob4',
        stageIndex: 3,
        examTrack: 'cambridge_1123',
        paper2Submission: {
          activeTab: 'blind_calibration',
          calibrationScriptId: calScript.id,
          guessedReadingOrContentMarks: calScript.officialReadingOrContentMarks,
          guessedWritingOrStyleMarks: calScript.officialWritingOrStyleMarks,
          selectedRationale: calScript.correctRationale,
        },
      });
      assert.equal(calRes.ok, true);
      assert.equal(calRes.calibrationOrRedlinePassed, true);
      assert.equal(calRes.requiresTimedStudioForMastery, true);
      assert.equal(calRes.stagePassed, false);
      assert.equal(calRes.completedStages.includes(3), false);
      assert.equal(store.progressByLessonId[lessonId]?.masteryPassed, false);

      // 2. 100%-repaired Redline Surgery submission must NOT unlock Stage 4 Mastery
      const redlineRes = await saveOlevelLessonStageAction({
        lessonId,
        moduleId: 'ob4',
        stageIndex: 3,
        examTrack: 'cambridge_1123',
        paper2Submission: {
          activeTab: 'redline_surgery',
          redlineDraftText: p2Spec.redlineChallenge.upgradedBand5Reference,
        },
      });
      assert.equal(redlineRes.ok, true);
      assert.equal(redlineRes.calibrationOrRedlinePassed, true);
      assert.equal(redlineRes.requiresTimedStudioForMastery, true);
      assert.equal(redlineRes.stagePassed, false);
      assert.equal(redlineRes.completedStages.includes(3), false);
      assert.equal(store.progressByLessonId[lessonId]?.masteryPassed, false);

      // 3. Authentic Timed Studio essay submission DOES unlock Stage 4 Mastery
      const timedRes = await saveOlevelLessonStageAction({
        lessonId,
        moduleId: 'ob4',
        stageIndex: 3,
        examTrack: 'cambridge_1123',
        paper2Submission: {
          activeTab: 'timed_studio',
          draftText: p2Spec.directedSpec!.modelBand5Script,
        },
      });
      assert.equal(timedRes.ok, true);
      assert.equal(timedRes.requiresTimedStudioForMastery, undefined);
      assert.equal(timedRes.stagePassed, true);
      assert.equal(timedRes.completedStages.includes(3), true);
      assert.equal(store.progressByLessonId[lessonId]?.masteryPassed, true);
    } finally {
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
      if (savedAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = savedAnon;
      if (savedGroq !== undefined) process.env.GROQ_API_KEY = savedGroq;
    }
  });

  it('Test 5 — Model-Answer Reveal Locks, Sequential UI Wiring, Zero globals.css Diff, CSS Floor & RLS-Only Security Audit', () => {
    // 1. Model-Answer Reveal Lock present across all 5 studio surfaces
    const revealLockedFiles = [
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx',
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx',
      'src/components/features/olevel/OlevelDossierPageClient.tsx',
    ];
    for (const rel of revealLockedFiles) {
      assert.match(
        readRepoFile(rel),
        /olevel-model-lock-note/,
        `${rel} must lock model reveal behind first graded attempt with .olevel-model-lock-note`
      );
    }

    const wsSrc = readRepoFile(
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'
    );
    assert.match(wsSrc, /olevel-spotcheck-card/);
    assert.match(wsSrc, /olevel-faded-frame-card/);
    assert.match(wsSrc, /isOlevelStageAccessible/);
    assert.match(wsSrc, /is-locked/);

    const p2Src = readRepoFile(
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx'
    );
    assert.match(p2Src, /olevel-calibration-bridge-banner/);

    // 2. globals.css untouched (<14,450 lines, 0 diff, balanced braces) & olevel.css clean
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(globalsCss.split('\n').length < 14450);
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length
    );
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must have 0 diff lines');

    const olevelCss = readRepoFile('src/app/(student)/olevel/olevel.css');
    assert.equal(
      (olevelCss.match(/\{/g) ?? []).length,
      (olevelCss.match(/\}/g) ?? []).length
    );
    assert.doesNotMatch(olevelCss, /font-size:\s*(?:[0-9]|1[01])px\b/);
    assert.doesNotMatch(olevelCss, /font-size:\s*0\.(?:[0-6]\d?|7[0-4])rem\b/);

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    assert.doesNotMatch(olevelCss, forbiddenColorRe);

    const modifiedUiFiles = [
      'src/components/features/olevel/OlevelHubClient.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx',
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx',
      'src/components/features/olevel/OlevelDossierPageClient.tsx',
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx',
    ];
    for (const rel of modifiedUiFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(src, /<h3\b/i, `${rel} must contain zero <h3> tags`);
      assert.doesNotMatch(src, forbiddenColorRe, `${rel} must contain zero Cobalt/purple tokens`);

      const addedLines = execSync(`git diff -U0 -- "${rel}"`, {
        encoding: 'utf8',
      })
        .split('\n')
        .filter((line) => line.startsWith('+') && !line.startsWith('+++'));
      const addedInlineStyle = addedLines.filter((l) => /style=\{\{/.test(l));
      assert.equal(
        addedInlineStyle.length,
        0,
        `${rel} must not add new inline style={{...}} attributes`
      );
    }

    // 3. Strictly RLS-only across all src/lib/olevel/* files
    const olevelLibDir = path.resolve(process.cwd(), 'src/lib/olevel');
    for (const entry of fs.readdirSync(olevelLibDir)) {
      if (!entry.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(olevelLibDir, entry), 'utf8');
      assert.doesNotMatch(
        content,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `src/lib/olevel/${entry} must remain strictly RLS-only`
      );
    }
  });
});
