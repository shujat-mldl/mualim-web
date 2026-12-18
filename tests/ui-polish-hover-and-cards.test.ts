import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('SS1–SS7 UI Polish, Hover Contrast & Layout Perfection Contracts', () => {
  it('SS1: enforces paired high-contrast hover and active+hover CSS rules across tabs, zone buttons, dark-hero buttons, secondary toggles, and segmented controls', () => {
    const css = readRepoFile('src/app/globals.css');

    assert.match(
      css,
      /\.ielts-step-tab:hover:not\(:disabled\):not\(\.is-active\)\s*\{[^}]*color:\s*#064E3B;/
    );
    assert.match(
      css,
      /\.ielts-step-tab\.is-active:hover:not\(:disabled\)\s*\{[^}]*background:\s*#043927;[^}]*color:\s*#FFFFFF;/
    );
    assert.match(
      css,
      /\.ielts-listening-zone-btn:hover:not\(:disabled\):not\(\.active\)\s*\{[^}]*color:\s*#064E3B;/
    );
    assert.match(
      css,
      /\.ielts-listening-zone-btn\.active:hover:not\(:disabled\)\s*\{[^}]*background:\s*#064E3B;[^}]*color:\s*#FFFFFF;/
    );
    assert.match(
      css,
      /\.btn\.ielts-hero-audio-btn:hover:not\(:disabled\)\s*\{[^}]*color:\s*#FFFFFF;/
    );
    assert.match(
      css,
      /\.btn-secondary\.is-active:hover:not\(:disabled\)\s*\{[^}]*background:\s*#064E3B;[^}]*color:\s*#FFFFFF;/
    );
    assert.match(
      css,
      /\.vocab-studio-hero\s+\.segmented\s+\.segmented-btn\.active:hover[\s\S]*?\.world-map-hero\s+\.segmented\s+\.segmented-btn\.active:hover\s*\{[^}]*background:\s*#FFFFFF;[^}]*color:\s*#04483C;/
    );
  });

  it('SS2: merges Today Band-1 guided mission and 2-Up partner panes inside .today-unified-command-card and syncs loading skeleton', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const loadingSkeleton = readRepoFile('src/app/(student)/loading.tsx');

    assert.match(todayStudio, /className="today-unified-command-card"/);
    assert.match(todayStudio, /data-tour="today-mission-hero"/);
    assert.match(todayStudio, /data-tour="today-partner-arena"/);
    assert.match(todayStudio, /today-mission-focus-card/);
    assert.match(todayStudio, /\/illustrations\/partner-duo\.webp/);
    assert.match(todayStudio, /today-partner-compact-head/);

    assert.match(loadingSkeleton, /today-unified-command-card/);
  });

  it('SS3: enforces non-wrapping .world-map-identity and SVG ring + progressbar inside .world-map-overall-box', () => {
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    assert.match(learningPath, /world-map-identity-copy/);
    assert.match(learningPath, /world-map-overall-box/);
    assert.match(learningPath, /viewBox="0 0 52 52"/);
    assert.match(learningPath, /role="progressbar"/);

    assert.match(
      css,
      /\.world-map-identity[\s\S]*?flex-wrap:\s*nowrap;/
    );
    assert.match(
      css,
      /\.world-map-hero-main\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(275px,\s*320px\);/
    );
  });

  it('SS4 & SS5: defaults Vocabulary Studio to All Cards Grid, orders All Cards Grid first, and keeps .vocab-hero-identity non-wrapping', () => {
    const vocabPage = readRepoFile(
      'src/app/(student)/practice/vocabulary/page.tsx'
    );
    const vocabClient = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    assert.match(
      vocabPage,
      /rawView === 'deck'\s*\?\s*'deck'\s*:\s*rawView === 'workout'\s*\?\s*'workout'\s*:\s*'grid'/
    );
    assert.match(vocabClient, /initialViewMode\s*=\s*'grid'/);

    const switcherStart = vocabClient.indexOf('data-tour="vocab-view-switcher"');
    assert.ok(switcherStart > 0);
    const switcherSlice = vocabClient.slice(switcherStart, switcherStart + 2000);
    const gridIdx = switcherSlice.indexOf('All Cards Grid');
    const deckIdx = switcherSlice.indexOf('Flashcard Deck');
    const gymIdx = switcherSlice.indexOf('Sound &amp; Stress Gym');
    assert.ok(
      gridIdx > 0 && deckIdx > gridIdx && gymIdx > deckIdx,
      'Vocabulary view switcher must order All Cards Grid -> Flashcard Deck -> Sound & Stress Gym'
    );

    assert.match(css, /\.vocab-hero-identity[\s\S]*?flex-wrap:\s*nowrap;/);
  });

  it('SS6 & SS7: upgrades Progress Passport KPIs, milestone progress meters, enlarged 300x252 Pentagon SVG, cushioned .skill-row cards, and keeps zero forbidden terms or stray blue tokens', () => {
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    const competenciesCard = readRepoFile(
      'src/components/features/dashboard/CompetenciesCard.tsx'
    );

    assert.match(progressPage, /passport-kpi-grid/);
    assert.match(progressPage, /passport-kpi-card/);
    assert.match(progressPage, /milestone-micro-track/);
    assert.match(progressPage, /viewBox="0 0 300 252"/);
    assert.match(progressPage, /<polygon[\s\S]*?stroke="#0F766E"/);
    assert.match(progressPage, /className="skill-row competency-skill-card"/);
    assert.match(progressPage, /fluency-radar-legend/);

    assert.match(
      competenciesCard,
      /className="skill-row competency-skill-card"/
    );
    assert.match(competenciesCard, /competency-tier-pill/);

    const forbiddenTerms = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
      'spider' + '-web',
      'constel' + 'lation',
      'play' + 'ers?',
      'Hear' + ' Model',
      'Generate' + ' Fresh AI',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTerms.join('|')})\\b`, 'i');
    const activeBlueRegex = new RegExp(
      `#${'1D4ED8'}|#${'2563EB'}|--${'cobalt'}-|\\b${'cobalt'}\\b`,
      'i'
    );

    for (const relPath of [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/app/(student)/loading.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(student)/practice/vocabulary/page.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/onboarding/PracticeLabProgressiveGuide.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/dashboard/CompetenciesCard.tsx',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
    ]) {
      const content = readRepoFile(relPath);
      assert.doesNotMatch(
        content,
        forbiddenRegex,
        `${relPath} must contain zero forbidden curriculum/legacy terms`
      );
      if (relPath !== 'src/components/features/practice/VocabularyLabClient.tsx') {
        assert.doesNotMatch(
          content,
          activeBlueRegex,
          `${relPath} must contain zero active-recording blue tokens`
        );
      }
    }
  });

  it('SS1–SS4 Accordions & Vault Unification: enforces default-collapsed Stage & IELTS Module Command Cards and unified upsized Spaced Recall Vault card', () => {
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const recallVault = readRepoFile(
      'src/components/features/ielts/IeltsRecallVaultClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    // (a) LearningPathClient: all 4 stages start collapsed, exposes .stage-accordion-trigger + aria-expanded + Expand All Stages, keeps <h2 and zero <h3
    assert.match(learningPath, /Foundation:\s*initialStageFilter === 'Foundation'/);
    assert.match(learningPath, /Developing:\s*initialStageFilter === 'Developing'/);
    assert.match(learningPath, /Intermediate:\s*initialStageFilter === 'Intermediate'/);
    assert.match(learningPath, /Advanced:\s*initialStageFilter === 'Advanced'/);
    assert.match(learningPath, /className="stage-accordion-trigger"/);
    assert.match(learningPath, /aria-expanded=\{isStageExpanded\}/);
    assert.match(learningPath, /Expand All Stages/);
    assert.match(learningPath, /Collapse All Stages/);
    assert.match(learningPath, /<h2\b/);
    assert.doesNotMatch(learningPath, /<h3\b/);

    // (b) IeltsHubClient: all 8 modules m1..m8 start collapsed (false), exposes .ielts-module-accordion-trigger + aria-expanded + Expand All Modules
    for (const modId of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8']) {
      assert.match(
        ieltsHub,
        new RegExp(`\\b${modId}:\\s*false\\b`),
        `IeltsHubClient must initialize ${modId} collapsed (false)`
      );
    }
    assert.match(ieltsHub, /ielts-module-accordion-trigger/);
    assert.match(ieltsHub, /aria-expanded=\{isExpanded\}/);
    assert.match(ieltsHub, /Expand All Modules/);
    assert.match(ieltsHub, /Collapse All Modules/);

    // (c) IeltsRecallVaultClient: unified card wraps both sim-header & sim-papers, uses upsized tactile classes, zero tiny inline overrides
    assert.match(recallVault, /className="mualim-card ielts-vault-unified-card"/);
    assert.match(recallVault, /data-tour="ielts-sim-header"/);
    assert.match(recallVault, /data-tour="ielts-sim-papers"/);
    assert.match(recallVault, /ielts-vault-mode-btn/);
    assert.match(recallVault, /ielts-vault-family-pill/);
    assert.doesNotMatch(recallVault, /fontSize:\s*['"]0\.7rem['"]/);
    assert.doesNotMatch(recallVault, /padding:\s*['"]2px 8px['"]/);
    assert.doesNotMatch(recallVault, /fontSize:\s*['"]0\.82rem['"]/);
    assert.doesNotMatch(recallVault, /padding:\s*['"]5px 12px['"]/);

    // (d) CSS tactile sizing & contrast rules exist
    assert.match(css, /\.ielts-vault-unified-card\s*\{/);
    assert.match(css, /\.ielts-vault-mode-btn\s*\{[^}]*min-height:\s*40px;/);
    assert.match(css, /\.ielts-vault-family-pill\s*\{[^}]*min-height:\s*36px;/);
  });
});
