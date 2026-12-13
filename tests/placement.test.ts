import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CURRICULUM_BLUEPRINT } from '../curriculum/blueprint.ts';
import { findForbiddenTerms } from '../curriculum/schema.ts';
import {
  deriveStudentStage,
  deriveUnitStatuses,
} from '../src/lib/curriculum/progress-logic.ts';
import { buildDynamicStages } from '../src/lib/dashboard/metrics.ts';
import {
  computePlacementRecommendation,
  getDevPreviewPlacementState,
  PLACEMENT_PROMPTS,
  PLACEMENT_XP_BONUS,
  resetDevPreviewPlacementState,
  setDevPreviewPlacementState,
} from '../src/lib/placement/evaluator.ts';
import type {
  CurriculumUnitMetadata,
  LessonProgressRecord,
} from '../src/types/domain.ts';

function toBlueprintUnitMetadata(): CurriculumUnitMetadata[] {
  return CURRICULUM_BLUEPRINT.map((bp) => ({
    id: bp.id,
    orderIndex: bp.orderIndex,
    stage: bp.stageLabel,
    title: bp.title,
    focusSkills: bp.focusSkills,
    summary: bp.summary,
    whyItMatters: bp.whyItMatters,
    speakingTargetMin: bp.speakingTargetMin,
    objectives: bp.objectives,
    vocab: bp.vocab,
    requiresCheckpoint: bp.requiresCheckpoint,
    lessons: bp.lessons.map((l) => ({
      id: l.id,
      unitId: l.unitId,
      orderIndex: l.orderIndex,
      title: l.title,
      lessonType: l.lessonType,
      totalMin: l.totalMin,
      speakingMin: l.speakingMin,
    })),
  }));
}

function completeUnitsInProgress(
  units: readonly CurriculumUnitMetadata[],
  unitIds: readonly string[]
): Record<string, Pick<LessonProgressRecord, 'completedSteps'>> {
  const progress: Record<string, Pick<LessonProgressRecord, 'completedSteps'>> =
    {};
  for (const unit of units) {
    if (!unitIds.includes(unit.id)) continue;
    for (const lesson of unit.lessons) {
      progress[lesson.id] = { completedSteps: [0, 1, 2, 3, 4] };
    }
  }
  return progress;
}

