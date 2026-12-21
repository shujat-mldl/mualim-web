import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { toPracticeUnitSummary } from '../src/lib/curriculum/extra-practice.ts';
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
    assert.match(gym, /Generate Fresh Writing Topic/);
    assert.doesNotMatch(gym, /Generate Fresh Writing Prompt/);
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

  it('enforces Client Bundle & RSC Payload isolation and native ESM script hygiene', () => {
    // 1. package.json ESM hygiene + zero MODULE_TYPELESS_PACKAGE_JSON stderr warning
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      name?: string;
      type?: string;
    };
    assert.equal(pkg.name, 'mualim-web');
    assert.equal(pkg.type, 'module');

    const cliRun = spawnSync(
      process.execPath,
      ['scripts/push-seed-supabase.ts', '--help'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    assert.equal(
      cliRun.status,
      0,
      `Expected push-seed-supabase.ts --help to exit 0, got ${cliRun.status}: ${cliRun.stderr}`
    );
    assert.doesNotMatch(
      cliRun.stderr ?? '',
      /MODULE_TYPELESS_PACKAGE_JSON/i,
      'ESM CLI script must not emit MODULE_TYPELESS_PACKAGE_JSON warning'
    );

    // 2. PracticeUnitSummary strips full lesson & vocab trees and page.tsx uses toPracticeUnitSummary
    assert.ok(FALLBACK_CURRICULUM_UNITS.length > 0);
    for (const unit of FALLBACK_CURRICULUM_UNITS) {
      const summary = toPracticeUnitSummary(unit);
      assert.equal(summary.id, unit.id);
      assert.equal(summary.orderIndex, unit.orderIndex);
      assert.equal(summary.stage, unit.stage);
      assert.equal(summary.title, unit.title);
      assert.equal(summary.focusSkills, unit.focusSkills);
      assert.equal(summary.extraPractice.grammarQs.length, 5);
      assert.equal('lessons' in summary, false);
      assert.equal('vocab' in summary, false);
    }

    const practicePage = readRepoFile(
      'src/app/(student)/practice/writing-grammar/page.tsx'
    );
    assert.match(practicePage, /toPracticeUnitSummary/);

    // 3. Transitive static runtime import graph check across every 'use client' module in src/
    const srcRoot = resolve(ROOT, 'src');
    const allSrcFiles: string[] = [];
    const walkSrc = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) {
          walkSrc(full);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          allSrcFiles.push(full);
        }
      }
    };
    walkSrc(srcRoot);

    const hasLeadingDirective = (
      source: string,
      directive: 'use client' | 'use server'
    ): boolean => {
      const stripped = source
        .replace(/^\uFEFF/, '')
        .replace(/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*/g, '');
      const pattern = new RegExp(`^(['"])${directive}\\1\\s*;?`);
      return pattern.test(stripped);
    };

    const resolveLocalImport = (
      fromFile: string,
      specifier: string
    ): string | null => {
      let base: string;
      if (specifier.startsWith('@/')) {
        base = resolve(srcRoot, specifier.slice(2));
      } else if (specifier.startsWith('.')) {
        base = resolve(dirname(fromFile), specifier);
      } else {
        return null;
      }

      const candidates = [
        base,
        `${base}.ts`,
        `${base}.tsx`,
        resolve(base, 'index.ts'),
        resolve(base, 'index.tsx'),
      ];
      for (const candidate of candidates) {
        if (existsSync(candidate) && /\.(ts|tsx)$/.test(candidate)) {
          return candidate;
        }
      }
      return null;
    };

    const extractRuntimeSpecifiers = (source: string): string[] => {
      const withoutComments = source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      const specifiers: string[] = [];
      const stmtRegex =
        /\b(import|export)\s+(type\b)?([\s\S]*?)\bfrom\s*['"]([^'"]+)['"]/g;
      let match: RegExpExecArray | null;
      while ((match = stmtRegex.exec(withoutComments)) !== null) {
        const isTypeOnly = Boolean(match[2]);
        if (isTypeOnly) continue;
        specifiers.push(match[4]!);
      }
      const sideEffectRegex = /\bimport\s+['"]([^'"]+)['"]/g;
      while ((match = sideEffectRegex.exec(withoutComments)) !== null) {
        specifiers.push(match[1]!);
      }
      return specifiers;
    };

    const forbiddenServerModules = new Set([
      'src/lib/curriculum/generated-units.ts',
      'src/lib/curriculum/fallback-data.ts',
      'src/lib/curriculum/queries.ts',
      'src/lib/progress/queries.ts',
      'src/lib/ielts/generated-ielts.ts',
      'src/lib/ielts/queries.ts',
      'src/lib/ielts/writing-groq-grader.ts',
      'src/lib/ielts/speaking-groq-grader.ts',
    ]);

    const clientEntryFiles = allSrcFiles.filter((file) =>
      hasLeadingDirective(readFileSync(file, 'utf8'), 'use client')
    );
    assert.ok(
      clientEntryFiles.length > 0,
      'Expected at least one client component under src/'
    );

    const violations: string[] = [];
    for (const entry of clientEntryFiles) {
      const visited = new Set<string>();
      const dfs = (current: string, chain: string[]) => {
        if (visited.has(current)) return;
        visited.add(current);

        const content = readFileSync(current, 'utf8');
        if (
          current !== entry &&
          hasLeadingDirective(content, 'use server')
        ) {
          return;
        }

        for (const spec of extractRuntimeSpecifiers(content)) {
          const target = resolveLocalImport(current, spec);
          if (!target) continue;
          const relTarget = relative(ROOT, target).replace(/\\/g, '/');
          const nextChain = [...chain, relTarget];
          if (forbiddenServerModules.has(relTarget)) {
            violations.push(nextChain.join(' -> '));
            continue;
          }
          dfs(target, nextChain);
        }
      };

      const relEntry = relative(ROOT, entry).replace(/\\/g, '/');
      dfs(entry, [relEntry]);
    }

    assert.deepEqual(
      violations,
      [],
      `Client components must never transitively import heavy/server curriculum or progress modules:\n${violations.join('\n')}`
    );
  });
});
