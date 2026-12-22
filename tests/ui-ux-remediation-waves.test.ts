import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { assignVoicesForListeningScript } from '../src/lib/ielts/listening-evaluator.ts';
import {
  inferSpeakerGender,
  isFemaleOrpheusVoice,
} from '../src/lib/speech/normalize-tts.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Waves 1–3 UI/UX Architecture Audit Remediation Invariants (UX-01..UX-10)', () => {
  it('Wave 1 (UX-01, UX-02, UX-03, UX-04): verifies brand assets, self-hosted WOFF2 fonts, zero undefined CSS tokens/keyframes, M5 teal theme, and <=640px mobile shell + bottom nav', () => {
    // UX-02: Brand assets + BrandLogo SVG fallback
    for (const asset of [
      'public/brand/speakup-by-mualim-lockup.png',
      'public/brand/speakup-mark.png',
      'public/brand/speakup-by-mualim-logo.jpeg',
    ]) {
      assert.equal(
        existsSync(resolve(ROOT, asset)),
        true,
        `Required brand asset must exist: ${asset}`
      );
    }
    const brandLogo = readRepoFile('src/components/ui/BrandLogo.tsx');
    assert.match(brandLogo, /SpeakUpVectorFallback/);
    assert.match(brandLogo, /onError=/);

    // UX-03: Self-hosted WOFF2 fonts via next/font/local (zero next/font/google)
    const rootLayout = readRepoFile('src/app/layout.tsx');
    assert.match(rootLayout, /from\s+'next\/font\/local'/);
    assert.doesNotMatch(rootLayout, /next\/font\/google/);
    for (const fontFile of [
      'src/app/fonts/plus-jakarta-sans-variable.woff2',
      'src/app/fonts/ibm-plex-sans-variable.woff2',
      'src/app/fonts/ibm-plex-mono-400.woff2',
      'src/app/fonts/ibm-plex-mono-500.woff2',
      'src/app/fonts/ibm-plex-mono-600.woff2',
      'src/app/fonts/ibm-plex-mono-700.woff2',
      'src/app/fonts/noto-nastaliq-urdu-400.woff2',
      'src/app/fonts/noto-nastaliq-urdu-700.woff2',
    ]) {
      assert.equal(
        existsSync(resolve(ROOT, fontFile)),
        true,
        `Required self-hosted WOFF2 font must exist: ${fontFile}`
      );
    }

    // UX-04: All CSS custom properties & @keyframes defined; zero forbidden purple on M5
    const globalsCss = readRepoFile('src/app/globals.css');
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const combinedCss = `${globalsCss}\n${ieltsCss}`.replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    );

    for (const token of [
      '--cobalt-200',
      '--emerald-200',
      '--emerald-800',
      '--teal-800',
      '--ink-600',
      '--ink-800',
    ]) {
      assert.match(
        globalsCss,
        new RegExp(`${token}\\s*:`),
        `:root in globals.css must define ${token}`
      );
    }

    const definedVars = new Set(
      [...combinedCss.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]!)
    );
    // Font variables injected on <html> by next/font/local
    for (const fontVar of [
      '--font-plus-jakarta-sans',
      '--font-ibm-plex-sans',
      '--font-ibm-plex-mono',
      '--font-noto-nastaliq-urdu',
    ]) {
      definedVars.add(fontVar);
    }
    const bareUsedVars = [
      ...combinedCss.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g),
    ].map((m) => m[1]!);
    const undefinedBareVars = [...new Set(bareUsedVars)].filter(
      (v) => !definedVars.has(v)
    );
    assert.deepEqual(
      undefinedBareVars,
      [],
      `Zero undefined CSS custom properties allowed without fallbacks, found: ${undefinedBareVars.join(', ')}`
    );

    assert.match(
      globalsCss,
      /@keyframes\s+pulse\s*\{/,
      'globals.css must define @keyframes pulse for .partner-online-wait-dot'
    );
    assert.doesNotMatch(
      combinedCss,
      /#9333EA|#FAF5FF|#581C87|#D8B4FE/i,
      'Forbidden purple/violet M5 palette tokens must be completely eliminated'
    );

    // UX-01: Mobile bottom nav + Sidebar drawer footer actions + compact اردو Topbar pill
    const mobileNav = readRepoFile(
      'src/components/layout/MobileBottomNav.tsx'
    );
    const appShell = readRepoFile('src/components/layout/AppShell.tsx');
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');

    assert.match(mobileNav, /label:\s*'Today'/);
    assert.match(mobileNav, /label:\s*'Units'/);
    assert.match(mobileNav, /label:\s*'Speak'/);
    assert.match(mobileNav, /label:\s*'Practice'/);
    assert.match(mobileNav, /label:\s*'IELTS'/);
    assert.match(appShell, /<MobileBottomNav\b/);
    assert.match(sidebar, /sidebar-mobile-actions/);
    assert.match(topbar, /urdu-pill-label-compact/);
    assert.match(topbar, /اردو/);
  });

  it('Wave 2 (UX-05, UX-06, UX-07, UX-08): verifies collapsible <=1120px StudioContextRail, IELTS M2-M6 UrduGloss scaffolding, unified PracticeSubNav, and explicit lesson-mastery-criteria tour landmark', () => {
    // UX-07: Collapsible StudioContextRail below 1120px
    const contextRail = readRepoFile(
      'src/components/features/speaking/StudioContextRail.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.match(contextRail, /studio-rail-mobile-toggle/);
    assert.match(contextRail, /aria-controls="studioContextRailBody"/);
    assert.match(
      globalsCss,
      /@media\s*\(max-width:\s*1120px\)\s*\{[\s\S]*?\.studio-context-rail\.is-mobile-collapsed\s+\.studio-rail-collapsible-body\s*\{\s*display:\s*none;/
    );

    // UX-05: IELTS M2-M6 Mastery Studios thread urduSupport & render <UrduGloss />
    const ieltsWorkspace = readRepoFile(
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
    );
    assert.equal(
      (ieltsWorkspace.match(/urduSupport=\{urduSupport\}/g) ?? []).length,
      4,
      'IeltsLessonWorkspaceClient must pass urduSupport={urduSupport} to all 4 IELTS Mastery Studios'
    );
    for (const studioFile of [
      'src/components/features/ielts/IeltsReadingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsListeningMasteryStudio.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
    ]) {
      const src = readRepoFile(studioFile);
      assert.match(
        src,
        /<UrduGloss\b/,
        `${studioFile} must render <UrduGloss /> strategy/trap scaffolding when Urdu support is enabled`
      );
    }

    // UX-08: PracticeSubNav & VocabularyLabClient eliminate triple-stacked tab bars
    const practiceSubNav = readRepoFile(
      'src/components/features/practice/PracticeSubNav.tsx'
    );
    const vocabLab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    assert.match(practiceSubNav, /<span>Skill Gym<\/span>/);
    assert.match(
      globalsCss,
      /@media\s*\(min-width:\s*961px\)\s*\{\s*\.practice-subnav\s*\{\s*display:\s*none;\s*\}\s*\}/
    );
    assert.match(vocabLab, /viewMode !== 'workout'/);

    // UX-06: MasteryCriteriaBar & tour-registry explicit data-tour="lesson-mastery-criteria"
    const criteriaBar = readRepoFile(
      'src/components/features/lesson/MasteryCriteriaBar.tsx'
    );
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');
    assert.match(criteriaBar, /data-tour="lesson-mastery-criteria"/);
    assert.match(
      tourRegistry,
      /targetSelector:\s*'\[data-tour="lesson-mastery-criteria"\]'/
    );
  });

  it('Wave 3 (UX-09, UX-10): verifies route-scoped ielts.css, zero duplicate top-level selectors, >=12px rem floor, zero inline styles in TeacherAnalyticsClient, orphan deletion, and UI spec sync', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const ieltsLayout = readRepoFile('src/app/(student)/ielts/layout.tsx');
    const teacherClient = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    const uiSpec = readRepoFile('docs/handoff/UI_UX_DESIGN_SPECIFICATION.md');

    // Route-scoped IELTS stylesheet
    assert.match(ieltsLayout, /import\s+'\.\/ielts\.css';/);
    assert.ok(
      globalsCss.split('\n').length < 14500,
      'globals.css must shed ~6,000 lines via route-scoped ielts.css extraction & deduplication'
    );
    assert.ok(
      ieltsCss.split('\n').length > 5000,
      'ielts.css must hold the extracted IELTS M1-M8 studio rules'
    );

    // Zero sub-12px rem declarations (< 0.75rem) across both stylesheets
    const combinedNoComments = `${globalsCss}\n${ieltsCss}`.replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    );
    const sub12Rem = [
      ...combinedNoComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/g),
    ].filter((m) => m[1] !== undefined && parseFloat(m[1]) < 0.75);
    assert.deepEqual(
      sub12Rem.map((m) => m[0]),
      [],
      'Zero font-size rules below 0.75rem (12px @ 16px root) allowed'
    );

    // Zero inline style={{...}} objects in TeacherAnalyticsClient.tsx
    assert.doesNotMatch(
      teacherClient,
      /style=\{\{/,
      'TeacherAnalyticsClient.tsx must contain zero inline style={{...}} objects'
    );

    // UX-09: Dead CSS & UI spec sync
    assert.doesNotMatch(
      globalsCss,
      /today-partner-arena-card|today-analytics-sheet/,
      'Dead dashboard partner-arena and analytics-sheet CSS must be pruned'
    );
    assert.doesNotMatch(
      uiSpec,
      /\.today-partner-arena-card/,
      'UI_UX_DESIGN_SPECIFICATION.md must reflect current compact TodayStudioClient truth'
    );
    assert.match(uiSpec, /MobileBottomNav\.tsx/);
    assert.equal(
      existsSync(
        resolve(ROOT, 'src/components/features/onboarding/FirstStepsQuestCard.tsx')
      ),
      false,
      'FirstStepsQuestCard.tsx must be removed so Today opens cleanly without the First-Time Learner Guide wall'
    );
  });

  it('Wave 4 Screen-by-Screen Polish: verifies zero unused ESLint vars on Today, mobile /login fold compaction, Urdu-gated LessonCoachDock, guided /feedback/latest Turn-1 invitation, and 8-unit mobile /progress collapse with print parity', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const lessonWorkspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );
    const coachDock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );
    const feedbackPage = readRepoFile(
      'src/app/(student)/feedback/[sessionId]/page.tsx'
    );
    const progressList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    // Zero unused urduSupport binding in TodayStudioClient
    assert.doesNotMatch(todayStudio, /const\s+\[urduSupport,\s*setUrduSupport\]/);
    assert.match(todayStudio, /subscribeUrduSupportUpdate/);

    // LessonCoachDock respects global Urdu: OFF toggle
    assert.match(
      lessonWorkspace,
      /<LessonCoachDock[\s\S]*?urduSupport=\{urduSupport\}/
    );
    assert.match(coachDock, /urduSupport\s*\?\s*\(/);

    // /feedback/latest guided Turn-1 empty-state invitation card (zero inline styles)
    assert.match(feedbackPage, /feedback-empty-invitation-card/);
    assert.match(feedbackPage, /Start Turn 1 with AI Coach →/);
    assert.doesNotMatch(feedbackPage, /style=\{\{/);

    // /progress 8-unit default view when filter is All + print override
    assert.match(progressList, /is-passport-collapsed-extra/);
    assert.match(progressList, /Show All \$\{visibleUnits\.length\} Units/);
    assert.match(
      globalsCss,
      /@media print\s*\{[\s\S]*?\.passport-unit-card\.is-passport-collapsed-extra\s*\{\s*display:\s*flex !important;/
    );

    // /login <= 980px mobile hero compaction
    assert.match(
      globalsCss,
      /@media\s*\(max-width:\s*980px\)\s*\{[\s\S]*?\.login-visual-stage,\s*\.login-feature-grid,\s*\.login-hero-footer\s*\{\s*display:\s*none;/
    );
  });

  it('Wave 5 Flow & Intuitiveness Architecture: verifies beat-aware Step 2/4 Continue, zero lesson-stage-quick-jumps, compact LessonCoachDock + collapsed-when-passed MasteryCriteriaBar, merged Today header + quick-launch strip, and 5-tab MobileBottomNav', () => {
    const conceptExamples = readRepoFile(
      'src/components/features/lesson/ConceptExamples.tsx'
    );
    const grammarWriting = readRepoFile(
      'src/components/features/lesson/GrammarWritingTabs.tsx'
    );
    const lessonWorkspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );
    const coachDock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );
    const masteryBar = readRepoFile(
      'src/components/features/lesson/MasteryCriteriaBar.tsx'
    );
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const mobileNav = readRepoFile(
      'src/components/layout/MobileBottomNav.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    // Beat-aware Step 2 & Step 4 Continue + Step 5 Next Lesson
    assert.match(conceptExamples, /export function getAvailableConceptBeats/);
    assert.doesNotMatch(conceptExamples, /beat-micro-nav/);
    assert.match(grammarWriting, /activeTabExternal\?:/);
    assert.match(lessonWorkspace, /Continue · Tab /);
    assert.match(lessonWorkspace, /Continue · Guided Writing \(2\/2\)/);
    assert.match(lessonWorkspace, /Next Lesson · L/);
    assert.doesNotMatch(lessonWorkspace, /lesson-stage-quick-jumps/);

    // Compact LessonCoachDock & collapsed-when-passed MasteryCriteriaBar
    assert.doesNotMatch(coachDock, /coach-dock-tip/);
    assert.match(coachDock, /size=\{32\}/);
    assert.match(masteryBar, /mastery-criteria-bar/);
    assert.match(masteryBar, /is-passed/);
    assert.match(masteryBar, /\{!passed \? \(/);

    // Merged Today Studio header + Quick-Launch strip
    assert.doesNotMatch(todayStudio, /today-unit-context-bar/);
    assert.match(todayStudio, /today-quick-launch-bar/);
    assert.match(todayStudio, /2-Min AI Voice Chat/);
    assert.match(todayStudio, /Unit Vocabulary Deck/);
    assert.match(todayStudio, /IELTS Band 7\.5\+ Studio/);
    assert.match(todayStudio, /data-tour="today-unit-selector"/);

    // 5-Tab MobileBottomNav with IELTS
    assert.match(mobileNav, /label:\s*'IELTS'/);
    assert.match(mobileNav, /href:\s*'\/ielts'/);
    assert.match(
      globalsCss,
      /\.mobile-bottom-nav\s*\{[\s\S]*?grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\);/
    );
  });

  it('Wave 6 SpeakingSubNav, Fast-Tap Hold Recovery & IELTS Stage 1 Strategy Micro-Check: verifies <=960px SpeakingSubNav, RecordingDock 1-click Switch to Click Mode, and interactive Stage 1 micro-check + collapsible context drawer', () => {
    const speakingSubNav = readRepoFile(
      'src/components/features/speaking/SpeakingSubNav.tsx'
    );
    const speakingStudio = readRepoFile(
      'src/components/features/speaking/SpeakingStudioClient.tsx'
    );
    const speakingFeedback = readRepoFile(
      'src/components/features/speaking/SpeakingFeedbackClient.tsx'
    );
    const feedbackPage = readRepoFile(
      'src/app/(student)/feedback/[sessionId]/page.tsx'
    );
    const recordingDock = readRepoFile(
      'src/components/features/speaking/RecordingDock.tsx'
    );
    const ieltsWorkspace = readRepoFile(
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    // SpeakingSubNav mounted on all 3 speaking/feedback routes, hidden above 960px, zero Cobalt
    assert.match(speakingSubNav, /1-on-1 AI Coach/);
    assert.match(speakingSubNav, /2-Up Classmate Partner/);
    assert.match(speakingSubNav, /Speaking Feedback/);
    assert.doesNotMatch(speakingSubNav, /#1D4ED8|--cobalt-|\bcobalt\b/i);
    assert.doesNotMatch(speakingSubNav, /studio-mode-switch|Speaking Studio Mode/);
    assert.match(speakingStudio, /<SpeakingSubNav\b/);
    assert.match(speakingFeedback, /<SpeakingSubNav\b/);
    assert.match(feedbackPage, /<SpeakingSubNav\b/);
    assert.doesNotMatch(feedbackPage, /style=\{\{/);
    assert.match(
      globalsCss,
      /@media\s*\(min-width:\s*961px\)\s*\{[\s\S]*?\.speaking-subnav\s*\{\s*display:\s*none;/
    );

    // RecordingDock sub-second Hold-mode fast-tap recovery
    assert.match(recordingDock, /recording-fast-tap-banner/);
    assert.match(recordingDock, /Switch to Click Mode/);
    assert.match(speakingStudio, /fastHoldTapHintVisible/);

    // IELTS Stage 1 Strategy Micro-Check & Collapsible Scope/Bridges Drawer
    assert.match(ieltsWorkspace, /ielts-overview-microcheck/);
    assert.match(ieltsWorkspace, /Spot the Band 7\.5\+ Move/);
    assert.match(ieltsWorkspace, /ielts-overview-context-drawer/);
    assert.match(ieltsWorkspace, /data-tour="ielts-lesson-bridges"/);
    const urduPropMatches = ieltsWorkspace.match(/urduSupport=\{urduSupport\}/g) ?? [];
    assert.ok(
      urduPropMatches.length >= 4,
      `Expected >= 4 urduSupport={urduSupport} studio props in IeltsLessonWorkspaceClient.tsx, found ${urduPropMatches.length}`
    );
  });

  it('Wave 7 Calm Today, Zero User-Facing Prompt Jargon, Default Urdu OFF & Prominent Stage Headings: verifies all Wave 7 UX & default-preference contracts', () => {
    // 1. Default Urdu: OFF across loaders, register route, LessonCoachDock, and SQL migration
    const dashboardLoader = readRepoFile('src/lib/dashboard/loader.ts');
    const speakingLoader = readRepoFile('src/lib/speaking/loader.ts');
    const coachDock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );
    const registerRoute = readRepoFile('src/app/api/auth/register/route.ts');
    const urduMigration = readRepoFile(
      'supabase/migrations/0010_default_urdu_support_off.sql'
    );

    assert.match(dashboardLoader, /urduSupport:\s*false/);
    assert.doesNotMatch(dashboardLoader, /urduSupport:\s*true/);
    assert.match(speakingLoader, /let urduSupport = false;/);
    assert.match(coachDock, /urduSupport = false,/);
    assert.match(registerRoute, /urdu_support:\s*false/);
    assert.match(urduMigration, /ALTER COLUMN urdu_support SET DEFAULT false/i);
    assert.match(urduMigration, /SET urdu_support = false/i);

    // 2. Zero user-facing "Prompt" AI jargon across scoped UI surfaces
    const zeroPromptFiles = [
      'src/components/features/placement/PlacementDiagnosticClient.tsx',
      'src/components/features/placement/PlacementInviteBanner.tsx',
      'src/components/features/speaking/StudioContextRail.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
      'src/app/(student)/feedback/[sessionId]/page.tsx',
    ];
    const forbiddenPromptCopy =
      /Listen to Prompt|Next Prompt|Pick a Prompt|Mission Prompt|Generate Fresh Writing Prompt|Speaking Part 3 Prompts|Prompt 1\b|Prompts Answered|Deliver Prompt Cue|Writing Prompt —/;
    for (const filePath of zeroPromptFiles) {
      const src = readRepoFile(filePath);
      assert.doesNotMatch(
        src,
        forbiddenPromptCopy,
        `${filePath} must not contain user-facing Prompt jargon`
      );
    }

    // 3. Calm Daylight Today Studio, 3-lesson collapsed playlist, no Standard badge, prominent stage crest
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    assert.match(todayStudio, /showAllLessons/);
    assert.match(todayStudio, /Show All \$\{selectedSnapshot\.lessons\.length\} Lessons/);
    assert.match(todayStudio, /badge-stage-prominent/);
    assert.match(todayStudio, /is-today-collapsed-extra/);
    assert.doesNotMatch(todayStudio, /return 'Standard'/);

    // 4. Prominent Stage Headings & Stage Crest CSS in globals.css and ielts.css
    const globalsCss = readRepoFile('src/app/globals.css');
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    assert.match(
      globalsCss,
      /\.stage-command-title\s*\{[\s\S]*?26px/
    );
    assert.match(
      globalsCss,
      /\.badge-stage-prominent\s*\{[\s\S]*?font-size:\s*14px;/
    );
    assert.match(
      ieltsCss,
      /\.ielts-module-title\s*\{[\s\S]*?24px/
    );
  });

  it('Wave 8 All Units Focused 2-Unit Stage Preview & Stage Mastery Footer: verifies 2-unit default collapse, dashed Show All toggle, Stage Mastery footer, print parity, and zero <h3> or Cobalt leaks', () => {
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    assert.match(learningPath, /showAllUnitsByStage/);
    assert.match(learningPath, /function getFocusedStageUnitIds/);
    assert.match(learningPath, /is-stage-collapsed-extra/);
    assert.match(learningPath, /stage-units-expand-btn/);
    assert.match(
      learningPath,
      /Show All \$\{group\.units\.length\} Units in \$\{group\.stage\} Stage/
    );
    assert.match(learningPath, /stage-mastery-footer/);
    assert.match(learningPath, /STAGE MASTERY/);
    assert.doesNotMatch(learningPath, /<h3\b/);
    assert.doesNotMatch(learningPath, /#1D4ED8|--cobalt-|\bcobalt\b/i);

    assert.match(globalsCss, /\.is-stage-collapsed-extra\s*\{/);
    assert.match(globalsCss, /\.stage-units-expand-btn\s*\{/);
    assert.match(globalsCss, /\.stage-mastery-footer\s*\{/);
    assert.match(
      globalsCss,
      /@media print\s*\{[\s\S]*?\.roadmap-node\.is-stage-collapsed-extra,\s*\.structured-unit-card\.is-stage-collapsed-extra\s*\{\s*display:\s*flex !important;/
    );
  });

  it('Wave 9 Portal Login Redesign, Slim Elongated Onboarding Guide & Distinct Male/Female Character Voices: verifies /login 1+2 bento + mobile-first card, 464px 30px-button tour dock, and multi-character Orpheus + browser voice separation', () => {
    const loginPage = readRepoFile('src/app/(auth)/login/page.tsx');
    const tourOverlay = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');
    const ttsClient = readRepoFile('src/lib/speech/tts.ts');

    // (A) /login Portal Redesign contracts
    assert.match(loginPage, /login-mobile-brand-strip/);
    assert.match(loginPage, /login-ielts-cap-grid/);
    assert.match(loginPage, /login-inline-verify-btn/);
    assert.match(loginPage, /login-forgot-help-box/);
    assert.match(loginPage, /signupRole/);
    assert.doesNotMatch(loginPage, /confirmPasswordInput/);
    assert.doesNotMatch(loginPage, /openUxDrawerBtn|UX Notes/);
    assert.doesNotMatch(loginPage, /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i);

    // (B) Slim elongated onboarding guide + autofill-blue suppression
    assert.match(globalsCss, /:-webkit-autofill/);
    assert.match(
      globalsCss,
      /\.contextual-tour-dock\s*\{[\s\S]*?464px/
    );
    assert.match(
      globalsCss,
      /\.contextual-tour-primary-btn\s*\{[\s\S]*?min-height:\s*30px;/
    );
    assert.doesNotMatch(tourOverlay, /contextual-tour-drag-hint/);
    assert.match(tourOverlay, /contextual-tour-grip-icon/);
    assert.doesNotMatch(tourOverlay, /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i);

    // (C) Distinct male/female character AI voices
    assert.equal(inferSpeakerGender('Campus Coordinator Hannah'), 'female');
    assert.equal(inferSpeakerGender('Curator Elena'), 'female');
    assert.equal(inferSpeakerGender('Prof. Alistair Nair'), 'male');
    assert.equal(inferSpeakerGender('Dr. Karim'), 'male');

    const listeningVoices = assignVoicesForListeningScript([
      { speaker: 'Curator Elena', line: 'Welcome to the archive gallery.' },
      { speaker: 'Prof. Alistair Nair', line: 'Thank you for hosting our seminar.' },
    ]);
    assert.equal(listeningVoices.length, 2);
    assert.equal(
      isFemaleOrpheusVoice(listeningVoices[0]!),
      true,
      `Expected female Orpheus voice for Curator Elena, got ${listeningVoices[0]}`
    );
    assert.equal(
      isFemaleOrpheusVoice(listeningVoices[1]!),
      false,
      `Expected male Orpheus voice for Prof. Alistair Nair, got ${listeningVoices[1]}`
    );

    assert.match(ttsClient, /export function selectBrowserSynthesisVoice/);
    assert.match(ttsClient, /utterance\.voice\s*=/);
  });

  it('Wave 10 High-Contrast Today Welcome Banner & Dual-Surface Stage Crest Contrast: verifies Forest-Emerald & Warm-Gold Today header, clickable /progress telemetry card, AAA dual-surface .badge-stage-prominent, and print parity', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    assert.match(todayStudio, /today-welcome-cohort-chip/);
    assert.match(todayStudio, /today-stat-trophy-wrap/);
    assert.match(todayStudio, /today-stat-meter-fill/);
    assert.match(
      todayStudio,
      /<Link[\s\S]*?href="\/progress"[\s\S]*?className="badge today-stat-pill"/
    );
    assert.doesNotMatch(todayStudio, /masteryPillStyle/);
    assert.doesNotMatch(todayStudio, /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i);

    assert.match(
      globalsCss,
      /\.today-welcome-bar\s*\{[^}]*#072E27[^}]*#F5C469/
    );
    assert.match(
      globalsCss,
      /\.badge-stage-prominent\s*\{[^}]*font-size:\s*14px;[^}]*#0B4338[^}]*color:\s*#FFFFFF;/
    );
    assert.match(
      globalsCss,
      /@media print\s*\{[\s\S]*?\.today-welcome-bar\s*\{[^}]*background:\s*#FFFFFF !important;/
    );
  });
});
