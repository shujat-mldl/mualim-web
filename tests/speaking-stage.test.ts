import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  evaluatePartnerCoOpDialogue,
  evaluatePartnerRoundTurn,
  formatPartnerPairCodeDisplay,
  generatePartnerPairCode,
  getExpectedSeatForRound,
  isValidPartnerPairCode,
  normalizePartnerPairCode,
  PARTNER_COOP_COMPLETION_XP,
} from '../src/lib/speaking/partner-evaluator.ts';
import {
  closePartnerRoom,
  createPartnerRoom,
  getPartnerRoomForParticipant,
  joinPartnerRoomByCode,
  PartnerRoomError,
  rematchPartnerRoom,
  resolvePartnerParticipantId,
  submitPartnerRoomTurn,
  type PartnerRoomActor,
} from '../src/lib/speaking/partner-room-store.ts';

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
    assert.doesNotMatch(studio, /Today's Studio/);
    assert.match(studio, /studioInitiallyUntouched=\{false\}/);
    assert.match(studio, /Mic &amp; Speakers Check/);
    assert.match(studio, /✓ Mic Ready/);
    assert.match(studio, /0\.85x Calm/);
    assert.match(studio, /1\.0x Natural/);
    assert.match(studio, /1\.15x Energetic/);
    assert.doesNotMatch(studio, /studio-mode-switch/);
    assert.doesNotMatch(studio, /Speaking Studio Mode/);
    assert.match(studio, /data-tour="studio-coach-spotlight"/);

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    assert.match(
      topbar,
      /SPEAKING_DROPDOWN_ITEMS[\s\S]*label:\s*'1-on-1 AI Coach'[\s\S]*href:\s*'\/speaking-studio'/
    );
    assert.match(
      topbar,
      /SPEAKING_DROPDOWN_ITEMS[\s\S]*label:\s*'2-Up Classmate Partner'[\s\S]*href:\s*'\/speaking-studio\?mode=partner'/
    );
    assert.match(
      topbar,
      /SPEAKING_DROPDOWN_ITEMS[\s\S]*label:\s*'Speaking Feedback'[\s\S]*href:\s*'\/feedback\/latest'/
    );

    assert.match(dock, /studio-mic-btn/);
    assert.match(dock, /Click to Speak/);
    assert.match(dock, /Stop & Send Turn/);
    assert.match(dock, /View Feedback/);

    assert.match(feed, /SpeakUp AI Coach/);
    assert.match(feed, /Play your recorded voice/);

    assert.match(rail, /<InlineListenRepeatRow\b/);
    assert.match(rail, /Practice Cue/);
    assert.doesNotMatch(rail, /studio-goal-mini-card|Active Session Time/);
  });

  it('PartnerTurnStage wires online-only Pair Key Co-Op with transcribe API, autoComplete="off", sign-out cleanup, decluttered cards, and recording-only blue', () => {
    const partner = readRepoFile(
      'src/components/features/speaking/PartnerTurnStage.tsx'
    );

    assert.match(partner, /\/api\/speaking\/transcribe/);
    assert.match(partner, /autoComplete="off"/);
    assert.match(partner, /subscribeLabSignOut/);
    assert.match(partner, /SpeakUpCoachAvatar/);
    assert.match(partner, /Generate Pair Key/);
    assert.match(partner, /Pair &amp; Join/);
    assert.match(partner, /Quiet-Lab Typed Turn/);
    // Retired Shared-PC, redundant footer button, and Starter Idea clutter must remain gone
    assert.doesNotMatch(partner, /Shared PC \(1 Device\)/);
    assert.doesNotMatch(partner, /Continue with 1-on-1 AI Coach/);
    assert.doesNotMatch(partner, /Starter Idea/);
    assert.doesNotMatch(partner, /Hear Starter Example/);
    assert.doesNotMatch(partner, /Practice Starter/);
    assert.doesNotMatch(partner, /Pass Mic to Partner/);
    assert.doesNotMatch(partner, /No Permanent Friends List Required/);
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
    assert.doesNotMatch(feedback, /Today's Studio/);
    assert.doesNotMatch(
      feedback,
      /<span className="kpi-eyebrow">(Active Speaking|Retries Mastered)<\/span>/
    );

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
      'src/components/features/speaking/SpeakingSubNav.tsx',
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

    // Wave 6: SpeakingSubNav mounting + RecordingDock fast-tap hold recovery
    const speakingSubNav = readRepoFile(
      'src/components/features/speaking/SpeakingSubNav.tsx'
    );
    const studioClient = readRepoFile(
      'src/components/features/speaking/SpeakingStudioClient.tsx'
    );
    const feedbackClient = readRepoFile(
      'src/components/features/speaking/SpeakingFeedbackClient.tsx'
    );
    const feedbackPage = readRepoFile(
      'src/app/(student)/feedback/[sessionId]/page.tsx'
    );
    const recordingDock = readRepoFile(
      'src/components/features/speaking/RecordingDock.tsx'
    );

    assert.match(speakingSubNav, /speaking-subnav/);
    assert.doesNotMatch(speakingSubNav, /studio-mode-switch|Speaking Studio Mode/);
    assert.match(studioClient, /<SpeakingSubNav\b/);
    assert.match(feedbackClient, /<SpeakingSubNav\b/);
    assert.match(feedbackPage, /<SpeakingSubNav\b/);
    assert.match(recordingDock, /recording-fast-tap-banner/);
    assert.match(recordingDock, /Switch to Click Mode/);
  });
});