describe('Placement Unlock Bridge (deriveUnitStatuses & buildDynamicStages)', () => {
  const units = toBlueprintUnitMetadata();

  it('preserves strict sequential unlocking for null and Foundation placement', () => {
    for (const placedStage of [undefined, null, 'Foundation'] as const) {
      const statuses = deriveUnitStatuses(units, {}, placedStage);
      assert.equal(statuses.u1, 'active');
      for (const unit of units) {
        if (unit.orderIndex > 1) {
          assert.equal(
            statuses[unit.id],
            'locked',
            `Expected ${unit.id} to stay locked for placedStage=${String(placedStage)}`
          );
        }
      }
      assert.equal(deriveStudentStage(units, statuses), 'Foundation');
    }
  });

  it('unlocks Foundation (u1, u9..u12) and activates u2 (Unit 6) when placed at Developing', () => {
    const statuses = deriveUnitStatuses(units, {}, 'Developing');

    for (const foundationId of ['u1', 'u9', 'u10', 'u11', 'u12']) {
      assert.equal(statuses[foundationId], 'unlocked');
    }
    assert.equal(statuses.u2, 'active');

    for (const unit of units) {
      if (unit.orderIndex >= 7) {
        assert.equal(
          statuses[unit.id],
          'locked',
          `Expected ${unit.id} (orderIndex ${unit.orderIndex}) to remain locked`
        );
      }
    }
    assert.equal(deriveStudentStage(units, statuses), 'Developing');

    // Completed pre-placement units remain 'completed' instead of downgrading to 'unlocked'
    const progressWithU1 = completeUnitsInProgress(units, ['u1']);
    const statusesWithU1Done = deriveUnitStatuses(
      units,
      progressWithU1,
      'Developing'
    );
    assert.equal(statusesWithU1Done.u1, 'completed');
    assert.equal(statusesWithU1Done.u9, 'unlocked');
    assert.equal(statusesWithU1Done.u2, 'active');
  });

  it('unlocks orderIndex 1..10, activates u4 (Unit 11), and clamps Advanced placement to Intermediate', () => {
    for (const placedStage of ['Intermediate', 'Advanced'] as const) {
      const statuses = deriveUnitStatuses(units, {}, placedStage);

      for (const unit of units) {
        if (unit.orderIndex <= 10) {
          assert.equal(
            statuses[unit.id],
            'unlocked',
            `Expected ${unit.id} (orderIndex ${unit.orderIndex}) unlocked for ${placedStage}`
          );
        } else if (unit.orderIndex === 11) {
          assert.equal(unit.id, 'u4');
          assert.equal(statuses[unit.id], 'active');
        } else {
          assert.equal(
            statuses[unit.id],
            'locked',
            `Expected ${unit.id} (orderIndex ${unit.orderIndex}) locked for ${placedStage}`
          );
        }
      }

      assert.equal(deriveStudentStage(units, statuses), 'Intermediate');
    }
  });

  it('derives Advanced stage once all Intermediate and Advanced units are completed even if pre-placement units stay unlocked', () => {
    const upperIds = units
      .filter((u) => u.stage === 'Intermediate' || u.stage === 'Advanced')
      .map((u) => u.id);
    const progress = completeUnitsInProgress(units, upperIds);
    const statuses = deriveUnitStatuses(units, progress, 'Intermediate');

    assert.equal(statuses.u1, 'unlocked');
    assert.equal(statuses.u4, 'completed');
    assert.equal(statuses.u20, 'completed');
    assert.equal(deriveStudentStage(units, statuses), 'Advanced');
  });

  it('builds unlocked neutral stage pills for pre-placement stages and strictly one active pill in buildDynamicStages', () => {
    const statuses = deriveUnitStatuses(units, {}, 'Intermediate');
    const stages = buildDynamicStages(units, statuses);

    assert.deepEqual(stages, [
      {
        stage: 'Foundation',
        status: 'unlocked',
        label: 'Foundation (Unlocked)',
        href: '/learning-path?stage=Foundation',
      },
      {
        stage: 'Developing',
        status: 'unlocked',
        label: 'Developing (Unlocked)',
        href: '/learning-path?stage=Developing',
      },
      {
        stage: 'Intermediate',
        status: 'active',
        label: 'Intermediate (Unit 11 · Active)',
        href: '/units/u4',
      },
      {
        stage: 'Advanced',
        status: 'locked',
        label: 'Advanced (Locked)',
        href: '/learning-path?stage=Advanced',
      },
    ]);

    const activeStageCount = stages.filter((s) => s.status === 'active').length;
    assert.equal(activeStageCount, 1);
  });
});

