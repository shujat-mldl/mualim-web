import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Phase D — Flashcard Vocabulary Deck, Skill Gym, 4-Stage Quest World Map & Mastery Passport', () => {
  it('Vocabulary Practice page parses q & view params and VocabularyLabClient delivers Flashcard Deck, 0.85x audio, HUD Urdu sync, and Constellation links', () => {
    const page = readRepoFile('src/app/(student)/practice/vocabulary/page.tsx');
    const client = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );

    assert.match(page, /q\?:\s*string\s*\|\s*string\[\]/);
    assert.match(page, /view\?:\s*string\s*\|\s*string\[\]/);
    assert.match(page, /initialSearchQuery/);
    assert.match(page, /initialViewMode/);

    assert.match(client, /SpeakUpCoachAvatar/);
    assert.match(client, /Flashcard Deck/);
    assert.match(client, /All Cards Grid/);
    assert.match(client, /Recall Flip Challenge/);
    assert.match(client, /0\.85x Slow/);
    assert.match(client, /1\.0x Natural/);
    assert.match(client, /Hear Sentence/);
    assert.match(client, /subscribeUrduSupportUpdate/);
    assert.doesNotMatch(client, /Urdu Support:\s*<strong>/);
    assert.match(client, /PracticeSubNav/);
    assert.match(client, /subscribeLabSignOut/);
    assert.match(client, /\/dashboard/);
    assert.match(client, /ArrowRight/);
    assert.match(client, /ArrowLeft/);
  });

  it('WritingGrammarLabClient delivers Sweatband Coach Skill Gym, .puzzle-slot blanks, #writing hash support, and zero active-recording blue', () => {
    const gym = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );

    assert.match(gym, /SpeakUpCoachAvatar/);
    assert.match(gym, /PracticeSubNav/);
    assert.match(gym, /variant=\{isCurrentUnitAced \? 'celebrating' : 'gym'\}/);
    assert.match(gym, /puzzle-slot/);
    assert.match(gym, /window\.location\.hash === '#writing'/);
    assert.match(gym, /\/dashboard\?unit=/);
    assert.match(gym, /Card Deck/);
    assert.match(gym, /Full Sheet/);
    assert.match(gym, /keyword-chip-live/);
    assert.match(gym, /autoComplete="off"/);
    assert.doesNotMatch(gym, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('LearningPathClient preserves Wave-2 a11y & Journey 7 contracts while delivering 4-Stage Quest World Map and zero active-recording blue', () => {
    const lp = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );

    assert.match(lp, /params\.set\('view', 'structured'\)/);
    assert.match(lp, /router\.replace\(/);
    assert.match(lp, /<h2\b/);
    assert.doesNotMatch(lp, /<h3\b/);
    assert.doesNotMatch(lp, /opacity:\s*0\.74/);
    assert.match(lp, /role="progressbar"/);
    assert.match(lp, /roadmap-node/);
    assert.match(lp, /Continue Unit →/);
    assert.match(lp, /· Current/);
    assert.match(lp, /SpeakUpCoachAvatar/);
    assert.match(lp, /world-map-stage-group/);
    assert.match(lp, /quest-winding-grid/);
    assert.match(lp, /\/dashboard\?unit=/);
    assert.doesNotMatch(lp, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('Progress Mastery Passport renders SpeakUpCoachAvatar, 5-Competency Pentagon SVG, Milestone Badges, Stage Filter, and zero active-recording blue', () => {
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    const unitList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );

    assert.match(progressPage, /SpeakUpCoachAvatar/);
    assert.match(progressPage, /Earned Fluency Milestones/);
    assert.match(progressPage, /<polygon[\s\S]*?stroke="#0F766E"/);
    assert.match(progressPage, /passport-hero/);
    assert.match(progressPage, /milestone-badge-grid/);
    assert.match(progressPage, /role="progressbar"/);
    assert.doesNotMatch(progressPage, /#1D4ED8|--cobalt-|\bcobalt\b/i);

    assert.match(unitList, /passport-unit-grid/);
    assert.match(unitList, /Filter passport units by stage/);
    assert.match(unitList, /\/dashboard\?unit=/);
    assert.doesNotMatch(unitList, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('enforces zero forbidden curriculum terms across all Phase D files and updated design specification', () => {
    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);

    const phaseDFiles = [
      'src/app/(student)/practice/vocabulary/page.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
      'docs/handoff/UI_UX_DESIGN_SPECIFICATION.md',
    ];

    for (const file of phaseDFiles) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        forbiddenRegex,
        `${file} must not contain forbidden exam/grade terms`
      );
    }
  });
});
