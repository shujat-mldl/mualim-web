import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  FALLBACK_CURRICULUM_UNITS,
  getExtraPracticeContentForUnit,
} from '../src/lib/curriculum/fallback-data.ts';
import { practiceGrammarDrillResponseSchema } from '../src/lib/groq/schemas.ts';
import { getProgressTone } from '../src/lib/ui/progress-tone.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Progress Spectrum, 5-Question Drills, Student Terminology & Skill Gym Polish', () => {
  it('getProgressTone maps 0-24 Red, 25-49 Orange, 50-79 Light Green, and 80-100 Dark Green with visible 0% starter cap', () => {
    const zero = getProgressTone(0);
    assert.equal(zero.band, 'red');
    assert.equal(zero.clampedPct, 0);
    assert.equal(zero.ringStrokeHex, '#DC2626');
    assert.equal(zero.barWidthCss, '8px');
    assert.equal(zero.ringEffectivePct, 4);
    assert.equal(zero.fillClass, 'progress-fill tone-red');

    const four = getProgressTone(4);
    assert.equal(four.band, 'red');
    assert.equal(four.ringStrokeHex, '#DC2626');
    assert.equal(four.barWidthCss, '4%');

    const twentyFour = getProgressTone(24);
    assert.equal(twentyFour.band, 'red');
    assert.equal(twentyFour.ringStrokeHex, '#DC2626');

    for (const pct of [25, 49]) {
      const orange = getProgressTone(pct);
      assert.equal(orange.band, 'orange');
      assert.equal(orange.ringStrokeHex, '#EA580C');
      assert.equal(orange.fillClass, 'progress-fill tone-orange');
    }

    for (const pct of [50, 79]) {
      const lightGreen = getProgressTone(pct);
      assert.equal(lightGreen.band, 'light-green');
      assert.equal(lightGreen.ringStrokeHex, '#22C55E');
      assert.equal(lightGreen.fillClass, 'progress-fill tone-light-green');
    }

    for (const pct of [80, 100]) {
      const darkGreen = getProgressTone(pct);
      assert.equal(darkGreen.band, 'dark-green');
      assert.equal(darkGreen.ringStrokeHex, '#15803D');
      assert.equal(darkGreen.fillClass, 'progress-fill tone-dark-green');
    }
  });

  it('enforces 5 grammar questions in practiceGrammarDrillResponseSchema and getExtraPracticeContentForUnit across units', () => {
    const sampleFive = Array.from({ length: 5 }, (_, idx) => ({
      id: `fresh-q${idx + 1}`,
      prompt: `${idx + 1}. Choose the clearest academic sentence option.`,
      opts: ['Option A', 'Option B', 'Option C', 'Option D'],
      ans: 'Option A',
      explanation: 'Option A matches standard subject-verb agreement cleanly.',
    }));

    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse({ questions: sampleFive })
        .success,
      true
    );
    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse({
        questions: sampleFive.slice(0, 3),
      }).success,
      false,
      '3-question drills must fail the 5-question schema'
    );

    for (const unitId of ['u1', 'u2', 'u4', 'u5']) {
      const unit = FALLBACK_CURRICULUM_UNITS.find((u) => u.id === unitId);
      assert.ok(unit, `Expected fallback unit ${unitId}`);
      const extra = getExtraPracticeContentForUnit(unit);
      assert.equal(
        extra.grammarQs.length,
        5,
        `Expected 5 Skill Gym grammar questions for ${unitId}`
      );
    }
  });

  it('WritingGrammarLabClient renders prominent Generate Fresh Drill CTA, beautified deck switcher, and zero AI/Cobalt copy', () => {
    const gym = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );

    assert.match(gym, /Generate Fresh Drill/);
    assert.match(gym, /Generate Fresh Writing Prompt/);
    assert.match(gym, /btn-feature-gold/);
    assert.match(gym, /deck-view-switcher/);
    assert.match(gym, /getProgressTone/);
    assert.doesNotMatch(gym, /Generate Fresh AI/);
    assert.doesNotMatch(gym, /AI Fresh Drill/);
    assert.doesNotMatch(gym, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('LearningPathClient wires Red-to-Dark-Green progress spectrum, distinct Stage Headings vs Royal Gold Current pills, and zero Cobalt', () => {
    const lp = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );

    assert.match(lp, /getProgressTone/);
    assert.match(lp, /badge-current-stage/);
    assert.match(lp, /badge-current-quest/);
    assert.match(lp, /Units Completed/);
    assert.doesNotMatch(lp, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('replaces all player/players terms with student/students across UI, CSS, and handoff docs', () => {
    const filesToCheck = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/speaking/PartnerTurnStage.tsx',
      'src/app/globals.css',
      'docs/handoff/UI_UX_DESIGN_SPECIFICATION.md',
      'docs/handoff/SOFTWARE_ENGINEERING_SPECIFICATION.md',
    ];

    for (const file of filesToCheck) {
      assert.doesNotMatch(
        readRepoFile(file),
        /\bplayers?\b/i,
        `${file} must use Student/Students instead of Player/Players`
      );
    }
  });
});
