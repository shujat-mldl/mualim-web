import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('UX Hardening Wave B — PracticeSubNav, Lesson Step URL, Partner Persistence, Live Speaking, Roving Tablists & popstate Sync', () => {
  it('PracticeSubNav.tsx links both practice studios carrying ?unit= with zero Cobalt strings', () => {
    const subnav = readRepoFile(
      'src/components/features/practice/PracticeSubNav.tsx'
    );

    assert.match(subnav, /\/practice\/vocabulary/);
    assert.match(subnav, /\/practice\/writing-grammar/);
    assert.match(subnav, /\?unit=/);
    assert.match(subnav, /Vocabulary Flashcards/);
    assert.match(subnav, /Skill Gym/);
    assert.match(subnav, /aria-current=/);
    assert.doesNotMatch(subnav, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('Lesson page, LessonWorkspaceClient, LessonCoachDock, QuickWarmUp, and GuidedCountdown enforce F6, F8, F10, and F17', () => {
    const lessonPage = readRepoFile(
      'src/app/(student)/lessons/[lessonId]/page.tsx'
    );
    const workspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );
    const coachDock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );
    const warmUp = readRepoFile(
      'src/components/features/lesson/QuickWarmUp.tsx'
    );
    const rehearsal = readRepoFile(
      'src/components/features/lesson/GuidedCountdown.tsx'
    );

    assert.match(lessonPage, /searchParams\?:/);
    assert.match(lessonPage, /initialStepIndex/);

    assert.match(workspace, /initialStepIndex\?:\s*number/);
    assert.match(workspace, /\?step=/);
    assert.match(workspace, /addEventListener\('popstate'/);
    assert.doesNotMatch(workspace, /Urdu Support:\s*<strong>/);

    assert.match(coachDock, /hintOpenStep === activeStep/);
    assert.match(coachDock, /aria-expanded=\{showHintPopover\}/);
    assert.match(coachDock, /aria-controls="coach-urdu-hint-popover"/);
    assert.match(coachDock, /id="coach-urdu-hint-popover"/);
    assert.match(coachDock, /getActiveOverlayCount/);
    assert.doesNotMatch(coachDock, /Global Urdu:/);

    assert.match(warmUp, /dispatchSpeakingMinutesUpdate/);
    assert.match(rehearsal, /dispatchSpeakingMinutesUpdate/);
  });

  it('SpeakingStudioClient, PartnerTurnStage, and RecordingDock enforce F9, F10, F15, and F18', () => {
    const studio = readRepoFile(
      'src/components/features/speaking/SpeakingStudioClient.tsx'
    );
    const partner = readRepoFile(
      'src/components/features/speaking/PartnerTurnStage.tsx'
    );
    const dock = readRepoFile(
      'src/components/features/speaking/RecordingDock.tsx'
    );

    assert.match(partner, /export interface PartnerTurnResult/);
    assert.match(partner, /export interface PartnerLabPersistedState/);
    assert.match(partner, /persistedState\?:/);
    assert.match(partner, /onPersistedStateChange\?:/);
    assert.match(partner, /dispatchSpeakingMinutesUpdate/);

    assert.match(studio, /PartnerLabPersistedState/);
    assert.match(studio, /partnerStateByTopicId/);
    assert.match(studio, /setPartnerStateByTopicId\(\{\}\)/);
    assert.match(studio, /dispatchSpeakingMinutesUpdate/);
    assert.match(studio, /getActiveOverlayCount\(\) > 0/);
    assert.doesNotMatch(studio, /padding:\s*'3px 8px'/);

    assert.match(dock, /\[Space\] shortcut active/);
  });

  it('GrammarWritingTabs and WritingGrammarLabClient implement WAI-ARIA roving tabIndex and ArrowLeft/ArrowRight navigation', () => {
    const lessonTabs = readRepoFile(
      'src/components/features/lesson/GrammarWritingTabs.tsx'
    );
    const gym = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );

    for (const [label, source] of [
      ['GrammarWritingTabs.tsx', lessonTabs],
      ['WritingGrammarLabClient.tsx', gym],
    ] as const) {
      assert.match(
        source,
        /tabIndex=\{activeTab === 'grammar' \? 0 : -1\}/,
        `${label} must set roving tabIndex on Grammar tab`
      );
      assert.match(
        source,
        /tabIndex=\{activeTab === 'writing' \? 0 : -1\}/,
        `${label} must set roving tabIndex on Writing tab`
      );
      assert.match(source, /ArrowLeft/, `${label} must handle ArrowLeft`);
      assert.match(source, /ArrowRight/, `${label} must handle ArrowRight`);
    }
  });

  it('LearningPathClient, VocabularyLabClient, WritingGrammarLabClient, and TeacherAnalyticsClient sync URL state on popstate', () => {
    const lp = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const vocab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    const gym = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );
    const teacher = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );

    assert.match(vocab, /dispatchSpeakingMinutesUpdate/);
    for (const [label, source] of [
      ['LearningPathClient.tsx', lp],
      ['VocabularyLabClient.tsx', vocab],
      ['WritingGrammarLabClient.tsx', gym],
      ['TeacherAnalyticsClient.tsx', teacher],
    ] as const) {
      assert.match(
        source,
        /addEventListener\('popstate'/,
        `${label} must listen to popstate for Browser Back/Forward sync`
      );
    }
  });

  it('enforces zero Cobalt strings in non-recording Wave B files and zero forbidden curriculum terms', () => {
    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;
    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);

    const nonRecordingFiles = [
      'src/components/features/practice/PracticeSubNav.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/LessonCoachDock.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
    ];

    for (const file of nonRecordingFiles) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        cobaltPattern,
        `${file} must contain ZERO Cobalt strings`
      );
      assert.doesNotMatch(
        source,
        forbiddenRegex,
        `${file} must contain ZERO forbidden exam/grade terms`
      );
    }
  });
});
