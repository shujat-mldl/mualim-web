import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Stage 2 — App-Wide Visual Polish, Stage Contrasts & Red-to-Dark-Green Progress Spectrum', () => {
  it('MasteryCriteriaBar renders self-explanatory goal pills, progressbar, Step Mastered contract, zero cryptic met copy, and zero Cobalt', () => {
    const bar = readRepoFile(
      'src/components/features/lesson/MasteryCriteriaBar.tsx'
    );

    assert.match(bar, /import\s+\{\s*getProgressTone\s*\}\s+from\s+'@\/lib\/ui\/progress-tone'/);
    assert.match(bar, /role="region"/);
    assert.match(bar, /aria-label="Step mastery criteria"/);
    assert.match(bar, /role="progressbar"/);
    assert.match(bar, /Step Mastered/);
    assert.match(bar, /Step\s+\{goalWord\}\s+Completed/);
    assert.match(bar, /left to pass/);
    assert.doesNotMatch(bar, /\}\s*met\b/);
    assert.doesNotMatch(bar, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('LessonWorkspaceClient wires data-stage and self-explanatory Steps Completed pill, and globals.css defines all 4 stage-distinct palettes', () => {
    const workspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    assert.match(workspace, /data-stage=\{unit\.stage\}/);
    assert.match(workspace, /of 5 Steps Completed/);
    assert.match(workspace, /getProgressTone/);
    assert.doesNotMatch(workspace, /\/5 Mastered/);

    assert.match(css, /\.lesson-stage-wrapper\[data-stage="Foundation"\]/);
    assert.match(css, /\.lesson-stage-wrapper\[data-stage="Developing"\]/);
    assert.match(css, /\.lesson-stage-wrapper\[data-stage="Intermediate"\]/);
    assert.match(css, /\.lesson-stage-wrapper\[data-stage="Advanced"\]/);
    assert.match(css, /#065F46/);
    assert.match(css, /#115E59/);
    assert.match(css, /#9A3412/);
    assert.match(css, /#831843/);
    assert.match(css, /\.deck-view-switcher\s*\{/);
    assert.match(css, /\.deck-view-btn\s*\{[^}]*min-height:\s*42px;/);
  });

  it('GrammarWritingTabs, VocabularyLabClient, and SpeakingFeedbackClient use beautified .deck-view-switcher toggles and crisp icons', () => {
    const gw = readRepoFile(
      'src/components/features/lesson/GrammarWritingTabs.tsx'
    );
    const vocab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    const feedback = readRepoFile(
      'src/components/features/speaking/SpeakingFeedbackClient.tsx'
    );

    assert.match(gw, /deck-view-switcher/);
    assert.match(gw, /deck-view-btn/);
    assert.match(gw, /GalleryHorizontalEnd/);
    assert.match(gw, /ClipboardList/);
    assert.match(gw, /getProgressTone/);

    assert.match(vocab, /deck-view-switcher/);
    assert.match(vocab, /deck-view-btn/);
    assert.match(vocab, /GalleryHorizontalEnd/);
    assert.match(vocab, /LayoutGrid/);
    assert.match(vocab, /getProgressTone/);

    assert.match(feedback, /deck-view-switcher/);
    assert.match(feedback, /deck-view-btn/);
    assert.match(feedback, /All Cards \(\{cards\.length\}\)/);
    assert.match(feedback, /Needs Retry \(\{pendingCount\}\)/);
    assert.match(feedback, /getProgressTone/);
  });

  it('completes 100% app-wide getProgressTone rollout across every progress bar and circular SVG ring component', () => {
    const progressComponents = [
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/MasteryCriteriaBar.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
      'src/components/features/placement/PlacementDiagnosticClient.tsx',
      'src/components/features/dashboard/CompetenciesCard.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
    ];

    for (const file of progressComponents) {
      const source = readRepoFile(file);
      assert.match(
        source,
        /from\s+'@\/lib\/ui\/progress-tone'/,
        `${file} must import getProgressTone from @/lib/ui/progress-tone`
      );
      assert.match(
        source,
        /getProgressTone\(/,
        `${file} must invoke getProgressTone(...) for progress bars/rings`
      );
    }
  });

  it('enforces zero forbidden terms across all Stage 2 files and zero Cobalt tokens across all 12 non-recording Stage 2 components', () => {
    const forbiddenExamTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenExamRegex = new RegExp(
      `\\b(${forbiddenExamTokens.join('|')})\\b`
    );
    const mindMapRegex = new RegExp(
      `${'spider' + '-web'}|${'constell' + 'ation'}`,
      'i'
    );
    const playerRegex = new RegExp(`\\b${'play' + 'ers?'}\\b`, 'i');
    const staleAiCtaRegex = /Generate Fresh AI|AI Fresh Drill/;
    const cobaltRegex = /#1D4ED8|--cobalt-|\bcobalt\b/i;

    const allStage2Files = [
      'src/components/features/lesson/MasteryCriteriaBar.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/QuickWarmUp.tsx',
      'src/components/features/lesson/ConceptExamples.tsx',
      'src/components/features/lesson/GuidedCountdown.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/lesson/LessonSummaryHandoff.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
      'src/components/features/placement/PlacementDiagnosticClient.tsx',
      'src/components/features/dashboard/CompetenciesCard.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
      'src/app/globals.css',
    ];

    for (const file of allStage2Files) {
      const content = readRepoFile(file);
      assert.doesNotMatch(
        content,
        forbiddenExamRegex,
        `${file} must not contain forbidden exam/grade terms`
      );
      assert.doesNotMatch(
        content,
        mindMapRegex,
        `${file} must not contain obsolete map jargon`
      );
      assert.doesNotMatch(
        content,
        playerRegex,
        `${file} must use Student/Students instead of obsolete game terms`
      );
      assert.doesNotMatch(
        content,
        staleAiCtaRegex,
        `${file} must not contain stale AI Fresh Drill labels`
      );
    }

    const nonRecordingStage2Files = [
      'src/components/features/lesson/MasteryCriteriaBar.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/ConceptExamples.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/lesson/LessonSummaryHandoff.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
      'src/components/features/dashboard/CompetenciesCard.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/progress/ProgressUnitList.tsx',
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
    ];

    for (const file of nonRecordingStage2Files) {
      assert.doesNotMatch(
        readRepoFile(file),
        cobaltRegex,
        `${file} must contain ZERO Cobalt strings`
      );
    }
  });
});
