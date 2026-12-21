import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Phase B — One-Beat Interactive Lesson Stage, Coach Dock & Unit Quest Hub', () => {
  it('LessonCoachDock wires SpeakUpCoachAvatar, live TTS sync, 0.85x/1.0x/1.15x pace switcher, and Urdu hint popover', () => {
    const dock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );

    assert.match(dock, /SpeakUpCoachAvatar/);
    assert.match(dock, /subscribeTtsPlayback/);
    assert.match(dock, /0\.85x Calm/);
    assert.match(dock, /1\.0x Natural/);
    assert.match(dock, /1\.15x Fast/);
    assert.match(dock, /Hear Coach Tip/);
    assert.match(dock, /Show Coach Urdu Hint/);
    assert.match(dock, /UrduGloss/);
    assert.match(dock, /aria-label="SpeakUp Coach assistant"/);
  });

  it('LessonWorkspaceClient mounts LessonCoachDock, syncs global Urdu events, and links to Spider-Web Constellation', () => {
    const workspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );

    assert.match(workspace, /<LessonCoachDock\b/);
    assert.match(workspace, /subscribeUrduSupportUpdate/);
    assert.doesNotMatch(workspace, /Urdu Support:\s*<strong>/);
    assert.match(workspace, /\/dashboard\?unit=/);
    assert.match(workspace, /lesson-stage-shell/);
    assert.match(workspace, /coachRate/);
  });

  it('Steps 1, 3, and 5 integrate SpeakUpCoachAvatar and connected Spider-Web Constellation handoffs', () => {
    const warmup = readRepoFile(
      'src/components/features/lesson/QuickWarmUp.tsx'
    );
    const slipCard = readRepoFile(
      'src/components/features/lesson/SpotTheSlipCard.tsx'
    );
    const guided = readRepoFile(
      'src/components/features/lesson/GuidedCountdown.tsx'
    );
    const summary = readRepoFile(
      'src/components/features/lesson/LessonSummaryHandoff.tsx'
    );

    assert.match(warmup, /SpeakUpCoachAvatar/);
    assert.match(warmup, /<SpotTheSlipCard\b/);
    assert.match(slipCard, /<InlineListenRepeatRow\b/);
    assert.match(slipCard, /<SlipFeedbackModal\b/);
    assert.match(warmup, /Record 15-Sec Warm-Up/);
    assert.match(warmup, /Listening to your 15-second warm-up…/);
    assert.match(warmup, /Finish &amp; Verify Warm-Up/);

    assert.match(guided, /SpeakUpCoachAvatar/);
    assert.match(guided, /<InlineListenRepeatRow\b/);
    assert.match(guided, /Start 30-Second Rehearsal/);
    assert.match(guided, /Recording Guided Rehearsal/);
    assert.match(guided, /Finish &amp; Verify Rehearsal/);
    assert.match(guided, /keyword-chip-live/);
    assert.match(guided, /Play My Rehearsal/);
    assert.match(guided, /Compare \(Coach → Me\)/);
    assert.match(guided, /URL\.createObjectURL/);
    assert.match(guided, /URL\.revokeObjectURL/);
    assert.match(guided, /subscribeLabSignOut/);

    assert.match(summary, /SpeakUpCoachAvatar/);
    assert.match(summary, /variant="celebrating"/);
    assert.match(summary, /Lesson Milestone Reached · \+50 Fluency XP/);
    assert.match(summary, /Open AI Speaking Studio/);
    assert.match(summary, /\/dashboard\?unit=/);
  });

  it('Step 2 ConceptExamples enforces phonology-first beat order, wires InlineListenRepeatRow, preserves Milestone 6B dialogue Urdu contract, and avoids L1 jargon', () => {
    const concept = readRepoFile(
      'src/components/features/lesson/ConceptExamples.tsx'
    );

    assert.match(
      concept,
      /useState<ConceptBeatId>\(\s*hasStressContent \? 'stress' : 'models'\s*\)/
    );
    const stressLabelIdx = concept.indexOf('1. Stress & Pronunciation');
    const modelsLabelIdx = concept.indexOf('. Rule & Model Voices');
    const slipsLabelIdx = concept.indexOf('. Common Speaking Slips');
    const dialogueLabelIdx = concept.indexOf('. Karaoke Dialogue');
    assert.ok(stressLabelIdx > 0, 'Must include 1. Stress & Pronunciation beat');
    assert.ok(
      stressLabelIdx < modelsLabelIdx &&
        modelsLabelIdx < slipsLabelIdx &&
        slipsLabelIdx < dialogueLabelIdx,
      'Step 2 beats must follow phonology-first order: Stress -> Rule & Model Voices -> Common Speaking Slips -> Karaoke Dialogue'
    );

    assert.match(concept, /beat-switcher-dock/);
    assert.match(concept, /Complete All/);
    assert.match(concept, /completedBeatsCount/);
    assert.match(concept, /isVerifiedExternal/);
    assert.match(concept, /initialSolved=/);
    assert.doesNotMatch(
      concept,
      /isVisited\s*\?\s*\(\s*<span[^>]*is-visited[^>]*>\s*<Check/,
      'ConceptExamples must never render a completion checkmark merely because a tab was visited'
    );
    assert.match(concept, /visitedBeats/);
    assert.match(concept, /aria-label=\{beat\.label\}/);
    assert.match(concept, /<SpotTheSlipCard\b/);
    assert.match(concept, /<InlineListenRepeatRow\b/);
    assert.match(concept, /mode="word_or_chunk"/);
    assert.match(concept, /mode="sentence"/);
    assert.ok(concept.includes('showDialogueUrdu'));
    assert.ok(concept.includes('aria-pressed={showDialogueUrdu}'));
    assert.ok(concept.includes("'Hide Urdu'"));
    assert.ok(concept.includes("'Show Urdu'"));
    assert.ok(concept.includes('urduSupport && showDialogueUrdu && turn.urduGloss'));
    assert.match(concept, /Listen to model example \$\{index \+ 1\}/);
    assert.match(concept, /Repeat model example \$\{index \+ 1\}/);
    assert.doesNotMatch(concept, /Hear Model/);
    assert.match(concept, /Common Speaking Slips/);
    assert.doesNotMatch(concept, /['">]\s*L1\s+(Traps|Slips|Errors)/i);
    assert.doesNotMatch(concept, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('Step 4 GrammarWritingTabs renders tactile .puzzle-slot blanks, Card Deck / Full Sheet toggle, and accessible option labels', () => {
    const gw = readRepoFile(
      'src/components/features/lesson/GrammarWritingTabs.tsx'
    );

    assert.match(gw, /puzzle-slot/);
    assert.match(gw, /Card Deck/);
    assert.match(gw, /Full Sheet/);
    assert.match(gw, /keyword-chip-live/);
    assert.match(gw, /className="puzzle-opt-key" aria-hidden="true"/);
    assert.match(gw, /id="lessonWritingInput"/);
    assert.match(gw, /✓ Writing Check Passed/);
  });

  it('UnitOverviewClient preserves Milestone 9A stage strip contract and upgrades into connected 5-node Quest Hub', () => {
    const unitClient = readRepoFile(
      'src/components/features/learning-path/UnitOverviewClient.tsx'
    );

    assert.ok(unitClient.includes('item.stage === unit.stage'));
    assert.ok(unitClient.includes('All Units ({allUnits.length})'));
    assert.ok(unitClient.includes('{unit.stage} Stage'));
    assert.match(unitClient, /SpeakUpCoachAvatar/);
    assert.match(unitClient, /subscribeUrduSupportUpdate/);
    assert.doesNotMatch(unitClient, /Urdu Support:\s*<strong>/);
    assert.match(unitClient, /\/dashboard\?unit=/);
    assert.match(unitClient, /unit-quest-track/);
  });

  it('enforces zero forbidden curriculum terms and strict semantic color boundaries across all Phase B files', () => {
    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);
    const activeMicBlueRegex = /#1D4ED8|--cobalt-|\bcobalt\b/i;

    const allPhaseBFiles = [
      'src/components/features/lesson/LessonCoachDock.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/QuickWarmUp.tsx',
      'src/components/features/lesson/SpotTheSlipCard.tsx',
      'src/components/features/lesson/SlipFeedbackModal.tsx',
      'src/components/features/lesson/ConceptExamples.tsx',
      'src/components/features/lesson/GuidedCountdown.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/lesson/LessonSummaryHandoff.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
    ];

    for (const file of allPhaseBFiles) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        forbiddenRegex,
        `${file} must not contain forbidden exam/grade terms`
      );
    }

    const nonRecordingFiles = [
      'src/components/features/lesson/LessonCoachDock.tsx',
      'src/components/features/lesson/LessonWorkspaceClient.tsx',
      'src/components/features/lesson/FiveStepStepper.tsx',
      'src/components/features/lesson/SpotTheSlipCard.tsx',
      'src/components/features/lesson/SlipFeedbackModal.tsx',
      'src/components/features/lesson/ConceptExamples.tsx',
      'src/components/features/lesson/GrammarWritingTabs.tsx',
      'src/components/features/lesson/LessonSummaryHandoff.tsx',
      'src/components/features/learning-path/UnitOverviewClient.tsx',
    ];

    for (const file of nonRecordingFiles) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        activeMicBlueRegex,
        `${file} must not contain active-recording blue tokens`
      );
    }
  });

  it('Wave 5: enforces beat-aware Step 2/4 Continue transport, Step 5 Next Lesson link, distraction-free header, and compact LessonCoachDock', () => {
    const conceptExamples = readRepoFile(
      'src/components/features/lesson/ConceptExamples.tsx'
    );
    const lessonWorkspace = readRepoFile(
      'src/components/features/lesson/LessonWorkspaceClient.tsx'
    );
    const coachDock = readRepoFile(
      'src/components/features/lesson/LessonCoachDock.tsx'
    );

    assert.match(conceptExamples, /export function getAvailableConceptBeats/);
    assert.doesNotMatch(conceptExamples, /beat-micro-nav/);
    assert.match(lessonWorkspace, /getAvailableConceptBeats/);
    assert.match(lessonWorkspace, /Continue · Tab /);
    assert.match(lessonWorkspace, /Continue · Guided Writing \(2\/2\)/);
    assert.match(lessonWorkspace, /Next Lesson · L/);
    assert.doesNotMatch(lessonWorkspace, /lesson-stage-quick-jumps/);
    assert.doesNotMatch(coachDock, /coach-dock-tip/);
    assert.match(coachDock, /size=\{32\}/);
  });
});
