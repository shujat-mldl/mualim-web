import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  reviewOlevelRecallItemAction,
  submitOlevelDossierForgeAction,
} from '../src/lib/olevel/actions.ts';
import {
  filterOlevelCatalogForTrack as blueprintFilterCatalog,
  getOlevelHubCatalogData,
  isOlevelLessonRelevantToTrack as blueprintIsRelevant,
  OB7_GENRE_DOSSIERS,
} from '../src/lib/olevel/blueprint.ts';
import { evaluateOlevelDossierForgeAttempt as corpusEvaluateForge } from '../src/lib/olevel/corpus-dossiers-arena.ts';
import {
  buildOlevelGenerativeRecallChallenge,
  evaluateOlevelDossierForgeAttempt,
  evaluateOlevelGenerativeRecallRewrite,
  OLEVEL_GENERATIVE_REPAIR_CHALLENGES,
} from '../src/lib/olevel/dossier-evaluator.ts';
import {
  filterOlevelCatalogForTrack,
  OLEVEL_ERROR_GENOME_FAMILIES,
} from '../src/lib/olevel/mark-scheme-math.ts';
import {
  getCompletedOlevelDossierIds,
  getDevPreviewOlevelStore,
  getStudentOlevelRecallQueue,
} from '../src/lib/olevel/queries.ts';
import {
  aggregateTeacherCohortAnalytics,
  buildTeacherCohortCsv,
} from '../src/lib/teacher/analytics.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function countUrduChars(text: string): number {
  return (text.match(/[\u0600-\u06FF]/g) ?? []).length;
}

