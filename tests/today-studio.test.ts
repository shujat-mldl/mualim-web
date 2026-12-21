import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Guided Today Learning Studio & Unified Daylight Navigation Contracts', () => {
  it('dashboard/page.tsx loads loadTodayStudioViewModel and renders TodayStudioClient', () => {
    const page = readRepoFile('src/app/(student)/dashboard/page.tsx');

    assert.match(page, /loadTodayStudioViewModel/);
    assert.match(page, /<TodayStudioClient\b/);
    assert.doesNotMatch(page, /Constellation/i);
  });

  it('TodayStudioClient.tsx delivers full-width Guided Mission Hero, 24-unit selector, 5-lesson spine, Vocab audio, Skill Gym, and zero Partner Arena, Speaking Goal, Streak, Cobalt, or forbidden terms', () => {
    const studio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const mascot = readRepoFile('src/components/ui/SpeakUpCoachAvatar.tsx');

    assert.doesNotMatch(studio, /today-partner-arena/);
    assert.match(topbar, /2-Up Classmate Partner/);
    assert.match(topbar, /\/speaking-studio\?mode=partner/);
    assert.match(studio, /SpeakUpCoachAvatar/);
    assert.match(studio, /PlacementInviteBanner/);
    assert.match(studio, /aria-label="Select study unit"/);
    assert.match(studio, /<optgroup\b/);
    assert.match(studio, /\/lessons\/\$\{lesson\.id\}/);
    assert.match(studio, /today-unit-selector-wrap/);
    assert.match(studio, /data-tour="today-unit-selector"/);
    assert.match(studio, /today-quick-launch-bar/);
    assert.match(studio, /today-lesson-spine-card/);
    assert.match(studio, /today-spine-expand-btn/);
    assert.match(studio, /badge-stage-prominent/);
    assert.doesNotMatch(studio, /today-unit-context-bar/);
    assert.match(studio, /subscribeUrduSupportUpdate/);
    assert.match(studio, /subscribeFluencyXpUpdate/);
    assert.doesNotMatch(studio, /today-vocab-card/);
    assert.doesNotMatch(studio, /today-band-3/);
    assert.doesNotMatch(studio, /today-mission-urdu-wrap/);
    assert.doesNotMatch(studio, /today-mission-focus-card/);
    assert.doesNotMatch(studio, /today-readiness-box/);
    assert.doesNotMatch(studio, /Unit Overview/);
    assert.doesNotMatch(studio, /Today[’']s Speaking Goal/);
    assert.doesNotMatch(studio, /Day Streak/);

    const unitOverview = readRepoFile(
      'src/components/features/learning-path/UnitOverviewClient.tsx'
    );
    assert.match(unitOverview, /<InlineListenRepeatRow\b/);
    assert.match(unitOverview, /targetText=\{item\.ex\}/);
    assert.match(unitOverview, /requiredPhrase=\{item\.word\}/);
    assert.doesNotMatch(
      unitOverview,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'UnitOverviewClient.tsx must contain ZERO Cobalt strings'
    );

    assert.match(mascot, /\/illustrations\/coach-mascot\.webp/);
    assert.match(mascot, /\/illustrations\/coach-gym\.webp/);
    assert.match(mascot, /\/illustrations\/coach-celebrating\.webp/);

    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;
    assert.doesNotMatch(
      studio,
      cobaltPattern,
      'TodayStudioClient.tsx must contain ZERO Cobalt strings'
    );

    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);
    assert.doesNotMatch(
      studio,
      forbiddenRegex,
      'TodayStudioClient.tsx must contain ZERO forbidden exam/grade terms'
    );
  });

  it('Topbar.tsx renders unified Daylight primary navigation links and light brand lockup', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');

    assert.match(topbar, /topbar-primary-nav/);
    assert.match(topbar, /label:\s*'Today'/);
    assert.match(topbar, /label:\s*'All Units'/);
    assert.match(topbar, /label:\s*'1-on-1 AI Coach'/);
    assert.match(topbar, /label:\s*'Practice'/);
    assert.match(topbar, /label:\s*'Progress'/);
    assert.match(topbar, /surface="light"/);
    assert.match(topbar, /hud-back-today-pill/);
    assert.doesNotMatch(topbar, /topbar-floating/);
    assert.doesNotMatch(topbar, /speaking-pill-top/);
    assert.doesNotMatch(topbar, /hud-avatar-chip/);
  });

  it('enforces zero mind-map jargon across all updated student UI files', () => {
    const legacyPattern = /spider-web|constellation/i;
    const filesToVerify = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/layout/Topbar.tsx',
      'src/components/layout/AppShell.tsx',
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/LessonSummaryHandoff.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/components/features/speaking/SpeakingStudioClient.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
    ];

    for (const file of filesToVerify) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        legacyPattern,
        `${file} must contain ZERO mind-map jargon`
      );
    }
  });
});
