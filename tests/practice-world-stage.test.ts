import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredUnits } from '../curriculum/load-units.ts';
import {
  buildListeningUnitQuestsSummaries,
  evaluateListeningSummaryMastery,
} from '../src/lib/curriculum/listening-quests.ts';
import { ORPHEUS_TTS_VOICES } from '../src/lib/groq/schemas.ts';
import {
  deriveSyllableStressChallenge,
  MINIMAL_PAIR_FAMILIES,
  PAKISTANI_MINIMAL_PAIR_DRILLS,
  verifyMinimalPairTranscript,
} from '../src/lib/speech/pronunciation-workout.ts';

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
    assert.match(client, /labInitiallyUntouched=\{false\}/);
    assert.match(client, /'Sound & Stress Gym'/);
    assert.match(client, /'Vocabulary Flashcard Studio'/);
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
    assert.match(gym, /labInitiallyUntouched=\{false\}/);
    assert.doesNotMatch(gym, /Unit Vocab Deck/);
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

  it('Phase 3 — Sound & Stress Gym: validates 12 Pakistani minimal pairs, 251 curriculum syllable-stress challenges, relative imports, and in-memory voice self-comparison', () => {
    const workoutSource = readRepoFile(
      'src/lib/speech/pronunciation-workout.ts'
    );
    assert.doesNotMatch(
      workoutSource,
      /from\s+['"]@\//,
      'pronunciation-workout.ts must use relative .ts imports only'
    );
    assert.doesNotMatch(
      workoutSource,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'pronunciation-workout.ts must remain 100% Cobalt-free'
    );

    assert.equal(MINIMAL_PAIR_FAMILIES.length, 4);
    assert.equal(PAKISTANI_MINIMAL_PAIR_DRILLS.length, 12);

    const familyCounts = new Map<string, number>();
    const inappropriatePattern = /\b(wine|beer|vodka|whiskey|alcohol|bar)\b/i;
    for (const drill of PAKISTANI_MINIMAL_PAIR_DRILLS) {
      familyCounts.set(
        drill.familyId,
        (familyCounts.get(drill.familyId) ?? 0) + 1
      );
      assert.match(drill.ipaA, /^\/.+\/$/, `${drill.id} ipaA must be /.../`);
      assert.match(drill.ipaB, /^\/.+\/$/, `${drill.id} ipaB must be /.../`);
      assert.match(
        drill.urduTip,
        /[\u0600-\u06FF]/,
        `${drill.id} must include authentic Nastaliq Urdu articulatory coaching`
      );
      assert.doesNotMatch(
        `${drill.wordA} ${drill.wordB} ${drill.contrastSentence}`,
        inappropriatePattern,
        `${drill.id} must keep culturally appropriate school vocabulary`
      );

      const verifyFull = verifyMinimalPairTranscript(
        drill,
        drill.contrastSentence
      );
      assert.equal(
        verifyFull.bothMatched,
        true,
        `${drill.id} contrastSentence must match both "${drill.wordA}" and "${drill.wordB}"`
      );
      assert.equal(
        verifyMinimalPairTranscript(drill, drill.wordA).matchedA,
        true
      );
      assert.equal(
        verifyMinimalPairTranscript(drill, drill.wordB).matchedB,
        true
      );
    }

    for (const family of MINIMAL_PAIR_FAMILIES) {
      assert.equal(
        familyCounts.get(family.id),
        3,
        `Expected 3 minimal-pair drills in family ${family.id}`
      );
    }

    // Full 24-unit / 360-word syllable-stress derivation check
    const unitsDir = resolve(ROOT, 'curriculum', 'units');
    const loaded = loadAndValidateAuthoredUnits({ unitsDir, strictAll: true });
    assert.equal(loaded.units.length, 24);

    let totalVocab = 0;
    let validStressChallenges = 0;
    const stageLabels = {
      foundation: 'Foundation',
      developing: 'Developing',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    } as const;
    for (const unit of loaded.units) {
      for (const item of unit.vocab) {
        totalVocab += 1;
        const challenge = deriveSyllableStressChallenge({
          ...item,
          unitId: unit.id,
          unitNumber: unit.orderIndex,
          unitTitle: unit.title,
          stage: stageLabels[unit.stage],
        });
        if (!challenge) continue;
        validStressChallenges += 1;

        assert.equal(
          challenge.orthographicSyllables.join(''),
          item.word.trim(),
          `Orthographic syllables must reconstruct "${item.word}" verbatim`
        );
        assert.equal(
          challenge.orthographicSyllables.length,
          challenge.ipaSyllables.length,
          `Syllable tile count must match IPA syllable count for "${item.word}"`
        );
        assert.ok(
          challenge.orthographicSyllables.length >= 2,
          `Expected >=2 syllables for "${item.word}"`
        );
        assert.ok(
          challenge.stressedIndex >= 0 &&
            challenge.stressedIndex < challenge.orthographicSyllables.length,
          `stressedIndex out of bounds for "${item.word}"`
        );
      }
    }

    assert.equal(totalVocab, 360);
    assert.ok(
      validStressChallenges >= 250,
      `Expected >=250 valid syllable-stress challenges across 24 units, got ${validStressChallenges}`
    );

    // Route & UI wiring checks
    const vocabPage = readRepoFile(
      'src/app/(student)/practice/vocabulary/page.tsx'
    );
    const vocabClient = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );
    assert.match(vocabPage, /'workout'/);
    assert.match(vocabClient, /Sound &amp; Stress Gym/);
    assert.match(vocabClient, /Play My Voice/);
    assert.match(vocabClient, /Compare \(Coach → Me\)/);
    assert.match(vocabClient, /URL\.createObjectURL/);
    assert.match(vocabClient, /URL\.revokeObjectURL/);
    assert.match(vocabClient, /evaluateSpokenAttempt/);
    assert.match(vocabClient, /<SpokenFeedbackModal\b/);
    assert.match(vocabClient, /<InlineListenRepeatRow\b/);
    assert.match(vocabClient, /Whole-Sentence Pronunciation Check/);
    assert.match(vocabClient, /Repeat Whole Sentence \(\+5 XP\)/);
    assert.match(vocabClient, /Warm Up Word/);
  });

  it('Phase 4 — Ear-First Listening Quests: validates 24 units / 48 multi-voice quests, balanced comprehension MCQs, summary mastery, and UI privacy contracts', () => {
    const engineSource = readRepoFile('src/lib/curriculum/listening-quests.ts');
    assert.doesNotMatch(
      engineSource,
      /from\s+['"]@\//,
      'listening-quests.ts must use relative .ts imports only'
    );
    assert.doesNotMatch(
      engineSource,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'listening-quests.ts must remain 100% Cobalt-free'
    );

    const unitsDir = resolve(ROOT, 'curriculum', 'units');
    const loaded = loadAndValidateAuthoredUnits({ unitsDir, strictAll: true });
    const stageLabels = {
      foundation: 'Foundation',
      developing: 'Developing',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    } as const;

    const curriculumUnits = loaded.units.map((u) => ({
      id: u.id,
      orderIndex: u.orderIndex,
      stage: stageLabels[u.stage],
      title: u.title,
      focusSkills: u.focusSkills,
      summary: u.summary,
      whyItMatters: u.whyItMatters,
      speakingTargetMin: u.speakingTargetMin,
      requiresCheckpoint: u.requiresCheckpoint,
      objectives: u.objectives,
      vocab: u.vocab,
      lessons: u.lessons.map((l) => ({
        id: l.id,
        unitId: u.id,
        orderIndex: l.orderIndex,
        title: l.title,
        lessonType: l.lessonType,
        totalMin: l.totalMin,
        speakingMin: l.speakingMin,
        content: l.content,
      })),
    }));

    const summaries = buildListeningUnitQuestsSummaries(curriculumUnits);
    assert.equal(summaries.length, 24);

    const validVoices = new Set<string>(ORPHEUS_TTS_VOICES);
    const q1AnswerDistribution = [0, 0, 0];
    const q2AnswerDistribution = [0, 0, 0];
    let totalQuests = 0;

    for (const unitSummary of summaries) {
      assert.equal(
        unitSummary.quests.length,
        2,
        `Expected 2 listening quests for ${unitSummary.id}`
      );
      for (const quest of unitSummary.quests) {
        totalQuests += 1;
        assert.ok(
          quest.turns.length >= 5 && quest.turns.length <= 6,
          `Expected 5-6 turns for ${quest.questId}, got ${quest.turns.length}`
        );

        for (let i = 0; i < quest.turns.length; i += 1) {
          const turn = quest.turns[i]!;
          assert.ok(
            validVoices.has(turn.voice),
            `${quest.questId} turn ${i} has invalid Orpheus voice ${turn.voice}`
          );
          if (i > 0) {
            const prev = quest.turns[i - 1]!;
            if (
              prev.speaker.trim().toLowerCase() !==
              turn.speaker.trim().toLowerCase()
            ) {
              assert.notEqual(
                turn.voice,
                prev.voice,
                `${quest.questId} consecutive speakers collided on voice ${turn.voice}`
              );
            }
          }
        }

        assert.equal(quest.comprehensionQs.length, 2);
        quest.comprehensionQs.forEach((q, qIdx) => {
          assert.equal(q.opts.length, 3);
          assert.equal(
            new Set(q.opts.map((o) => o.toLowerCase())).size,
            3,
            `${quest.questId} ${q.id} options must be 3 distinct strings`
          );
          const ansIdx = q.opts.indexOf(q.ans);
          assert.ok(
            ansIdx >= 0 && ansIdx <= 2,
            `${quest.questId} ${q.id} ans must be present in opts`
          );
          if (qIdx === 0) q1AnswerDistribution[ansIdx]! += 1;
          else q2AnswerDistribution[ansIdx]! += 1;
        });

        assert.ok(
          quest.targetKeywords.length >= 3,
          `Expected >=3 targetKeywords for ${quest.questId}`
        );
      }
    }

    assert.equal(totalQuests, 48);
    for (const count of [...q1AnswerDistribution, ...q2AnswerDistribution]) {
      assert.ok(
        count >= 15 && count <= 17,
        `Expected balanced A/B/C distribution (15..17), got q1=${q1AnswerDistribution.join('/')} q2=${q2AnswerDistribution.join('/')}`
      );
    }

    // evaluateListeningSummaryMastery checks
    const tooShort = evaluateListeningSummaryMastery({
      verifiedDurationSec: 4,
      transcript: 'They agreed to collaborate today.',
      targetKeywords: ['collaborate', 'clarify'],
    });
    assert.equal(tooShort.passed, false);

    const missingKeyword = evaluateListeningSummaryMastery({
      verifiedDurationSec: 10,
      transcript:
        'Two classmates spoke calmly about finishing their science poster before the bell rang today.',
      targetKeywords: ['collaborate', 'paraphrase'],
    });
    assert.equal(missingKeyword.passed, false);

    const passingInflected = evaluateListeningSummaryMastery({
      verifiedDurationSec: 9,
      transcript:
        'Fatima and Usman collaborated well together and agreed on clear steps for their lab project.',
      targetKeywords: ['collaborate', 'clarify'],
    });
    assert.equal(passingInflected.passed, true);
    assert.ok(passingInflected.matchedKeywords.includes('collaborate'));

    // ListeningQuestsClient UI & privacy contracts
    const listeningClient = readRepoFile(
      'src/components/features/practice/ListeningQuestsClient.tsx'
    );
    for (const landmark of [
      'listening-unit-filter',
      'listening-audio-stage',
      'listening-comprehension',
      'listening-summary-mic',
    ]) {
      assert.ok(
        listeningClient.includes(`data-tour="${landmark}"`),
        `ListeningQuestsClient.tsx must declare data-tour="${landmark}"`
      );
    }
    assert.match(listeningClient, /Play My Summary/);
    assert.match(listeningClient, /<InlineListenRepeatRow\b/);
    assert.match(listeningClient, /Repeat Turn/);
    assert.match(listeningClient, /URL\.createObjectURL/);
    assert.match(listeningClient, /URL\.revokeObjectURL/);
    assert.match(listeningClient, /subscribeLabSignOut/);
    assert.match(listeningClient, /labInitiallyUntouched=\{false\}/);
    assert.match(listeningClient, /No Speakers \/ Quiet-Lab/);
    assert.doesNotMatch(listeningClient, /Unit Vocabulary Deck/);
    assert.doesNotMatch(listeningClient, /My lab PC has no speakers/);
    assert.doesNotMatch(listeningClient, /\blocalStorage\b/);
    assert.doesNotMatch(
      listeningClient,
      /\b(NCP|IGCSE|CEFR|Grade 9|Grade 10|Matric|players?)\b/i
    );
  });
});
