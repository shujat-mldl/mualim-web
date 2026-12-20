import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Game-Style Visual Overhaul & Open-Access 20-Unit Contracts', () => {
  it('ships all 4 non-empty 3D WebP game illustrations in public/illustrations/', () => {
    const assets = [
      'public/illustrations/coach-mascot.webp',
      'public/illustrations/coach-celebrating.webp',
      'public/illustrations/coach-gym.webp',
      'public/illustrations/partner-duo.webp',
    ];

    for (const relPath of assets) {
      const stats = statSync(resolve(ROOT, relPath));
      assert.ok(
        stats.isFile() && stats.size > 10_000,
        `Expected ${relPath} to exist and exceed 10KB (found ${stats.size} bytes)`
      );
    }
  });

  it('SpeakUpCoachAvatar uses 3D WebP illustrations and strictly gates Cobalt to isRecording', () => {
    const avatar = readRepoFile('src/components/ui/SpeakUpCoachAvatar.tsx');

    assert.match(avatar, /\/illustrations\/coach-mascot\.webp/);
    assert.match(avatar, /\/illustrations\/coach-gym\.webp/);
    assert.match(avatar, /\/illustrations\/coach-celebrating\.webp/);
    assert.match(avatar, /isRecording\s*\?[\s\S]{0,120}#1D4ED8/);
    assert.match(avatar, /isRecording\s*\?\s*<span className="coach-medallion-recording-ring"/);
  });

  it('Topbar removes SK avatar chip and daily speaking-goal pill while keeping enlarged Daylight nav', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');

    assert.doesNotMatch(topbar, /hud-avatar-chip/);
    assert.doesNotMatch(topbar, /speaking-pill-top/);
    assert.match(topbar, /size=\{42\}/);
    assert.match(topbar, /lab-pill-label/);
    assert.match(topbar, /xp-pill-top/);
  });

  it('TodayStudioClient keeps full-width mission hero with zero Partner Arena, Streak, or Speaking Goal UI while PartnerTurnStage and Topbar showcase 2-Up Classmate Partner', () => {
    const today = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const partner = readRepoFile(
      'src/components/features/speaking/PartnerTurnStage.tsx'
    );
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const progress = readRepoFile('src/app/(student)/progress/page.tsx');

    assert.doesNotMatch(today, /today-partner-arena/);
    assert.doesNotMatch(today, /today-mission-focus-card/);
    assert.doesNotMatch(today, /today-mission-urdu-wrap/);
    assert.doesNotMatch(today, /today-readiness-box/);
    assert.doesNotMatch(today, /today-vocab-card/);
    assert.doesNotMatch(today, /today-band-3/);
    assert.doesNotMatch(today, /Day Streak/);
    assert.doesNotMatch(today, /Today[’']s Speaking Goal/);

    assert.match(partner, /\/illustrations\/partner-duo\.webp/);
    assert.match(partner, /2-Up Classmate Partner/);
    assert.match(partner, /partner-arena-banner/);
    assert.match(partner, /partner-trophy-banner/);

    assert.match(topbar, /2-Up Classmate Partner/);
    assert.match(topbar, /\/speaking-studio\?mode=partner/);

    assert.doesNotMatch(progress, /Day Streak/);
    assert.doesNotMatch(progress, /WeeklySpeakingChart/);
  });

  it('StageProgressBar, LearningPathClient, UnitOverviewClient, and ProgressUnitList remove all lock modals and lock gates', () => {
    const stageBar = readRepoFile(
      'src/components/features/dashboard/StageProgressBar.tsx'
    );
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const unitOverview = readRepoFile(
      'src/components/features/learning-path/UnitOverviewClient.tsx'
    );
    const progressList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );

    assert.doesNotMatch(stageBar, /lockedStage/);
    assert.doesNotMatch(stageBar, /<Modal\b/);
    assert.doesNotMatch(learningPath, /lockedUnitTitle/);
    assert.doesNotMatch(learningPath, /<Modal\b/);
    assert.match(learningPath, /Start Unit →/);
    assert.match(learningPath, /Checkpoint 1 Goal/);
    assert.match(learningPath, /Checkpoint 2 Goal/);
    assert.doesNotMatch(learningPath, /className=\{`checkpoint-banner/);
    assert.doesNotMatch(unitOverview, /\bLock\b/);
    assert.doesNotMatch(progressList, /lockedTitle/);
    assert.doesNotMatch(progressList, /<Modal\b/);
  });

  it('VocabularyLabClient and WritingGrammarLabClient render prominent Stage-grouped .game-unit-select dropdowns', () => {
    const vocab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    const gym = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );

    for (const [label, source] of [
      ['VocabularyLabClient.tsx', vocab],
      ['WritingGrammarLabClient.tsx', gym],
    ] as const) {
      assert.match(
        source,
        /game-unit-select/,
        `${label} must style its unit selector with .game-unit-select`
      );
      assert.match(
        source,
        /<optgroup\b/,
        `${label} must group all 20 units by stage inside <optgroup>`
      );
    }
  });

  it('enforces zero Cobalt in non-recording Stage 2 files and zero forbidden curriculum terms across Stage 2 and design spec', () => {
    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;
    const nonRecordingFiles = [
      'src/components/features/dashboard/StageProgressBar.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
    ];

    for (const file of nonRecordingFiles) {
      assert.doesNotMatch(
        readRepoFile(file),
        cobaltPattern,
        `${file} must contain ZERO Cobalt strings`
      );
    }

    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);

    const allStage2Files = [
      ...nonRecordingFiles,
      'src/components/features/speaking/PartnerTurnStage.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/app/globals.css',
      'docs/handoff/UI_UX_DESIGN_SPECIFICATION.md',
    ];

    for (const file of allStage2Files) {
      const content = readRepoFile(file);
      assert.doesNotMatch(
        content,
        forbiddenRegex,
        `${file} must contain ZERO forbidden exam/grade terms`
      );
      assert.doesNotMatch(
        content,
        /spider-web|constellation/i,
        `${file} must contain ZERO mind-map jargon`
      );
    }
  });
});
