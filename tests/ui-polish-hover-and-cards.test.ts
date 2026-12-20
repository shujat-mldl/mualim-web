import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  computeVisibleSpotlightRect,
  ONBOARDING_TOUR_REGISTRY,
  selectLeastOverlappingDockPlacement,
  type DockPlacement,
  type RectBox,
} from '../src/lib/onboarding/tour-registry.ts';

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

  it('SS2: renders single full-width Today Band-1 guided mission hero inside .today-unified-command-card with zero partner pane and synced loading skeleton', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const loadingSkeleton = readRepoFile('src/app/(student)/loading.tsx');

    assert.match(todayStudio, /className="today-unified-command-card"/);
    assert.match(todayStudio, /data-tour="today-mission-hero"/);
    assert.doesNotMatch(todayStudio, /today-mission-focus-card/);
    assert.doesNotMatch(todayStudio, /today-mission-urdu-wrap/);
    assert.doesNotMatch(todayStudio, /data-tour="today-partner-arena"/);

    assert.match(loadingSkeleton, /today-unified-command-card/);
    assert.doesNotMatch(loadingSkeleton, /today-partner-arena-card/);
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
      /\.world-map-hero-main\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+auto;/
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
    assert.match(progressPage, /viewBox="0 0 374 190"/);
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
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    const css = readRepoFile('src/app/globals.css');

    // (a) LearningPathClient: auto-expands active stage via defaultExpandedStage, surfaces Current Unit + conditional /placement rescue pill, keeps <h2 and zero <h3
    assert.match(
      learningPath,
      /const defaultExpandedStage:\s*ProficiencyStage\s*=\s*initialStageFilter === 'All' \? currentStage : initialStageFilter;/
    );
    assert.match(learningPath, /Foundation:\s*defaultExpandedStage === 'Foundation'/);
    assert.match(learningPath, /Developing:\s*defaultExpandedStage === 'Developing'/);
    assert.match(learningPath, /Intermediate:\s*defaultExpandedStage === 'Intermediate'/);
    assert.match(learningPath, /Advanced:\s*defaultExpandedStage === 'Advanced'/);
    assert.match(learningPath, /Continue Unit \{activeUnitMeta/);
    assert.match(learningPath, /!placementCompleted && !isStaff[\s\S]*?href="\/placement"/);
    assert.match(learningPath, /className="stage-accordion-trigger"/);
    assert.match(learningPath, /aria-expanded=\{isStageExpanded\}/);
    assert.match(learningPath, /'Expand All'/);
    assert.match(learningPath, /'Collapse All'/);
    assert.match(learningPath, /<h2\b/);
    assert.doesNotMatch(learningPath, /<h3\b/);

    // (b) IeltsHubClient: smart default expansion (firstIncompleteSkillModuleId + due M8 Recall), 4-pill .ielts-quick-jump-bar, keeps Expand/Collapse All Modules
    assert.match(ieltsHub, /firstIncompleteSkillModuleId/);
    assert.match(ieltsHub, /m8:\s*m8Summary\.dueRecallCount > 0/);
    assert.match(ieltsHub, /className="ielts-quick-jump-bar"/);
    assert.match(ieltsHub, /M7 Lexis Dossiers/);
    assert.match(ieltsHub, /M8 Spaced Recall/);
    assert.match(ieltsHub, /M8 Full Mocks/);
    assert.match(ieltsHub, /ielts-module-accordion-trigger/);
    assert.match(ieltsHub, /aria-expanded=\{isExpanded\}/);
    assert.match(ieltsHub, /'Expand All'/);
    assert.match(ieltsHub, /'Collapse All'/);
    assert.doesNotMatch(ieltsHub, /className="accordion-utility-bar"/);
    assert.doesNotMatch(ieltsHub, /ielts-hero-urdu/);

    // (b2) Progress Passport cross-links: Latest Speaking Radar -> /feedback/latest & conditional /placement rescue
    assert.match(
      progressPage,
      /href="\/feedback\/latest"[\s\S]*?Latest Speaking Radar/
    );
    assert.match(
      progressPage,
      /!student\.placementCompleted[\s\S]*?href="\/placement"/
    );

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

  it('SS1–SS6 Layout, Topbar Dropdown, Stage Active Routing & Progress Polish contracts', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const loadingSkeleton = readRepoFile('src/app/(student)/loading.tsx');
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const progressUnitList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    const competenciesCard = readRepoFile(
      'src/components/features/dashboard/CompetenciesCard.tsx'
    );
    const domainTypes = readRepoFile('src/types/domain.ts');
    const loader = readRepoFile('src/lib/dashboard/loader.ts');
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');
    const css = readRepoFile('src/app/globals.css');

    // SS1: Full-width Band 2 + bottom Unit Mastery footer + simplified loading skeleton (zero Band 3 / Today Vocab)
    assert.match(todayStudio, /className="today-band-2"/);
    assert.match(todayStudio, /className="today-spine-footer"/);
    assert.match(todayStudio, /Unit Mastery/);
    assert.match(todayStudio, /Unit Classroom →/);
    assert.doesNotMatch(todayStudio, /today-band-3/);
    assert.doesNotMatch(todayStudio, /today-vocab-card/);
    assert.match(loadingSkeleton, /className="today-band-2"/);
    assert.doesNotMatch(loadingSkeleton, /today-band-3/);
    assert.doesNotMatch(loadingSkeleton, /today-vocab-card/);
    assert.match(
      css,
      /\.today-band-2\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*align-items:\s*stretch;/
    );

    // SS2: Domain-named Topbar dropdowns ("Speaking" & "Practice") + 1-tap XP -> /progress link
    assert.match(topbar, /SPEAKING_DROPDOWN_ITEMS/);
    assert.match(topbar, /PRACTICE_DROPDOWN_ITEMS/);
    assert.match(topbar, /topbar-dropdown-trigger/);
    assert.match(topbar, /topbar-dropdown-menu/);
    assert.match(topbar, /<span>Speaking<\/span>/);
    assert.match(topbar, /aria-label="Speaking"/);
    assert.match(topbar, /<span>Practice<\/span>/);
    assert.match(topbar, /aria-label="Practice"/);
    assert.match(topbar, /label:\s*'Today'/);
    assert.match(topbar, /label:\s*'All Units'/);
    assert.match(topbar, /label:\s*'IELTS'/);
    assert.match(topbar, /label:\s*'1-on-1 AI Coach'/);
    assert.match(topbar, /label:\s*'2-Up Classmate Partner'/);
    assert.match(topbar, /href:\s*'\/speaking-studio\?mode=partner'/);
    assert.match(
      topbar,
      /label:\s*'Speaking Feedback'[\s\S]*?href:\s*'\/feedback\/latest'/
    );
    assert.match(
      topbar,
      /label:\s*'Vocabulary Flashcards'[\s\S]*?href:\s*'\/practice\/vocabulary'/
    );
    assert.match(
      topbar,
      /label:\s*'Sound & Stress Gym'[\s\S]*?href:\s*'\/practice\/vocabulary\?view=workout'/
    );
    assert.match(
      topbar,
      /label:\s*'Skill Gym'[\s\S]*?href:\s*'\/practice\/writing-grammar'/
    );
    assert.match(
      topbar,
      /label:\s*'Listening Quests'[\s\S]*?href:\s*'\/practice\/listening'/
    );
    assert.match(
      topbar,
      /<Link[\s\S]*?href="\/progress"[\s\S]*?className=\{`xp-pill-top/
    );
    assert.match(topbar, /subscribeLabSignOut/);
    assert.match(
      css,
      /\.topbar-dropdown-trigger\.active:hover\s*\{[^}]*color:\s*#FFFFFF;/
    );

    // SS3: Stage-scoped resolveStageActiveUnit + active-collapsed Stage Command Card button + inline Checkpoint 1 & 2 chips
    assert.match(learningPath, /export function resolveStageActiveUnit\(/);
    assert.match(learningPath, /className="stage-banner-quick-action"/);
    assert.match(learningPath, /stage-go-active-btn/);
    assert.match(learningPath, /Continue U\{stageActiveUnit\.orderIndex\} →/);
    assert.match(learningPath, /group\.stage === currentStage &&\s*!isStageExpanded/);
    assert.match(learningPath, /stage-checkpoint-chip/);
    assert.doesNotMatch(learningPath, /checkpoint-banner/);
    assert.match(learningPath, /href=\{`\/units\/\$\{stageActiveUnit\.id\}`\}/);
    const stageTriggerBlocks =
      learningPath.match(
        /<button[^>]*stage-accordion-trigger[\s\S]*?<\/button>/g
      ) ?? [];
    assert.ok(
      stageTriggerBlocks.length >= 1,
      'Expected stage-accordion-trigger button block'
    );
    for (const block of stageTriggerBlocks) {
      assert.doesNotMatch(
        block,
        /stage-go-active-btn/,
        'stage-go-active-btn must NOT be nested inside <button className="stage-accordion-trigger">'
      );
    }
    assert.doesNotMatch(
      learningPath,
      /href=\{`\/units\/\$\{activeUnitId\}`\}/,
      'Stage quick CTA must not hardcode global activeUnitId'
    );
    assert.doesNotMatch(
      learningPath,
      /Go to Active Unit/,
      'Stage banners must not render redundant Go to Active Unit buttons on inactive stages'
    );

    // SS4: ProgressUnitList dropdown, stage top accents & live lesson/vocab telemetry
    assert.match(progressUnitList, /<select[\s\S]*?aria-label="Filter passport units by stage"/);
    assert.doesNotMatch(progressUnitList, /Open Learning Path/);
    assert.doesNotMatch(progressUnitList, /Open World Map/);
    assert.match(progressUnitList, /passport-unit-telemetry/);
    assert.match(progressUnitList, /lessonsCompleted/);
    assert.match(progressUnitList, /practicedVocabCount/);
    assert.match(domainTypes, /lessonsCompleted\?:\s*number/);
    assert.match(domainTypes, /practicedVocabCount\?:\s*number/);
    assert.match(loader, /totalVocabCount:\s*unit\.vocab\.length/);
    assert.match(tourRegistry, /Stage Filter Dropdown/);
    assert.doesNotMatch(tourRegistry, /Stage Filter Pills/);

    // SS5 & SS6: Progress hero cleanup, eyebrow removals, bigger Milestones & compact Competencies
    assert.doesNotMatch(progressPage, /Unit World Map/);
    assert.doesNotMatch(progressPage, /Passport Stamps/);
    assert.doesNotMatch(progressPage, /Live Mastery/);
    assert.doesNotMatch(competenciesCard, /Live Mastery/);
    assert.match(progressPage, /milestones-showcase-card/);
    assert.match(progressPage, /competencies-compact-card/);
    assert.match(competenciesCard, /competencies-compact-card/);
    assert.match(progressPage, /viewBox="0 0 374 190"/);
    assert.match(progressPage, /<polygon[\s\S]*?stroke="#0F766E"/);
    assert.match(css, /\.milestones-showcase-card\s*\{[^}]*padding:\s*24px 26px;/);
    assert.match(css, /\.competencies-compact-card\s*\{[^}]*padding:\s*15px 18px;/);
  });

  it('enforces 2-3 line game guide brevity, visible-workspace spotlight clamping, and 4-corner anti-collision dock placement', () => {
    const overlaySource = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    // 1. All 21 tours strictly enforce 2-3 line game brevity (40..130 chars)
    const tourEntries = Object.entries(ONBOARDING_TOUR_REGISTRY);
    assert.equal(tourEntries.length, 21);
    for (const [routeKey, tour] of tourEntries) {
      for (const step of tour.steps) {
        const len = step.body.trim().length;
        assert.ok(
          len >= 40 && len <= 130,
          `${routeKey}:${step.id} body length must stay within 40..130 chars, got ${len}`
        );
      }
    }

    // 2. ContextualTourOverlay removes intimidating eyebrow, highlights checklist & Try It Now strip
    assert.doesNotMatch(overlaySource, /contextual-tour-highlights/);
    assert.doesNotMatch(overlaySource, /contextual-tour-try-strip/);
    assert.doesNotMatch(overlaySource, /contextual-tour-eyebrow/);
    assert.match(overlaySource, /computeVisibleSpotlightRect/);
    assert.match(overlaySource, /selectLeastOverlappingDockPlacement/);
    assert.match(overlaySource, /pickUppermostVisibleTourStepIndex/);
    assert.match(css, /\.contextual-tour-dock\.dock-top-left\s*\{/);

    // 3. computeVisibleSpotlightRect clamps targets extending above sticky Topbar to visibleTopFloor (never y=4)
    const clamped = computeVisibleSpotlightRect(
      { top: -40, left: 20, width: 520, height: 220 },
      1280,
      800,
      76
    );
    assert.ok(clamped, 'Expected visible clamped spotlight rect');
    assert.equal(clamped.top, 76);
    assert.ok(clamped.height >= 24 && clamped.top + clamped.height <= 792);

    // 4. 4-corner anti-collision dock placement avoids upper-corner crowding & switches cleanly when bottom-right is occupied
    const candidates: Record<DockPlacement, RectBox> = {
      'bottom-right': { top: 582, left: 916, width: 344, height: 200 },
      'bottom-left': { top: 582, left: 20, width: 344, height: 200 },
      'top-right': { top: 86, left: 916, width: 344, height: 200 },
      'top-left': { top: 86, left: 20, width: 344, height: 200 },
    };

    const upperLeftTarget: RectBox = {
      top: 80,
      left: 20,
      width: 520,
      height: 180,
    };
    assert.equal(
      selectLeastOverlappingDockPlacement(upperLeftTarget, candidates, 1280),
      'bottom-right'
    );

    const bottomRightTarget: RectBox = {
      top: 540,
      left: 840,
      width: 400,
      height: 220,
    };
    const placementWhenBottomRightBusy = selectLeastOverlappingDockPlacement(
      bottomRightTarget,
      candidates,
      1280
    );
    assert.ok(
      placementWhenBottomRightBusy === 'bottom-left' ||
        placementWhenBottomRightBusy === 'top-right',
      `Expected bottom-left or top-right when bottom-right is occupied, got ${placementWhenBottomRightBusy}`
    );

    const fullBottomTarget: RectBox = {
      top: 560,
      left: 20,
      width: 1240,
      height: 220,
    };
    assert.equal(
      selectLeastOverlappingDockPlacement(fullBottomTarget, candidates, 1280),
      'top-right'
    );
  });

  it('SS1–SS4 surgical polish: compact Today vocab spacing + footer, clean checkpoint banners, and 48px aligned welcome bar controls', () => {
    const css = readRepoFile('src/app/globals.css');
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );

    // SS1: No bloated space-between on .today-vocab-mini-list; 4 featured words + .today-vocab-footer
    assert.doesNotMatch(
      css,
      /\.today-vocab-mini-list\s*\{[^}]*justify-content:\s*space-between;/
    );
    assert.match(
      css,
      /\.today-vocab-card\s+\.today-vocab-mini-list\s*\{[^}]*justify-content:\s*flex-start;/
    );
    assert.doesNotMatch(todayStudio, /today-vocab-card|today-vocab-footer/);

    // SS2 & SS3: Active-collapsed stage quick CTA + inline Checkpoint 1 & 2 chips (zero standalone checkpoint banners)
    assert.match(learningPath, /stage-go-active-btn/);
    assert.match(learningPath, /Continue U\{stageActiveUnit\.orderIndex\} →/);
    assert.match(learningPath, /group\.stage === currentStage &&\s*!isStageExpanded/);
    assert.match(learningPath, /stage-checkpoint-chip/);
    assert.doesNotMatch(learningPath, /checkpoint-banner/);

    // SS4: Pixel-aligned Today welcome bar + 40px / 12px radius stat pill & unit selector
    assert.match(
      css,
      /\.today-welcome-bar\s*\{[^}]*align-items:\s*center;/
    );
    assert.match(
      css,
      /\.today-stat-pill\s*\{[^}]*height:\s*40px;[^}]*border-radius:\s*12px;/
    );
    assert.match(
      css,
      /\.today-unit-selector-wrap\s*\{[^}]*height:\s*40px;[^}]*border-radius:\s*12px;/
    );
  });

  it('SS1–SS4 Today & IELTS Hub declutter: removes Hear Coach Briefing, redundant Band-2 header buttons, and collapsed track-view meta while syncing tour copy', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');

    // TodayStudioClient removals & preserved landmarks
    assert.doesNotMatch(todayStudio, /Hear Coach Briefing/);
    assert.doesNotMatch(todayStudio, /All \{data\.unitSnapshots\.length\} Units/);
    assert.doesNotMatch(todayStudio, /<span>Flashcard Deck →<\/span>/);
    assert.doesNotMatch(todayStudio, /Unit Overview/);
    assert.match(todayStudio, /Unit Classroom →/);
    assert.doesNotMatch(
      todayStudio,
      /All \{selectedSnapshot\.unit\.totalVocabCount\} Words →/
    );

    // IeltsHubClient removals & preserved landmarks
    assert.doesNotMatch(ieltsHub, /Hear Coach Briefing/);
    assert.doesNotMatch(ieltsHub, /handlePlayHubBriefing/);
    assert.doesNotMatch(ieltsHub, /ielts-preview-track-meta/);
    assert.match(ieltsHub, /'Explore'/);
    assert.match(ieltsHub, /'Hide'/);
    assert.match(ieltsHub, /ielts-preview-lesson-chip/);
    assert.match(ieltsHub, /ielts-stage-segments/);

    // tour-registry.ts synchronization
    assert.doesNotMatch(tourRegistry, /Hear Coach Briefing/);
  });

  it('SS1–SS2 Band-3 Coaching & 5-Skill Mastery telemetry + Structured Index Daylight Game Studio theme', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    // SS1: Compact Today Studio architecture & SS5 app-wide viewport density CSS
    assert.match(todayStudio, /today-unit-context-bar/);
    assert.match(todayStudio, /size=\{56\}/);
    assert.match(todayStudio, /className="mualim-card today-lesson-spine-card"/);
    assert.doesNotMatch(todayStudio, /today-band-3/);
    assert.doesNotMatch(todayStudio, /today-vocab-card/);
    assert.match(css, /--topbar-h:\s*64px;/);
    assert.match(css, /\.workspace-content\s*\{[^}]*max-width:\s*1400px;/);

    // SS2: LearningPathClient Structured Index SpeakUp theme
    assert.match(learningPath, /className="structured-index-shell"/);
    assert.match(learningPath, /className="structured-stage-ribbon"/);
    assert.match(learningPath, /structured-unit-card/);
    assert.match(learningPath, /className="structured-objectives-panel"/);
    assert.match(learningPath, /structured-lesson-row/);
    assert.match(learningPath, /structured-lesson-orb/);
    assert.doesNotMatch(learningPath, /● Continue/);
    assert.doesNotMatch(learningPath, /<h3\b/);

    // CSS definitions & balanced curly braces
    assert.match(css, /\.today-pulse-skill-grid\s*\{/);
    assert.match(css, /\.structured-stage-ribbon\s*\{/);
    assert.match(css, /\.mualim-card\.structured-unit-card\s*\{/);
    assert.match(css, /\.structured-lesson-orb\s*\{/);
    const openBraces = (css.match(/\{/g) || []).length;
    const closeBraces = (css.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'globals.css curly braces must stay balanced');
  });

  it('SS1–SS3 Learning Path labels, 2-line utility copy, linked Today stage badge, and tour sync', () => {
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');
    const css = readRepoFile('src/app/globals.css');

    // P1, P3 & P6: Compact Map | Syllabus toggle, URL reset, 7-segment clickable bars, subtle Pin to Today & collapsible Syllabus
    assert.match(learningPath, /<span>Map<\/span>/);
    assert.match(learningPath, /<span>Syllabus<\/span>/);
    assert.doesNotMatch(learningPath, /Quest World Map/);
    assert.doesNotMatch(learningPath, /Structured Index/);
    assert.match(learningPath, /params\.set\('view', 'structured'\)/);
    assert.match(learningPath, /params\.delete\('view'\)/);
    assert.match(learningPath, /quest-lesson-segment/);
    assert.match(learningPath, /quest-pin-today-btn/);
    assert.match(learningPath, /expandedStructuredUnits/);
    assert.doesNotMatch(learningPath, /accordion-utility-bar/);
    assert.doesNotMatch(learningPath, /Open Quest/);
    assert.doesNotMatch(learningPath, /ielts-pathway-launch-card/);

    // SS3: TodayStudioClient stage badge bound & linked to selectedSnapshot.unit.stage
    const eyebrowMatch = todayStudio.match(
      /<div className="today-welcome-eyebrow">[\s\S]*?<\/div>/
    );
    assert.ok(eyebrowMatch, 'Expected .today-welcome-eyebrow block in TodayStudioClient.tsx');
    assert.match(eyebrowMatch[0], /today-stage-badge-link/);
    assert.match(
      eyebrowMatch[0],
      /\/learning-path\?stage=\$\{encodeURIComponent\(selectedSnapshot\.unit\.stage\)\}/
    );
    assert.match(eyebrowMatch[0], /\{selectedSnapshot\.unit\.stage\} Stage/);
    assert.doesNotMatch(eyebrowMatch[0], /\{student\.currentStage\} Stage/);

    // Tour registry synchronization
    assert.match(tourRegistry, /Switch Between Map & Collapsible Syllabus/);
    assert.match(tourRegistry, /7-Segment Clickable Lesson Bar/);
    assert.doesNotMatch(tourRegistry, /Quest World Map/);
    assert.doesNotMatch(tourRegistry, /Structured Index/);
    assert.doesNotMatch(tourRegistry, /Units & Lessons List/);

    // Scoped CSS & balanced braces
    assert.match(css, /\.accordion-utility-copy\.is-two-line\s*\{/);
    assert.match(
      css,
      /\.badge\.badge-teal\.today-stage-badge-link:hover\s*\{[^}]*color:\s*#FFFFFF;/
    );
    const openBraces = (css.match(/\{/g) || []).length;
    const closeBraces = (css.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'globals.css curly braces must stay balanced');
  });

  it('SS1–SS3 Explore All Units label, IELTS hero badge cleanup, 3 sculpted dropdowns, and live added/dropped filter diff cues', () => {
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');
    const css = readRepoFile('src/app/globals.css');

    // SS1: LearningPathClient compact Explore toggle label
    assert.match(learningPath, /'Explore'/);
    assert.doesNotMatch(learningPath, /Show \$\{group\.units\.length\} Units/);

    // SS2: IeltsHubClient hero badge cleanup (while keeping inline open-access readiness pill intact)
    const heroBadgesMatch = ieltsHub.match(
      /<div className="ielts-hero-badges">[\s\S]*?<\/div>/
    );
    assert.ok(heroBadgesMatch, 'Expected .ielts-hero-badges block in IeltsHubClient.tsx');
    assert.doesNotMatch(heroBadgesMatch[0], /<span>100% Open Access<\/span>/);
    assert.match(
      ieltsHub,
      /100% Open Access — Nothing Is Locked/
    );

    // SS3: 3 sculpted accessible <select> dropdowns & live added/dropped diff cues
    assert.match(ieltsHub, /aria-label="Select IELTS Track"/);
    assert.match(ieltsHub, /aria-label="Select Target IELTS Band"/);
    assert.match(ieltsHub, /aria-label="Filter lessons by track"/);
    assert.match(ieltsHub, /triggerFilterDiff\(/);
    assert.match(ieltsHub, /className="ielts-filter-diff-banner"/);
    assert.match(ieltsHub, /is-just-added/);
    assert.match(ieltsHub, /is-just-dropped/);
    assert.match(ieltsHub, /className="ielts-lesson-dropped-slot"/);

    // Tour registry sync for ielts-hub-track
    const ieltsTrackStep = ONBOARDING_TOUR_REGISTRY['ielts-hub'].steps.find(
      (s) => s.id === 'ielts-hub-track'
    );
    assert.ok(ieltsTrackStep, 'Expected ielts-hub-track step in tour registry');
    assert.match(ieltsTrackStep.body, /three quick dropdowns/i);
    assert.ok(
      ieltsTrackStep.body.trim().length >= 40 &&
        ieltsTrackStep.body.trim().length <= 130,
      'ielts-hub-track body must stay within 40..130 chars'
    );
    assert.match(tourRegistry, /Choose Your IELTS Track, Target Band & Lesson Filter/);

    // Scoped CSS rules & balanced braces
    assert.match(css, /\.ielts-controls-dropdown-grid\s*\{/);
    assert.match(css, /\.ielts-select-wrap\s*\{/);
    assert.match(css, /\.ielts-preview-lesson-chip\.is-just-added\s*\{/);
    assert.match(css, /\.ielts-preview-lesson-chip\.is-just-dropped\s*\{/);
    assert.match(css, /\.ielts-lesson-dropped-slot\s*\{/);
    const openBraces = (css.match(/\{/g) || []).length;
    const closeBraces = (css.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'globals.css curly braces must stay balanced');
  });

  it('SS1–SS4 50-word vocab pagination, ProgressUnitList button cleanup, crisp 374x190 Pentagon SVG, and Pentagon Profile label removal', () => {
    const vocabLab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    const progressUnitList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    const css = readRepoFile('src/app/globals.css');

    // SS1: VocabularyLabClient 50-word All Cards Grid pagination
    assert.match(vocabLab, /const VOCAB_GRID_PAGE_SIZE = 50;/);
    assert.match(vocabLab, /paginatedGridCards\.map\(/);
    assert.match(vocabLab, /const globalCardIdx = gridPageStartIdx \+ pageOffsetIdx;/);
    assert.match(vocabLab, /setDeckIndex\(globalCardIdx\)/);
    assert.match(vocabLab, /className="mualim-card vocab-pagination-bar"/);
    assert.match(vocabLab, /Go to Page \$\{safeGridPage \+ 1\}\/\$\{totalGridPages\}/);
    assert.match(vocabLab, /vocab-page-pill/);

    // SS2: ProgressUnitList removes Open Learning Path button while keeping stage <select>
    assert.doesNotMatch(progressUnitList, /Open Learning Path/);
    assert.match(
      progressUnitList,
      /<select[\s\S]*?aria-label="Filter passport units by stage"/
    );

    // SS3 & SS4: Progress page 374x190 Pentagon SVG (pentMaxR = 80) & zero Pentagon Profile badge
    assert.match(progressPage, /viewBox="0 0 374 190"/);
    assert.match(progressPage, /const pentMaxR = 80;/);
    assert.doesNotMatch(progressPage, /Pentagon Profile/);

    // Scoped CSS & balanced braces
    assert.match(
      css,
      /\.competencies-compact-card \.fluency-radar-svg\s*\{[^}]*max-width:\s*374px;/
    );
    assert.match(css, /\.mualim-card\.vocab-pagination-bar\s*\{/);
    assert.match(
      css,
      /\.vocab-page-pill\.active,\s*\n\s*\.vocab-page-pill\.active:hover\s*\{[^}]*color:\s*#FFFFFF;/
    );
    const openBraces = (css.match(/\{/g) || []).length;
    const closeBraces = (css.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'globals.css curly braces must stay balanced');
  });

  it('SS1 Today vocab listen/repeat full-width flex balance and zero-minimalist purge guard', () => {
    const css = readRepoFile('src/app/globals.css');
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const loadingSkeleton = readRepoFile('src/app/(student)/loading.tsx');

    // SS1: Balanced Hear Sentence / Repeat Sentence full-width flex distribution in Today vocab mini cards
    assert.match(
      css,
      /\.today-vocab-mini-card \.listen-repeat-row\s*\{[^}]*justify-content:\s*space-between;[^}]*width:\s*100%;/
    );
    assert.match(
      css,
      /\.today-vocab-mini-card \.listen-repeat-row > \.listen-repeat-btn,\s*\n\.today-vocab-mini-card \.listen-repeat-row > \.listen-repeat-mic-btn\s*\{[^}]*flex:\s*1 1 0;[^}]*justify-content:\s*center;/
    );

    // Minimalist Purge Guard: zero lingering minimalist experiment identifiers across core studio files
    const minimalistTokens = [
      'today-' + 'minimal-',
      'today-' + 'topic-micro-label',
      'world-' + 'map-filter-row',
      'world-' + 'ielts-minimal-link',
      'ielts-' + 'minimal-header',
      'ielts-' + 'minimal-eyebrow',
    ];
    const minimalistGuard = new RegExp(minimalistTokens.join('|'));
    for (const [label, content] of [
      ['TodayStudioClient.tsx', todayStudio],
      ['LearningPathClient.tsx', learningPath],
      ['src/app/(student)/loading.tsx', loadingSkeleton],
      ['src/app/globals.css', css],
    ] as const) {
      assert.doesNotMatch(
        content,
        minimalistGuard,
        `${label} must contain ZERO minimalist experiment remnants`
      );
    }
  });
});