describe('2-Up Classmate Partner Strengthening & Cross-Account Temporary Pair Key Co-Op', () => {
  it('generates, normalizes, formats, and validates unambiguous 6-character temporary Pair Keys', () => {
    const deterministic = generatePartnerPairCode(
      new Uint8Array([0, 1, 8, 12, 20, 29])
    );
    assert.equal(deterministic.length, 6);
    assert.match(deterministic, /^[2-9A-HJ-KM-NP-Z]{6}$/);
    assert.doesNotMatch(deterministic, /[01OIL]/);
    assert.equal(
      formatPartnerPairCodeDisplay(deterministic),
      `${deterministic.slice(0, 3)}-${deterministic.slice(3, 6)}`
    );

    assert.equal(normalizePartnerPairCode(' 7k4-9m2 '), '7K49M2');
    assert.equal(isValidPartnerPairCode('7k4-9m2'), true);
    assert.equal(isValidPartnerPairCode('7K49M2'), true);
    assert.equal(isValidPartnerPairCode('0O1IL2'), false);
    assert.equal(isValidPartnerPairCode('7K4'), false);

    assert.equal(getExpectedSeatForRound(1), 'A');
    assert.equal(getExpectedSeatForRound(2), 'B');
    assert.equal(getExpectedSeatForRound(3), 'A');
    assert.equal(getExpectedSeatForRound(4), 'B');
  });

  it('evaluates all 4 Co-Op dialogue role goals and computes an aggregate scorecard', () => {
    const r1 = evaluatePartnerRoundTurn({
      roundNumber: 1,
      transcript:
        'In my view, daily reading helps students build stronger vocabulary and speaking confidence.',
      verifiedDurationSec: 12,
      topicTitle: 'School Reading Habits',
    });
    assert.equal(r1.roleGoalMet, true);
    assert.equal(r1.roleBadgeLabel, '✓ Clear Opening Idea');

    const r2 = evaluatePartnerRoundTurn({
      roundNumber: 2,
      transcript:
        'I agree with your point about vocabulary. Why do you think reading aloud helps fluency so much?',
      verifiedDurationSec: 11,
      topicTitle: 'School Reading Habits',
    });
    assert.equal(r2.roleGoalMet, true);
    assert.equal(r2.roleBadgeLabel, '✓ Asked Why/How Question');

    const r3 = evaluatePartnerRoundTurn({
      roundNumber: 3,
      transcript:
        'For example, last week at our school library my class read short articles and discussed them together.',
      verifiedDurationSec: 14,
      topicTitle: 'School Reading Habits',
    });
    assert.equal(r3.roleGoalMet, true);
    assert.equal(r3.roleBadgeLabel, '✓ Concrete Example Shared');

    const r4 = evaluatePartnerRoundTurn({
      roundNumber: 4,
      transcript:
        'Together we both agree that combining daily reading with group discussion builds lasting confidence.',
      verifiedDurationSec: 13,
      topicTitle: 'School Reading Habits',
    });
    assert.equal(r4.roleGoalMet, true);
    assert.equal(r4.roleBadgeLabel, '✓ Connected Both Views');

    const scorecard = evaluatePartnerCoOpDialogue(
      {
        1: {
          roundNumber: 1,
          transcript:
            'In my view, daily reading helps students build stronger vocabulary and speaking confidence.',
          verifiedDurationSec: 12,
        },
        2: {
          roundNumber: 2,
          transcript:
            'I agree with your point about vocabulary. Why do you think reading aloud helps fluency so much?',
          verifiedDurationSec: 11,
        },
        3: {
          roundNumber: 3,
          transcript:
            'For example, last week at our school library my class read short articles and discussed them together.',
          verifiedDurationSec: 14,
        },
        4: {
          roundNumber: 4,
          transcript:
            'Together we both agree that combining daily reading with group discussion builds lasting confidence.',
          verifiedDurationSec: 13,
        },
      },
      'School Reading Habits'
    );

    assert.equal(scorecard.rolesMetCount, 4);
    assert.ok(scorecard.overallScore >= 85);
    assert.equal(scorecard.headline, 'Outstanding Co-Op Dialogue!');
  });

  it('runs the full 2-account online Pair Key lifecycle with self-join, 3rd-user, seat-turn guards, one-time +25 XP, rematch, and close', async () => {
    // Identity resolver ignores client header in supabase mode, scopes by clientId in dev_preview
    assert.equal(
      resolvePartnerParticipantId('supabase', 'uuid-real-1', 'client-a'),
      'uuid-real-1'
    );
    assert.equal(
      resolvePartnerParticipantId('dev_preview', 'dev-preview-user', 'ctx_host_1'),
      'dev-preview-user:ctx_host_1'
    );

    const xpLog: Array<{ userId: string; amount: number }> = [];
    const mockAwardXp = async (userId: string, amount: number) => {
      xpLog.push({ userId, amount });
      return { awarded: true, newTotalXp: 100 + amount };
    };

    const hostActor: PartnerRoomActor = {
      mode: 'dev_preview',
      realUserId: 'host-uuid-1',
      participantId: 'dev-preview-user:host_ctx_test',
      displayName: 'Hamza',
      awardXp: mockAwardXp,
    };
    const guestActor: PartnerRoomActor = {
      mode: 'dev_preview',
      realUserId: 'guest-uuid-2',
      participantId: 'dev-preview-user:guest_ctx_test',
      displayName: 'Bilal',
      awardXp: mockAwardXp,
    };
    const thirdActor: PartnerRoomActor = {
      mode: 'dev_preview',
      realUserId: 'third-uuid-3',
      participantId: 'dev-preview-user:third_ctx_test',
      displayName: 'Usman',
      awardXp: mockAwardXp,
    };

    // 1. Host creates room
    const created = await createPartnerRoom(hostActor, {
      topicId: 'school-club',
      topicTitle: 'Starting a School Science Club',
      taskPrompt: 'Discuss how to organize a weekly school science club.',
      displayName: 'Hamza',
    });
    assert.equal(created.status, 'waiting');
    assert.equal(created.mySeat, 'A');
    assert.match(created.pairCodeDisplay, /^[2-9A-HJ-KM-NP-Z]{3}-[2-9A-HJ-KM-NP-Z]{3}$/);

    // 2. Self-join rejected with 409
    await assert.rejects(
      () =>
        joinPartnerRoomByCode(hostActor, {
          pairCode: created.pairCodeDisplay,
          displayName: 'Hamza',
        }),
      (err: unknown) => err instanceof PartnerRoomError && err.status === 409
    );

    // 3. Guest joins with lowercase hyphenated key
    const joined = await joinPartnerRoomByCode(guestActor, {
      pairCode: created.pairCodeDisplay.toLowerCase(),
      displayName: 'Bilal',
    });
    assert.equal(joined.status, 'active');
    assert.equal(joined.mySeat, 'B');
    assert.equal(joined.hostDisplayName, 'Hamza');
    assert.equal(joined.guestDisplayName, 'Bilal');

    // 4. 3rd student rejected once active (409 on join, 403 on poll)
    await assert.rejects(
      () =>
        joinPartnerRoomByCode(thirdActor, {
          pairCode: created.pairCodeDisplay,
          displayName: 'Usman',
        }),
      (err: unknown) => err instanceof PartnerRoomError && err.status === 409
    );
    await assert.rejects(
      () => getPartnerRoomForParticipant(thirdActor, created.roomId),
      (err: unknown) => err instanceof PartnerRoomError && err.status === 403
    );

    // 5. Wrong-seat turn rejected (Guest tries Round 1 -> 403)
    await assert.rejects(
      () =>
        submitPartnerRoomTurn(guestActor, {
          roomId: created.roomId,
          roundNumber: 1,
          transcript: 'I should not be allowed to submit Round 1 as Guest.',
          verifiedDurationSec: 10,
        }),
      (err: unknown) => err instanceof PartnerRoomError && err.status === 403
    );

    // 6. Alternating Rounds 1..4 submitted cleanly
    const afterR1 = await submitPartnerRoomTurn(hostActor, {
      roomId: created.roomId,
      roundNumber: 1,
      transcript:
        'I think starting a weekly science club is important because students learn through experiments.',
      verifiedDurationSec: 12,
      inputMode: 'typed_quiet_lab',
    });
    assert.equal(afterR1.activeRoundIdx, 1);
    assert.equal(afterR1.status, 'active');

    const afterR2 = await submitPartnerRoomTurn(guestActor, {
      roomId: created.roomId,
      roundNumber: 2,
      transcript:
        'I agree with your point about experiments. How could we include younger students safely?',
      verifiedDurationSec: 11,
      inputMode: 'typed_quiet_lab',
    });
    assert.equal(afterR2.activeRoundIdx, 2);

    const afterR3 = await submitPartnerRoomTurn(hostActor, {
      roomId: created.roomId,
      roundNumber: 3,
      transcript:
        'For example, last term at our school older students guided simple water filter demonstrations.',
      verifiedDurationSec: 13,
      inputMode: 'typed_quiet_lab',
    });
    assert.equal(afterR3.activeRoundIdx, 3);

    const afterR4 = await submitPartnerRoomTurn(guestActor, {
      roomId: created.roomId,
      roundNumber: 4,
      transcript:
        'Together we both agree that peer-guided demonstrations make a science club safe and exciting.',
      verifiedDurationSec: 12,
      inputMode: 'typed_quiet_lab',
    });
    assert.equal(afterR4.status, 'completed');
    assert.equal(afterR4.xpAwardedToMe, true);
    assert.equal(afterR4.newTotalXp, 125);

    // Host claims their +25 XP on next poll — and only once!
    const hostPolled1 = await getPartnerRoomForParticipant(
      hostActor,
      created.roomId
    );
    assert.equal(hostPolled1.status, 'completed');
    assert.equal(hostPolled1.xpAwardedToMe, true);
    assert.equal(hostPolled1.newTotalXp, 125);

    const hostPolled2 = await getPartnerRoomForParticipant(
      hostActor,
      created.roomId
    );
    assert.equal(hostPolled2.xpAwardedToMe, true);
    assert.equal(hostPolled2.newTotalXp, undefined);

    assert.equal(xpLog.length, 2);
    assert.deepEqual(xpLog, [
      { userId: 'guest-uuid-2', amount: PARTNER_COOP_COMPLETION_XP },
      { userId: 'host-uuid-1', amount: PARTNER_COOP_COMPLETION_XP },
    ]);

    // 7. Rematch resets rounds cleanly while keeping room active
    const rematched = await rematchPartnerRoom(hostActor, {
      roomId: created.roomId,
      topicId: 'fresh-topic',
      topicTitle: 'Community Cleanliness Drive',
    });
    assert.equal(rematched.status, 'active');
    assert.equal(rematched.activeRoundIdx, 0);
    assert.equal(Object.keys(rematched.turns).length, 0);
    assert.equal(rematched.topicTitle, 'Community Cleanliness Drive');

    // 8. Close room
    const closed = await closePartnerRoom(guestActor, created.roomId);
    assert.equal(closed.status, 'closed');
  });

  it('enforces zero forbidden words (including player/players) across all Partner Co-Op files', () => {
    const files = [
      'src/lib/speaking/partner-evaluator.ts',
      'src/lib/speaking/partner-room-store.ts',
      'src/app/api/speaking/partner-room/route.ts',
      'src/components/features/speaking/PartnerTurnStage.tsx',
      'src/components/features/speaking/SpeakingStudioClient.tsx',
      'src/lib/onboarding/tour-registry.ts',
      'src/components/features/onboarding/SpeakingStudioProgressiveGuide.tsx',
    ];
    for (const f of files) {
      const src = readRepoFile(f);
      assert.doesNotMatch(
        src,
        /\bplayers?\b/i,
        `${f} must never use forbidden word player/players`
      );
    }
  });
});