describe('Wave OB-R5 — Zero-Corpus Client Bundle Split, Zero-Migration OB7 Forge Persistence, Generative Recall Rungs 2–3, Nastaliq Glosses & Teacher Cohort Genome Telemetry', () => {
  it('Test 1 — Zero-Corpus Client JS Bundle Split Audit & Backward-Compatible Server Re-Exports', () => {
    const olevelCompDir = path.resolve(
      process.cwd(),
      'src/components/features/olevel'
    );
    const compFiles = fs
      .readdirSync(olevelCompDir)
      .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
    assert.ok(compFiles.length >= 6);

    const forbiddenClientCorpusImportRe =
      /from\s+['"][^'"]*(?:corpus-dossiers-arena|corpus-ob[1-6]|\/blueprint)['"]/;

    for (const file of compFiles) {
      const src = fs.readFileSync(path.join(olevelCompDir, file), 'utf8');
      assert.doesNotMatch(
        src,
        forbiddenClientCorpusImportRe,
        `Client component ${file} must NOT import heavy corpus-* or blueprint modules`
      );
    }

    const dossierClientSrc = readRepoFile(
      'src/components/features/olevel/OlevelDossierPageClient.tsx'
    );
    assert.match(
      dossierClientSrc,
      /from\s+['"]@\/lib\/olevel\/dossier-evaluator['"]/
    );

    const hubClientSrc = readRepoFile(
      'src/components/features/olevel/OlevelHubClient.tsx'
    );
    assert.match(
      hubClientSrc,
      /filterOlevelCatalogForTrack[\s\S]*?from\s+['"]@\/lib\/olevel\/mark-scheme-math['"]/
    );

    // dossier-evaluator.ts itself must remain strictly pure (ZERO corpus/blueprint imports)
    const dossierEvalSrc = readRepoFile('src/lib/olevel/dossier-evaluator.ts');
    assert.doesNotMatch(
      dossierEvalSrc,
      /from\s+['"][^'"]*(?:corpus-dossiers-arena|corpus-ob[1-6]|blueprint)[^'"]*['"]/
    );

    // Backward-compatible re-exports on blueprint.ts and corpus-dossiers-arena.ts
    assert.equal(corpusEvaluateForge, evaluateOlevelDossierForgeAttempt);
    assert.equal(blueprintFilterCatalog, filterOlevelCatalogForTrack);
    assert.equal(typeof blueprintIsRelevant, 'function');

    const catalog = getOlevelHubCatalogData();
    assert.equal(
      filterOlevelCatalogForTrack(catalog, 'cambridge_1123').totalSkillLessons,
      28
    );
    assert.equal(
      filterOlevelCatalogForTrack(catalog, 'igcse_0500').totalSkillLessons,
      31
    );
    assert.equal(
      filterOlevelCatalogForTrack(catalog, 'igcse_0510').totalSkillLessons,
      17
    );
    assert.equal(
      filterOlevelCatalogForTrack(catalog, 'pak_fbise_bise').totalSkillLessons,
      18
    );
  });

  it('Test 2 — All 12 Error-Genomes Mapped 1-to-1 to Valid OB7 Dossiers & Generative Repair Challenges', () => {
    const validDossierIds = new Set(OB7_GENRE_DOSSIERS.map((d) => d.id));
    assert.equal(validDossierIds.size, 12);
    assert.equal(OLEVEL_ERROR_GENOME_FAMILIES.length, 12);

    for (const family of OLEVEL_ERROR_GENOME_FAMILIES) {
      assert.ok(
        validDossierIds.has(family.primaryDossierId),
        `${family.id} primaryDossierId (${family.primaryDossierId}) must exist in OB7_GENRE_DOSSIERS`
      );

      const challenge = OLEVEL_GENERATIVE_REPAIR_CHALLENGES[family.id];
      assert.ok(
        challenge,
        `Missing generative repair challenge for ${family.id}`
      );
      assert.equal(challenge.errorGenomeId, family.id);
      assert.equal(
        challenge.dossierId,
        family.primaryDossierId,
        `${family.id} challenge dossierId must match primaryDossierId`
      );

      const passEval = evaluateOlevelGenerativeRecallRewrite(
        family.id,
        challenge.forgeSpec.modelUpgradeLine
      );
      assert.equal(
        passEval.passed,
        true,
        `${family.id} modelUpgradeLine must pass: ${passEval.feedback}`
      );

      const failEval = evaluateOlevelGenerativeRecallRewrite(
        family.id,
        challenge.flawedDraftLine
      );
      assert.equal(
        failEval.passed,
        false,
        `${family.id} flawedDraftLine must fail generative rewrite evaluation`
      );
    }
  });

  it('Test 3 — Zero-Migration OB7 Dossier Forge Persistence & Recall Vault Seeding', async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const savedAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const store = getDevPreviewOlevelStore();
    delete store.recallItemsByKey['ob7-d6::dossier-forge'];

    try {
      const ob7d6 = OB7_GENRE_DOSSIERS.find((d) => d.id === 'ob7-d6')!;
      assert.ok(ob7d6?.activeForge);

      // 1. Failing forge attempt seeds 1d recall item in ob7-d6::dossier-forge
      const failRes = await submitOlevelDossierForgeAction({
        dossierId: 'ob7-d6',
        forgeDraft: ob7d6.activeForge.flawedDraftLine,
      });
      assert.equal(failRes.ok, true);
      assert.equal(failRes.evaluation?.passed, false);
      assert.equal(failRes.forgeMastered, false);
      assert.equal(failRes.queuedToRecallVault, true);

      const seededRecord = store.recallItemsByKey['ob7-d6::dossier-forge'];
      assert.ok(seededRecord);
      assert.equal(seededRecord.errorGenomeTag, 'EG-OB-08');
      assert.equal(seededRecord.intervalIndex, 0);
      assert.equal(seededRecord.intervalDays, 1);
      assert.equal(seededRecord.mastered, false);

      // Hydrates cleanly inside getStudentOlevelRecallQueue() with 4-option recall card
      const queue = await getStudentOlevelRecallQueue();
      const hydrated = queue.find(
        (it) => it.lessonId === 'ob7-d6' && it.itemKey === 'dossier-forge'
      );
      assert.ok(hydrated, 'Seeded ob7-d6::dossier-forge must appear in recall queue');
      assert.equal(hydrated.errorGenomeTag, 'EG-OB-08');
      assert.equal(hydrated.options.length, 4);
      assert.ok(hydrated.options.includes(hydrated.correctAnswer));

      // 2. Passing forge attempt marks ob7-d6::dossier-forge mastered: true
      const passRes = await submitOlevelDossierForgeAction({
        dossierId: 'ob7-d6',
        forgeDraft: ob7d6.activeForge.modelUpgradeLine,
      });
      assert.equal(passRes.ok, true);
      assert.equal(passRes.evaluation?.passed, true);
      assert.equal(passRes.forgeMastered, true);
      assert.equal(passRes.queuedToRecallVault, false);

      const completedIds = await getCompletedOlevelDossierIds();
      assert.ok(
        completedIds.includes('ob7-d6'),
        'Mastered ob7-d6 must appear in getCompletedOlevelDossierIds()'
      );

      // 3. Subsequent failing retry preserves existing mastered status
      const retryFailRes = await submitOlevelDossierForgeAction({
        dossierId: 'ob7-d6',
        forgeDraft: ob7d6.activeForge.flawedDraftLine,
      });
      assert.equal(retryFailRes.ok, true);
      assert.equal(retryFailRes.forgeMastered, true);
      assert.equal(retryFailRes.queuedToRecallVault, false);
    } finally {
      delete store.recallItemsByKey['ob7-d6::dossier-forge'];
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
      if (savedAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = savedAnon;
    }
  });

  it('Test 4 — Spaced Recall Rungs 2–3 (3d / 7d) 45-Second Generative Micro-Rewrite Gate + Rung 4 (14d) Spoken Gate Parity', async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const savedAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const store = getDevPreviewOlevelStore();
    const itemKey = 'baseline-eg-ob-08';

    try {
      // Seed baseline EG-OB-08 to resolve exact correctAnswer cleanly
      store.recallItemsByKey[`ob1-l1::${itemKey}`] = {
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        intervalIndex: 1,
        intervalDays: 3,
        nextDueAt: new Date().toISOString(),
        lastReviewedAt: null,
        mastered: false,
      };
      const queue = await getStudentOlevelRecallQueue();
      const targetItem = queue.find(
        (it) => it.lessonId === 'ob1-l1' && it.itemKey === itemKey
      )!;
      assert.ok(targetItem);

      const challenge = buildOlevelGenerativeRecallChallenge('EG-OB-08');

      // Rung 2 (3d, intervalIndex: 1): empty/weak generative rewrite MUST block
      const rung2Empty = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 1,
        requireGenerativeRewrite: true,
        generativeRewriteText: '',
      });
      assert.equal(rung2Empty.ok, false);
      assert.equal(rung2Empty.nextIntervalDays, 3);

      const rung2Flawed = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 1,
        requireGenerativeRewrite: true,
        generativeRewriteText: challenge.flawedDraftLine,
      });
      assert.equal(rung2Flawed.ok, false);
      assert.equal(rung2Flawed.generativeEvaluation?.passed, false);

      // Rung 2 (3d): clean generative upgrade advances 3d -> 7d
      const rung2Pass = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 1,
        requireGenerativeRewrite: true,
        generativeRewriteText: challenge.forgeSpec.modelUpgradeLine,
      });
      assert.equal(rung2Pass.ok, true);
      assert.equal(rung2Pass.wasCorrect, true);
      assert.equal(rung2Pass.nextIntervalIndex, 2);
      assert.equal(rung2Pass.nextIntervalDays, 7);
      assert.equal(rung2Pass.generativeEvaluation?.passed, true);

      // Rung 3 (7d, intervalIndex: 2): flawed rewrite blocks; clean upgrade advances 7d -> 14d
      const rung3Flawed = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 2,
        requireGenerativeRewrite: true,
        generativeRewriteText: 'Respected Sir, I beg to state that I cannot cope up.',
      });
      assert.equal(rung3Flawed.ok, false);
      assert.equal(rung3Flawed.nextIntervalDays, 7);

      const rung3Pass = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 2,
        requireGenerativeRewrite: true,
        generativeRewriteText: challenge.forgeSpec.modelUpgradeLine,
      });
      assert.equal(rung3Pass.ok, true);
      assert.equal(rung3Pass.nextIntervalIndex, 3);
      assert.equal(rung3Pass.nextIntervalDays, 14);
      assert.equal(rung3Pass.mastered, false);

      // Rung 4 (14d, intervalIndex: 3): Spoken Repair Gate stays mandatory
      const rung4NoSpeech = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 3,
      });
      assert.equal(rung4NoSpeech.ok, false);
      assert.match(rung4NoSpeech.error ?? '', /14d Mastery Gate/i);

      const rung4Grad = await reviewOlevelRecallItemAction({
        lessonId: 'ob1-l1',
        itemKey,
        errorGenomeTag: 'EG-OB-08',
        selectedAnswer: targetItem.correctAnswer,
        currentIntervalIndex: 3,
        spokenRepairTranscript: targetItem.correctAnswer,
      });
      assert.equal(rung4Grad.ok, true);
      assert.equal(rung4Grad.mastered, true);
    } finally {
      delete store.recallItemsByKey[`ob1-l1::${itemKey}`];
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
      if (savedAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = savedAnon;
    }
  });

  it('Test 5 — Stage 4 Error-Genome -> OB7 Dossier Deep-Links, Inline Sentence-Repair Loop & Recall Vault Parity', () => {
    const lessonSrc = readRepoFile(
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'
    );
    assert.match(lessonSrc, /olevel-remediation-panel/);
    assert.match(lessonSrc, /\/olevel\/dossiers\/\$\{family\.primaryDossierId\}/);
    assert.match(lessonSrc, /buildOlevelGenerativeRecallChallenge/);
    assert.match(lessonSrc, /evaluateOlevelGenerativeRecallRewrite/);
    assert.match(lessonSrc, /Verify 1-Sentence Repair/);
    assert.match(lessonSrc, /<UrduGloss\s+text=\{family\.urduFixHint\}/);

    const recallSrc = readRepoFile(
      'src/components/features/olevel/OlevelRecallVaultClient.tsx'
    );
    assert.match(recallSrc, /olevel-generative-recall-box/);
    assert.match(recallSrc, /buildOlevelGenerativeRecallChallenge/);
    assert.match(recallSrc, /evaluateOlevelGenerativeRecallRewrite/);
    assert.match(recallSrc, /requireGenerativeRewrite:\s*true/);
    assert.match(recallSrc, /\/olevel\/dossiers\//);
    assert.match(recallSrc, /Practice 15s Spoken Repair/);
    assert.match(recallSrc, /SpokenRecallRepairWidget/);
  });

  it('Test 6 — Nastaliq Urdu Concept Glosses Across All 12 Genomes & 12 Dossiers + Global Default Preservation', () => {
    for (const family of OLEVEL_ERROR_GENOME_FAMILIES) {
      assert.ok(
        countUrduChars(family.urduFixHint) >= 18,
        `${family.id} urduFixHint must contain >= 18 Nastaliq Arabic-script characters`
      );
    }

    for (const dossier of OB7_GENRE_DOSSIERS) {
      assert.ok(
        dossier.urduConceptGloss && countUrduChars(dossier.urduConceptGloss) >= 18,
        `${dossier.id} urduConceptGloss must contain >= 18 Nastaliq Arabic-script characters`
      );
    }

    for (const rel of [
      'src/components/features/olevel/OlevelHubClient.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelDossierPageClient.tsx',
    ]) {
      const src = readRepoFile(rel);
      assert.match(src, /olevel-urdu-toggle-btn/, `${rel} missing Urdu toggle class`);
      assert.match(src, /updateUrduSupportAction/, `${rel} missing updateUrduSupportAction wiring`);
      assert.match(src, /dispatchUrduSupportUpdate/, `${rel} missing dispatchUrduSupportUpdate wiring`);
    }

    // Migration 0010 global default must stay urdu_support = false
    const mig0010 = readRepoFile(
      'supabase/migrations/0010_default_urdu_support_off.sql'
    );
    assert.match(mig0010, /SET\s+DEFAULT\s+false/i);
  });

  it('Test 7 — Privacy-Safe /teacher Cohort Error-Genome Breakdown, CSV Stability & Stylesheet/Security Invariants', () => {
    const now = new Date('2026-04-20T12:00:00.000Z');
    const aggregated = aggregateTeacherCohortAnalytics({
      now,
      profiles: [
        {
          id: 'stu-r5-1',
          role: 'student',
          full_name: 'Areeba Nadeem',
          cohort_label: 'O-Level 11-A',
          current_stage: 'advanced',
          fluency_xp: 1420,
          streak_days: 7,
          last_active_date_pkt: '2026-04-20',
        },
        {
          id: 'stu-r5-2',
          role: 'student',
          full_name: 'Taimur Raza',
          cohort_label: 'O-Level 11-A',
          current_stage: 'intermediate',
          fluency_xp: 890,
          streak_days: 4,
          last_active_date_pkt: '2026-04-20',
        },
        {
          id: 'teacher-excluded',
          role: 'teacher',
          full_name: 'Ms. Sadia',
          cohort_label: 'Staff',
          current_stage: 'advanced',
          fluency_xp: 0,
          streak_days: 0,
        },
      ],
      lessonProgress: [],
      speakingSessions: [],
      coachingCards: [],
      vocabProgress: [],
      writingSubmissions: [],
      olevelLessonProgress: [
        { user_id: 'stu-r5-1', completed_stages: [0, 1, 2, 3, 4] },
        { user_id: 'stu-r5-2', completed_stages: [0, 1, 2] },
      ],
      olevelMockAttempts: [
        {
          user_id: 'stu-r5-1',
          predicted_grade: 'A*',
          passed_target: true,
          queued_genome_tags: ['EG-OB-02', 'EG-OB-07'],
          created_at: '2026-04-19T09:00:00.000Z',
        },
        {
          user_id: 'stu-r5-2',
          predicted_grade: 'B',
          passed_target: false,
          queued_genome_tags: ['EG-OB-02', 'EG-OB-08'],
          created_at: '2026-04-19T10:00:00.000Z',
        },
        {
          user_id: 'teacher-excluded',
          predicted_grade: 'A*',
          passed_target: true,
          queued_genome_tags: ['EG-OB-01'],
          created_at: '2026-04-19T10:00:00.000Z',
        },
      ],
      olevelRecallItems: [
        {
          user_id: 'stu-r5-1',
          error_genome_tag: 'EG-OB-02',
          mastered: false,
          next_due_at: '2026-04-19T08:00:00.000Z',
        },
        {
          user_id: 'stu-r5-2',
          error_genome_tag: 'EG-OB-08',
          mastered: false,
          next_due_at: '2026-04-19T08:00:00.000Z',
        },
      ],
    });

    const breakdown = aggregated.crossVerticalCohortSummary.olevelGenomeBreakdown!;
    assert.ok(Array.isArray(breakdown) && breakdown.length >= 3);

    // EG-OB-02 appears once in recall (stu-r5-1) + twice in mocks (stu-r5-1 & stu-r5-2) => activeCount 3, affectedStudentsCount 2
    const eg02 = breakdown.find((b) => b.genomeId === 'EG-OB-02');
    assert.ok(eg02);
    assert.equal(eg02.activeCount, 3);
    assert.equal(eg02.affectedStudentsCount, 2);
    assert.equal(eg02.recommendedDossierId, 'ob7-d4');

    const eg08 = breakdown.find((b) => b.genomeId === 'EG-OB-08');
    assert.ok(eg08);
    assert.equal(eg08.activeCount, 2);
    assert.equal(eg08.affectedStudentsCount, 1);
    assert.equal(eg08.recommendedDossierId, 'ob7-d6');

    // Teacher profile rows must remain excluded
    assert.equal(
      breakdown.some((b) => b.genomeId === 'EG-OB-01'),
      false
    );

    // 14-column default CSV and 19-column extended CSV stability
    const defaultCsv = buildTeacherCohortCsv(
      {
        schoolCode: 'LHR-1123',
        generatedDatePkt: '2026-04-20',
        students: aggregated.students,
      },
      aggregated.students
    );
    assert.equal(defaultCsv.split('\r\n')[0]!.split(',').length, 14);

    const extendedCsv = buildTeacherCohortCsv(
      {
        schoolCode: 'LHR-1123',
        generatedDatePkt: '2026-04-20',
        students: aggregated.students,
      },
      aggregated.students,
      { includeCrossVerticalColumns: true }
    );
    const extHeader = extendedCsv.split('\r\n')[0]!;
    assert.equal(extHeader.split(',').length, 19);
    assert.ok(extHeader.endsWith(',O-Level Latest Grade,Due Error Genomes'));

    // TeacherAnalyticsClient.tsx UI & privacy guardrails (ZERO <h3>, ZERO Cobalt/purple)
    const teacherClientSrc = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    assert.doesNotMatch(teacherClientSrc, /<h3[\s>]/i);
    assert.match(teacherClientSrc, /olevelGenomeBreakdown/);
    assert.match(teacherClientSrc, /O-Level A\* \/ Target Ready/);

    // Teacher loader stays strictly RLS-only (no service_role or raw transcript tables)
    const teacherLoaderSrc = readRepoFile('src/lib/teacher/loader.ts');
    assert.doesNotMatch(
      teacherLoaderSrc,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
    assert.match(teacherLoaderSrc, /queued_genome_tags/);

    // Stylesheet & security invariants
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(globalsCss.split('\n').length < 14450);

    const olevelCss = readRepoFile('src/app/(student)/olevel/olevel.css');
    const opens = (olevelCss.match(/\{/g) ?? []).length;
    const closes = (olevelCss.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, 'Unbalanced braces in olevel.css');

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    assert.doesNotMatch(olevelCss, forbiddenColorRe);
    assert.doesNotMatch(teacherClientSrc, forbiddenColorRe);

    const sub12PxRe = /font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px\b/i;
    assert.doesNotMatch(olevelCss, sub12PxRe);

    // Zero service_role anywhere in src/lib/olevel/*
    const olevelLibDir = path.resolve(process.cwd(), 'src/lib/olevel');
    for (const file of fs.readdirSync(olevelLibDir)) {
      if (!file.endsWith('.ts')) continue;
      const src = fs.readFileSync(path.join(olevelLibDir, file), 'utf8');
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `src/lib/olevel/${file} must remain strictly RLS-only`
      );
    }
  });
});
