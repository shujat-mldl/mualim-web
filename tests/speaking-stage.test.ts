import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Phase C — Face-to-Face Speaking Studio, Partner Lab, 6-Axis Radar & Voice-Duel Retries', () => {
  it('speaking-studio/page.tsx parses speed and mode query params and forwards initialPlaybackRate and initialStudioMode', () => {
    const page = readRepoFile('src/app/(student)/speaking-studio/page.tsx');

    assert.match(page, /speed\?:\s*string\s*\|\s*string\[\]/);
    assert.match(page, /mode\?:\s*string\s*\|\s*string\[\]/);
    assert.match(page, /initialPlaybackRate/);
    assert.match(page, /initialStudioMode/);
    assert.match(page, /'0\.85'/);
    assert.match(page, /'1\.15'/);
    assert.match(page, /'partner'/);
  });

  it('SpeakingStudioClient integrates SpeakUpCoachAvatar, PartnerTurnStage, live TTS sync, Constellation back-nav, and Journey 4 contracts', () => {
    const studio = readRepoFile(
      'src/components/features/speaking/SpeakingStudioClient.tsx'
    );
    const dock = readRepoFile(
      'src/components/features/speaking/RecordingDock.tsx'
    );
    const feed = readRepoFile(
      'src/components/features/speaking/TranscriptFeed.tsx'
    );
    const rail = readRepoFile(
      'src/components/features/speaking/StudioContextRail.tsx'
    );

    assert.match(studio, /SpeakUpCoachAvatar/);
    assert.match(studio, /PartnerTurnStage/);
    assert.match(studio, /subscribeTtsPlayback/);
    assert.match(studio, /subscribeLabSignOut/);
    assert.match(studio, /\/dashboard/);
    assert.match(studio, /Mic &amp; Speakers Check/);
    assert.match(studio, /✓ Mic Ready/);
    assert.match(studio, /0\.85x Calm/);
    assert.match(studio, /1\.0x Natural/);
    assert.match(studio, /1\.15x Energetic/);
    assert.match(studio, /1-on-1 AI Coach/);
    assert.match(studio, /2-Up Partner Lab/);

    assert.match(dock, /studio-mic-btn/);
    assert.match(dock, /Click to Speak/);
    assert.match(dock, /Stop & Send Turn/);
    assert.match(dock, /View Feedback/);

    assert.match(feed, /SpeakUp AI Coach/);
    assert.match(feed, /Play your recorded voice/);

    assert.match(rail, /<InlineListenRepeatRow\b/);
    assert.match(rail, /Practice Cue/);
  });

  it('PartnerTurnStage wires shared-PC 2-up baton rehearsal with transcribe API, autoComplete="off", sign-out cleanup, and recording-only blue', () => {
    const partner = readRepoFile(
      'src/components/features/speaking/PartnerTurnStage.tsx'
    );

    assert.match(partner, /\/api\/speaking\/transcribe/);
    assert.match(partner, /autoComplete="off"/);
    assert.match(partner, /subscribeLabSignOut/);
    assert.match(partner, /SpeakUpCoachAvatar/);
    assert.match(partner, /Pass Mic to Partner/);
    assert.match(partner, /Continue with 1-on-1 AI Coach/);
    assert.match(partner, /<InlineListenRepeatRow\b/);
    assert.match(partner, /Practice Starter/);
    // Cobalt/active-recording blue must appear only inside active recording branches
    assert.match(partner, /isRecording\s*\?[\s\S]{0,300}--cobalt-600/);
    assert.match(
      partner,
      /isTurnOwner && isRecording\s*\?[\s\S]{0,750}--cobalt-700/
    );
  });

  it('SpeakingFeedbackClient and CoachingRetryCard render SpeakUpCoachAvatar, 6-axis SVG radar polygon, Voice-Duel dual-speed coach audio, and Journey 4 contracts', () => {
    const feedback = readRepoFile(
      'src/components/features/speaking/SpeakingFeedbackClient.tsx'
    );
    const retry = readRepoFile(
      'src/components/features/speaking/CoachingRetryCard.tsx'
    );

    assert.match(feedback, /SpeakUpCoachAvatar/);
    assert.match(feedback, /viewBox="0 0 260 220"/);
    assert.match(feedback, /<polygon[\s\S]*?stroke="#0F766E"/);
    assert.match(feedback, /Sentences to Practice Again/);
    assert.match(
      feedback,
      /SpeakUp by Mualim focuses on clear pronunciation/i
    );
    assert.match(feedback, /All Cards \(\{cards\.length\}\)/);
    assert.match(feedback, /Needs Retry \(\{pendingCount\}\)/);
    assert.match(feedback, /Today's Studio/);

    assert.match(retry, /1\. What You Said/);
    assert.match(retry, /2\. Try Saying It Like This/);
    assert.match(retry, /0\.85x Slow/);
    assert.match(retry, /1\.0x Natural/);
    assert.match(retry, /voice-duel-grid/);
    assert.match(retry, /subscribeLabSignOut/);
    assert.match(retry, /--cobalt-600/);
    assert.match(retry, /evaluateSpokenAttempt/);
    assert.match(retry, /<SpokenFeedbackModal\b/);
  });

  it('enforces zero forbidden curriculum terms and strict semantic color boundaries across all Phase C files', () => {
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

    const allPhaseCFiles = [
      'src/app/(student)/speaking-studio/page.tsx',
      'src/components/features/speaking/PartnerTurnStage.tsx',
      'src/components/features/speaking/SpeakingStudioClient.tsx',
      'src/components/features/speaking/StudioContextRail.tsx',
      'src/components/features/speaking/TranscriptFeed.tsx',
      'src/components/features/speaking/RecordingDock.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
      'src/components/features/speaking/CoachingRetryCard.tsx',
    ];

    for (const file of allPhaseCFiles) {
      const source = readRepoFile(file);
      assert.doesNotMatch(
        source,
        forbiddenRegex,
        `${file} must not contain forbidden exam/grade terms`
      );
    }

    const nonRecordingFiles = [
      'src/app/(student)/speaking-studio/page.tsx',
      'src/components/features/speaking/StudioContextRail.tsx',
      'src/components/features/speaking/TranscriptFeed.tsx',
      'src/components/features/speaking/SpeakingFeedbackClient.tsx',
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
});