describe('Hybrid Spoken Placement Evaluator & Anti-Overplacement Floors', () => {
  it('defines 3 graduated prompts and a +30 XP bonus', () => {
    assert.equal(PLACEMENT_XP_BONUS, 30);
    assert.deepEqual(
      PLACEMENT_PROMPTS.map((p) => p.id),
      ['p1-everyday', 'p2-past-event', 'p3-opinion']
    );
  });

  it('caps high LLM scores (95/95/95) to Foundation when speech floors are not met (anti-overplacement proof)', () => {
    const shortSpeech = computePlacementRecommendation({
      responses: [
        {
          promptId: 'p1-everyday',
          transcript:
            'In the morning I go to school and I like English class with my friends very much every day.',
          verifiedDurationSec: 12,
        },
      ],
      llmScores: {
        fluencyScore: 95,
        grammarScore: 95,
        vocabularyScore: 95,
      },
    });

    assert.equal(shortSpeech.totalVerifiedSec, 12);
    assert.equal(shortSpeech.completedPromptsCount, 1);
    assert.equal(shortSpeech.recommendedStage, 'foundation');
    assert.equal(shortSpeech.stageDisplayLabel, 'Foundation');
    assert.equal(shortSpeech.unlockedUnitId, 'u1');
    assert.equal(shortSpeech.wasCappedBySpeechFloor, true);

    // Duplicate promptIds cannot spoof completedPromptsCount
    const duplicateSpoof = computePlacementRecommendation({
      responses: [
        {
          promptId: 'p1-everyday',
          transcript:
            'On a typical school morning I attend assembly and review notes with my group in the lab.',
          verifiedDurationSec: 20,
        },
        {
          promptId: 'p1-everyday',
          transcript:
            'On a typical school morning I attend assembly and review notes with my group in the lab.',
          verifiedDurationSec: 20,
        },
        {
          promptId: 'p1-everyday',
          transcript:
            'On a typical school morning I attend assembly and review notes with my group in the lab.',
          verifiedDurationSec: 20,
        },
      ],
      llmScores: { fluencyScore: 95, grammarScore: 95, vocabularyScore: 95 },
    });
    assert.equal(duplicateSpoof.completedPromptsCount, 1);
    assert.equal(duplicateSpoof.recommendedStage, 'foundation');
  });

  it('places moderate 2-3 prompt speech into Developing (u2)', () => {
    const moderate = computePlacementRecommendation({
      responses: [
        {
          promptId: 'p1-everyday',
          transcript:
            'On a typical school morning, I arrive early with my classmates and attend morning assembly before computer lab practice because speaking aloud helps me remember new words.',
          verifiedDurationSec: 15,
        },
        {
          promptId: 'p2-past-event',
          transcript:
            'Last term our science group built a clean water model for the school fair. First we collected sand and bottles, then we explained each layer clearly to our teacher.',
          verifiedDurationSec: 15,
        },
      ],
    });

    assert.equal(moderate.completedPromptsCount, 2);
    assert.equal(moderate.totalVerifiedSec, 30);
    assert.ok(moderate.totalWords >= 50);
    assert.ok(moderate.uniqueWordCount >= 28);
    assert.equal(moderate.recommendedStage, 'developing');
    assert.equal(moderate.stageDisplayLabel, 'Developing');
    assert.equal(moderate.unlockedUnitId, 'u2');
  });

  it('places sustained 3-prompt speech with discourse connectors into Intermediate (u4)', () => {
    const richResponses = [
      {
        promptId: 'p1-everyday',
        transcript:
          'On a typical school morning, I wake up early, review my timetable, and arrive before assembly. First, we attend science class, and one lab activity I genuinely enjoy is practicing clear spoken English presentations with classmates.',
        verifiedDurationSec: 18,
      },
      {
        promptId: 'p2-past-event',
        transcript:
          'Last term, our team built a solar water filter for the campus exhibition. First, we gathered clean sand, charcoal, and plastic bottles; then we tested drainage speed carefully, and as a result our demonstration earned enthusiastic applause.',
        verifiedDurationSec: 18,
      },
      {
        promptId: 'p3-opinion',
        transcript:
          'In my view, dedicating half of each English period to speaking aloud is essential because regular conversation builds real confidence quickly. Furthermore, while silent worksheets reinforce spelling rules, guided speaking prepares students for university interviews and teamwork.',
        verifiedDurationSec: 18,
      },
    ];

    const deterministic = computePlacementRecommendation({
      responses: richResponses,
    });
    assert.equal(deterministic.completedPromptsCount, 3);
    assert.equal(deterministic.totalVerifiedSec, 54);
    assert.ok(deterministic.totalWords >= 105);
    assert.ok(deterministic.uniqueWordCount >= 55);
    assert.ok(deterministic.discourseMarkersMatched.includes('because'));
    assert.ok(deterministic.discourseMarkersMatched.includes('furthermore'));
    assert.equal(deterministic.recommendedStage, 'intermediate');
    assert.equal(deterministic.stageDisplayLabel, 'Intermediate');
    assert.equal(deterministic.unlockedUnitId, 'u4');

    const hybrid = computePlacementRecommendation({
      responses: richResponses,
      llmScores: {
        fluencyScore: 86,
        grammarScore: 84,
        vocabularyScore: 85,
        strengthSummary: 'Strong spoken organization across all three prompts.',
        focusNextTip: 'Expand counter-arguments with precise academic verbs.',
      },
    });
    assert.equal(hybrid.recommendedStage, 'intermediate');
    assert.equal(hybrid.unlockedUnitId, 'u4');
    assert.equal(
      hybrid.strengthSummary,
      'Strong spoken organization across all three prompts.'
    );
  });

  it('manages globalThis dev_preview placement state cleanly', () => {
    resetDevPreviewPlacementState();
    assert.deepEqual(getDevPreviewPlacementState(), {
      completed: false,
      placedStageDb: null,
      xpBonusAwarded: 0,
    });

    setDevPreviewPlacementState({
      completed: true,
      placedStageDb: 'intermediate',
      xpBonusAwarded: 30,
    });
    assert.deepEqual(getDevPreviewPlacementState(), {
      completed: true,
      placedStageDb: 'intermediate',
      xpBonusAwarded: 30,
    });

    resetDevPreviewPlacementState();
  });
});

