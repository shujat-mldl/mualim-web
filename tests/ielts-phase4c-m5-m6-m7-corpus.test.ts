import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import {
  IELTS_LISTENING_ARCHETYPES,
  IELTS_LISTENING_SECTIONS,
  IELTS_MACRO_THEME_IDS,
  IELTS_SPEAKING_PART_FOCUSES,
  findIeltsForbiddenTerms,
} from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import { evaluateIeltsListeningQuestion } from '../src/lib/ielts/listening-evaluator.ts';

const ROOT = resolve(import.meta.dirname, '..');
const UNITS_DIR = resolve(ROOT, 'curriculum/ielts/units');
const HUB_CLIENT_PATH = resolve(
  ROOT,
  'src/components/features/ielts/IeltsHubClient.tsx'
);
const ARABIC_SCRIPT_REGEX = /\p{Script=Arabic}/u;
const PROHIBITED_HUB_ACCENT_REGEX = new RegExp(
  ['#1D4ED8', '#2563EB', '--c' + 'obalt-', '\\bc' + 'obalt\\b'].join('|'),
  'i'
);

describe('IELTS Phase 4C — Complete M5 (6/6), M6 (6/6), M7 (12/12) Corpus & Interactive M7 Dossier Reader', () => {
  const loaded = loadAndValidateAuthoredIeltsModules({
    unitsDir: UNITS_DIR,
    strictAll: true,
  });

  it('1. achieves strictAll=true 100% corpus milestone (40/40 skill lessons + 12/12 M7 dossiers) with synced catalog and zero forbidden terms', () => {
    assert.equal(loaded.authoredSkillLessonCount, 40);
    assert.equal(loaded.authoredThemeDossierCount, 12);

    const expectedModuleCounts: Record<string, number> = {
      m1: 4,
      m2: 9,
      m3: 7,
      m4: 8,
      m5: 6,
      m6: 6,
    };

    for (const [modId, expectedCount] of Object.entries(expectedModuleCounts)) {
      const mod = loaded.modules.find((m) => m.id === modId);
      assert.ok(mod, `Missing compiled module ${modId}`);
      assert.equal(
        mod.authoredLessonCount,
        expectedCount,
        `Module ${modId} must have ${expectedCount}/${expectedCount} authored lessons`
      );
      assert.equal(mod.totalSlotCount, expectedCount);
    }

    const m7 = loaded.modules.find((m) => m.id === 'm7');
    assert.ok(m7 && m7.themeDossiers, 'Missing compiled module m7');
    assert.equal(m7.themeDossiers.length, 12);
    assert.equal(m7.authoredLessonCount, 12);

    const report = validateIeltsFullPipeline();
    assert.equal(
      report.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${report.errors.join('\n')}`
    );
    assert.equal(report.generatedInSync, true);

    for (const filePath of [
      resolve(UNITS_DIR, 'm5.json'),
      resolve(UNITS_DIR, 'm6.json'),
      resolve(UNITS_DIR, 'm7.json'),
      HUB_CLIENT_PATH,
    ]) {
      const raw = readFileSync(filePath, 'utf8');
      assert.deepEqual(
        findIeltsForbiddenTerms(raw),
        [],
        `Forbidden terms found in ${filePath}`
      );
    }
  });

  it('2. verifies complete M5 (6/6) Listening coverage: all 4 sections, all 6 archetypes, North-Up map, speaker counts, Nastaliq Urdu, and 36/36 evaluator accuracy', () => {
    const observedSections = new Set<number>();
    const observedArchetypes = new Set<string>();
    let totalM5Questions = 0;

    for (let idx = 1; idx <= 6; idx += 1) {
      const lessonId = `ielts-m5-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M5 lesson ${lessonId}`);
      assert.equal(lesson.paper, 'listening');
      assert.equal(lesson.content.mastery.kind, 'listening');
      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu`
      );
      assert.equal(lesson.content.recall.closedBookRule, true);
      assert.deepEqual(lesson.content.recall.spacedIntervalsDays, [1, 3, 7, 14]);
      assert.ok(lesson.content.recall.retrievalItems.length >= 3);

      for (const sec of lesson.listeningSections ?? []) {
        observedSections.add(sec);
      }

      if (lesson.content.mastery.kind === 'listening') {
        const mastery = lesson.content.mastery;
        assert.equal(mastery.playedOnce, true);
        observedSections.add(mastery.section);

        const distinctSpeakers = new Set(
          mastery.scriptTurns.map((t) => t.speaker.trim().toLowerCase())
        ).size;

        if (mastery.section === 1) {
          assert.equal(
            distinctSpeakers,
            2,
            `${lessonId} Section 1 must have strictly 2 distinct speakers`
          );
        } else if (mastery.section === 3) {
          assert.ok(
            distinctSpeakers >= 2 && distinctSpeakers <= 4,
            `${lessonId} Section 3 must have 2..4 speakers, found ${distinctSpeakers}`
          );
        } else {
          assert.ok(
            distinctSpeakers >= 1 && distinctSpeakers <= 2,
            `${lessonId} Section ${mastery.section} must have 1..2 speakers, found ${distinctSpeakers}`
          );
        }

        assert.equal(
          mastery.questions.length,
          6,
          `${lessonId} should supply 6 Listening questions`
        );

        for (const q of mastery.questions) {
          totalM5Questions += 1;
          observedArchetypes.add(q.archetype);
          const primaryAnswer = q.acceptedAnswers[0];
          assert.ok(
            primaryAnswer,
            `${lessonId} question ${q.id} must have at least one accepted answer`
          );
          const result = evaluateIeltsListeningQuestion(q, primaryAnswer);
          assert.equal(
            result.isCorrect,
            true,
            `${lessonId} question ${q.id} primary accepted answer "${primaryAnswer}" failed listening evaluator`
          );
          assert.equal(result.exceededWordLimit, false);
        }
      }
    }

    const m5l2 = loaded.authoredLessonsById['ielts-m5-l2'];
    assert.ok(m5l2 && m5l2.content.mastery.kind === 'listening');
    assert.ok(
      m5l2.content.mastery.mapPlanSpec,
      'ielts-m5-l2 must supply mapPlanSpec'
    );
    assert.equal(
      m5l2.content.mastery.mapPlanSpec.compassOrientation,
      'north_up'
    );
    assert.ok(m5l2.content.mastery.mapPlanSpec.candidateZones.length >= 6);

    assert.equal(
      totalM5Questions,
      36,
      'M5 (6/6 lessons) must contain 36 Listening questions total'
    );

    for (const sec of IELTS_LISTENING_SECTIONS) {
      assert.ok(
        observedSections.has(sec),
        `Listening Section ${sec} missing across M5`
      );
    }

    for (const archetype of IELTS_LISTENING_ARCHETYPES) {
      assert.ok(
        observedArchetypes.has(archetype),
        `Listening archetype "${archetype}" missing across M5 questions`
      );
    }
  });

  it('3. verifies complete M6 (6/6) Speaking coverage across all 4 modes, Cue Cards, Pushback Probes, and Nastaliq Urdu', () => {
    const observedPartFocuses = new Set<string>();

    for (let idx = 1; idx <= 6; idx += 1) {
      const lessonId = `ielts-m6-l${idx}`;
      const lesson = loaded.authoredLessonsById[lessonId];
      assert.ok(lesson, `Missing authored M6 lesson ${lessonId}`);
      assert.equal(lesson.paper, 'speaking');
      assert.equal(lesson.content.mastery.kind, 'speaking');
      assert.match(
        lesson.content.eli5.urduMentalModel,
        ARABIC_SCRIPT_REGEX,
        `${lessonId} eli5.urduMentalModel must contain Nastaliq Urdu`
      );
      assert.equal(lesson.content.recall.closedBookRule, true);
      assert.deepEqual(lesson.content.recall.spacedIntervalsDays, [1, 3, 7, 14]);
      assert.ok(lesson.content.recall.retrievalItems.length >= 3);

      if (lesson.content.mastery.kind === 'speaking') {
        observedPartFocuses.add(lesson.content.mastery.partFocus);
      }
    }

    for (const mode of IELTS_SPEAKING_PART_FOCUSES) {
      assert.ok(
        observedPartFocuses.has(mode),
        `Speaking partFocus "${mode}" missing across M6`
      );
    }

    for (const cueId of ['ielts-m6-l2', 'ielts-m6-l3', 'ielts-m6-l6']) {
      const lesson = loaded.authoredLessonsById[cueId];
      assert.ok(lesson && lesson.content.mastery.kind === 'speaking');
      assert.ok(lesson.content.mastery.cueCard, `${cueId} must supply cueCard`);
      assert.equal(lesson.content.mastery.cueCard.prepSeconds, 60);
      assert.equal(lesson.content.mastery.cueCard.speakSeconds, 120);
      assert.equal(lesson.content.mastery.cueCard.bulletPrompts.length, 4);
      assert.ok(
        lesson.content.mastery.cueCard.modelTemporalSpineNotes.length >= 3
      );
    }

    for (const p3Id of ['ielts-m6-l4', 'ielts-m6-l5', 'ielts-m6-l6']) {
      const lesson = loaded.authoredLessonsById[p3Id];
      assert.ok(lesson && lesson.content.mastery.kind === 'speaking');
      const followUps = lesson.content.mastery.part3FollowUps ?? [];
      assert.ok(
        followUps.length >= 3,
        `${p3Id} must supply >= 3 part3FollowUps`
      );
      for (const item of followUps) {
        assert.ok(
          item.examinerPushbackProbe.trim().length >= 10,
          `${p3Id} part3FollowUps must supply examinerPushbackProbe`
        );
      }
    }

    const fullSim = loaded.authoredLessonsById['ielts-m6-l6'];
    assert.ok(fullSim && fullSim.content.mastery.kind === 'speaking');
    assert.equal(fullSim.content.mastery.partFocus, 'full_3_part_simulation');
    assert.ok((fullSim.content.mastery.part1Questions?.length ?? 0) >= 4);
  });

  it('4. verifies all 12/12 M7 macro-theme dossiers (72 collocations, 48 debates, linked lessons) and IeltsHubClient interactive Dossier Reader', () => {
    const m7 = loaded.modules.find((m) => m.id === 'm7');
    assert.ok(m7 && m7.themeDossiers, 'Missing compiled M7 module');

    const coveredThemeIds = new Set<string>();
    let totalCollocations = 0;
    let totalDebates = 0;

    for (const dossier of m7.themeDossiers) {
      assert.equal(dossier.isAuthored, true, `${dossier.id} must be authored`);
      if (!dossier.isAuthored) continue;

      coveredThemeIds.add(dossier.macroThemeId);
      assert.match(
        dossier.content.urduOverview,
        ARABIC_SCRIPT_REGEX,
        `${dossier.id} urduOverview must contain Nastaliq Urdu`
      );
      assert.equal(
        dossier.content.collocationClusters.length,
        6,
        `${dossier.id} must have exactly 6 collocationClusters`
      );
      assert.equal(
        dossier.content.thesisDebatePairs.length,
        4,
        `${dossier.id} must have exactly 4 thesisDebatePairs`
      );
      assert.ok(
        dossier.content.speakingPart3PracticePrompts.length >= 3,
        `${dossier.id} must have >= 3 speakingPart3PracticePrompts`
      );

      for (const cluster of dossier.content.collocationClusters) {
        totalCollocations += 1;
        assert.match(
          cluster.urduGloss,
          ARABIC_SCRIPT_REGEX,
          `${dossier.id} collocation "${cluster.phrase}" urduGloss must contain Nastaliq Urdu`
        );
        assert.ok(
          cluster.band8ExampleSentence.length <= 210,
          `${dossier.id} collocation example exceeds 210 chars for rapid TTS`
        );
      }

      totalDebates += dossier.content.thesisDebatePairs.length;

      for (const linkedId of dossier.linkedLessonIds) {
        assert.ok(
          loaded.authoredLessonsById[linkedId],
          `${dossier.id} linkedLessonId "${linkedId}" must resolve to an authored skill lesson`
        );
      }
    }

    assert.equal(totalCollocations, 72);
    assert.equal(totalDebates, 48);
    assert.equal(coveredThemeIds.size, IELTS_MACRO_THEME_IDS.length);
    for (const themeId of IELTS_MACRO_THEME_IDS) {
      assert.ok(
        coveredThemeIds.has(themeId),
        `Macro-theme "${themeId}" missing from authored M7 dossiers`
      );
    }

    const hubSource = readFileSync(HUB_CLIENT_PATH, 'utf8');
    assert.match(
      hubSource,
      /role="dialog"/,
      'IeltsHubClient.tsx must render an accessible role="dialog" modal for M7 Theme Dossiers'
    );
    assert.match(
      hubSource,
      /stopSpeechPlayback\(\)/,
      'IeltsHubClient.tsx must stop TTS playback on modal close and cleanup'
    );
    assert.match(
      hubSource,
      /subscribeLabSignOut/,
      'IeltsHubClient.tsx must subscribe to subscribeLabSignOut for shared-lab hygiene'
    );
    assert.equal(
      PROHIBITED_HUB_ACCENT_REGEX.test(hubSource),
      false,
      'IeltsHubClient.tsx must contain zero prohibited blue accent tokens'
    );
    assert.equal(
      /Hear Model|Generate Fresh AI/.test(hubSource),
      false,
      'IeltsHubClient.tsx must not use prohibited legacy TTS/AI CTA labels'
    );

    for (const tourId of [
      'data-tour="ielts-advisory-banner"',
      'data-tour="ielts-track-switcher"',
      'data-tour="ielts-module-grid"',
      'ielts-spiral-bridges',
    ]) {
      assert.ok(
        hubSource.includes(tourId),
        `IeltsHubClient.tsx must preserve existing Spotlight tour selector ${tourId}`
      );
    }
  });
});