describe('Migration 0007 & Placement Security / Guardrail Contracts', () => {
  it('protects placed_stage and placement_completed_at and restricts complete_spoken_placement to service_role', () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/0007_spoken_placement_diagnostic.sql'
      ),
      'utf8'
    );

    assert.match(sql, /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+placed_stage\s+text/i);
    assert.match(
      sql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+placement_completed_at\s+timestamptz/i
    );
    assert.match(
      sql,
      /CHECK\s*\(\s*placed_stage\s+IS\s+NULL\s+OR\s+placed_stage\s+IN\s*\(\s*'foundation'\s*,\s*'developing'\s*,\s*'intermediate'\s*\)\s*\)/i
    );

    // Trigger guards all 8 sensitive columns
    for (const col of [
      'fluency_xp',
      'streak_days',
      'last_active_date_pkt',
      'school_id',
      'current_stage',
      'role',
      'placed_stage',
      'placement_completed_at',
    ]) {
      assert.match(
        sql,
        new RegExp(`NEW\\.${col}\\s+IS\\s+DISTINCT\\s+FROM\\s+OLD\\.${col}`, 'i'),
        `Expected protect_profile_sensitive_columns() to guard ${col}`
      );
    }

    // Atomic RPC security, idempotency, and grants
    assert.match(
      sql,
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.complete_spoken_placement[\s\S]*?SECURITY\s+DEFINER[\s\S]*?SET\s+search_path\s*=\s*public/i
    );
    assert.match(sql, /FOR\s+UPDATE/i);
    assert.match(sql, /'alreadyCompleted'\s*,\s*true/i);
    assert.match(
      sql,
      /REVOKE\s+ALL\s+ON\s+FUNCTION\s+public\.complete_spoken_placement\s*\(\s*uuid\s*,\s*text\s*,\s*integer\s*\)\s+FROM\s+PUBLIC\s*,\s*anon\s*,\s*authenticated/i
    );
    assert.match(
      sql,
      /GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.complete_spoken_placement\s*\(\s*uuid\s*,\s*text\s*,\s*integer\s*\)\s+TO\s+service_role/i
    );

    assert.deepEqual(findForbiddenTerms(sql), []);
  });

  it('enforces zero forbidden strings, zero Cobalt in PlacementInviteBanner, route protection, and media cleanup', () => {
    const filesToCheck = [
      'supabase/migrations/0007_spoken_placement_diagnostic.sql',
      'src/lib/placement/evaluator.ts',
      'src/app/api/placement/evaluate/route.ts',
      'src/app/api/placement/skip/route.ts',
      'src/components/features/placement/PlacementInviteBanner.tsx',
      'src/app/(student)/placement/page.tsx',
      'src/components/features/placement/PlacementDiagnosticClient.tsx',
      'src/lib/groq/prompts.ts',
    ];

    for (const relPath of filesToCheck) {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), relPath),
        'utf8'
      );
      assert.deepEqual(
        findForbiddenTerms(content),
        [],
        `Expected zero forbidden exam/grade strings in ${relPath}`
      );
      assert.doesNotMatch(
        content,
        /#20A854/i,
        `Expected zero #20A854 usage in ${relPath}`
      );
    }

    const bannerSource = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'src/components/features/placement/PlacementInviteBanner.tsx'
      ),
      'utf8'
    );
    assert.doesNotMatch(
      bannerSource,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'PlacementInviteBanner.tsx must contain zero Cobalt tokens or comments'
    );

    const clientSource = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'src/components/features/placement/PlacementDiagnosticClient.tsx'
      ),
      'utf8'
    );
    assert.match(clientSource, /subscribeLabSignOut/);
    assert.match(clientSource, /revokeObjectURL/);
    assert.match(clientSource, /stopSpeechPlayback/);
    assert.match(clientSource, /dispatchFluencyXpUpdate/);

    const middlewareSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/supabase/middleware.ts'),
      'utf8'
    );
    assert.match(middlewareSource, /['"]\/placement['"]/);
  });
});
