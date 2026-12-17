import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  evaluateConceptMastery,
  evaluateGrammarMastery,
  evaluateGuidedSpeakingMastery,
  evaluateSpeakingSessionMastery,
  evaluateUnitVocabMastery,
  evaluateWarmUpMastery,
  evaluateWritingMastery,
} from '../src/lib/curriculum/mastery-rules.ts';
import { writingEvaluateResponseSchema } from '../src/lib/groq/schemas.ts';

describe('Milestone 8A — Step 1 Warm-Up & Step 2 Concept Mastery Gates', () => {
  it('evaluateWarmUpMastery rejects short or unrevealed attempts and passes with Spot-the-Slip + >=5s + >=8 words', () => {
    const shortUnrevealed = evaluateWarmUpMastery({
      hasSpotTheSlip: true,
      spotSlipRevealed: false,
      verifiedDurationSec: 3,
      transcript: 'Hello teacher yes okay',
    });
    assert.equal(shortUnrevealed.passed, false);
    assert.ok(shortUnrevealed.coachingHint);
    assert.equal(shortUnrevealed.checks.length, 3);
    assert.equal(shortUnrevealed.checks.every((c) => !c.met), true);

    const speechOnlyUnrevealed = evaluateWarmUpMastery({
      hasSpotTheSlip: true,
      spotSlipRevealed: false,
      verifiedDurationSec: 7,
      transcript:
        'During our group science project we shared roles politely and checked every detail together.',
    });
    assert.equal(speechOnlyUnrevealed.passed, false);
    assert.ok(speechOnlyUnrevealed.coachingHint?.includes('Spot the Slip'));

    const passing = evaluateWarmUpMastery({
      hasSpotTheSlip: true,
      spotSlipRevealed: true,
      verifiedDurationSec: 6,
      transcript:
        'Last week my team practiced speaking clearly before our school morning assembly.',
    });
    assert.equal(passing.passed, true);
    assert.equal(passing.coachingHint, null);
    assert.equal(passing.checks.every((c) => c.met), true);

    // Legacy lesson without Spot the Slip passes with >=5s and >=8 words
    const passingNoSlip = evaluateWarmUpMastery({
      hasSpotTheSlip: false,
      spotSlipRevealed: false,
      verifiedDurationSec: 5,
      transcript: 'One two three four five six seven eight.',
    });
    assert.equal(passingNoSlip.passed, true);
    assert.equal(passingNoSlip.checks.length, 2);
  });

  it('evaluateConceptMastery enforces 100% tab completion, with honest no-speakers fallback requiring all slips solved + all tabs visited', () => {
    const partialTabs = evaluateConceptMastery({
      completedTabsCount: 2,
      totalTabsCount: 4,
      visitedTabsCount: 4,
      completedSlipsCount: 1,
      totalSlipsCount: 2,
    });
    assert.equal(partialTabs.passed, false);
    assert.ok(partialTabs.coachingHint);

    const fullTabs = evaluateConceptMastery({
      completedTabsCount: 4,
      totalTabsCount: 4,
      visitedTabsCount: 4,
      completedSlipsCount: 2,
      totalSlipsCount: 2,
    });
    assert.equal(fullTabs.passed, true);
    assert.equal(fullTabs.coachingHint, null);

    const fallbackUnsolvedSlips = evaluateConceptMastery({
      completedTabsCount: 0,
      totalTabsCount: 4,
      visitedTabsCount: 4,
      completedSlipsCount: 1,
      totalSlipsCount: 2,
      noSpeakersFallback: true,
    });
    assert.equal(fallbackUnsolvedSlips.passed, false);
    assert.ok(fallbackUnsolvedSlips.coachingHint);

    const fallbackAllSolvedAndVisited = evaluateConceptMastery({
      completedTabsCount: 1,
      totalTabsCount: 4,
      visitedTabsCount: 4,
      completedSlipsCount: 2,
      totalSlipsCount: 2,
      noSpeakersFallback: true,
    });
    assert.equal(fallbackAllSolvedAndVisited.passed, true);
    assert.equal(fallbackAllSolvedAndVisited.coachingHint, null);

    // Backward-compatible legacy fallback when totalTabsCount is omitted
    const legacyTwoListens = evaluateConceptMastery({
      listenedCount: 2,
      reviewedRulesAndTraps: true,
    });
    assert.equal(legacyTwoListens.passed, true);
  });
});

describe('Milestone 8A — Step 3 Guided Speaking Depth & Keyword Gate', () => {
  it('rejects 2s "Hello okay" and rejects 15s speech with 0 target keywords', () => {
    const tooShort = evaluateGuidedSpeakingMastery({
      verifiedDurationSec: 2,
      transcript: 'Hello okay',
      targetKeywords: ['clarify', 'collaborate'],
    });
    assert.equal(tooShort.passed, false);
    assert.equal(tooShort.wordCount, 2);
    assert.equal(tooShort.matchedKeywords.length, 0);
    assert.ok(tooShort.coachingHint?.includes('clarify'));

    const missingKeyword = evaluateGuidedSpeakingMastery({
      verifiedDurationSec: 15,
      transcript:
        'Yesterday in our school classroom our group talked about our upcoming presentation and everyone shared helpful ideas for the final project today.',
      targetKeywords: ['clarify', 'collaborate'],
    });
    assert.equal(missingKeyword.passed, false);
    assert.ok(missingKeyword.wordCount >= 20);
    assert.equal(missingKeyword.matchedKeywords.length, 0);
    assert.ok(missingKeyword.coachingHint?.includes('clarify'));
  });

  it('passes with >=12s, >=20 words, and accent/inflection-tolerant target keyword match', () => {
    // Inflected form "collaborated" matches target "collaborate"
    const inflectedPass = evaluateGuidedSpeakingMastery({
      verifiedDurationSec: 14,
      transcript:
        'During our science fair preparation in the school lab yesterday, my classmates and I collaborated carefully to organize our slides and practice speaking aloud.',
      targetKeywords: ['clarify', 'collaborate'],
    });
    assert.equal(inflectedPass.passed, true);
    assert.equal(inflectedPass.coachingHint, null);
    assert.deepEqual(inflectedPass.matchedKeywords, ['collaborate']);

    // Accent/Whisper 1-edit tolerance ("clarifi" -> "clarify")
    const accentTolerantPass = evaluateGuidedSpeakingMastery({
      verifiedDurationSec: 12,
      transcript:
        'Excuse me teacher, could you please clarifi how we should organize the second paragraph for our group assignment before we finish today in class?',
      targetKeywords: ['clarify', 'collaborate'],
    });
    assert.equal(accentTolerantPass.passed, true);
    assert.deepEqual(accentTolerantPass.matchedKeywords, ['clarify']);
  });
});

describe('Milestone 8A — Step 4 Grammar (>=80%) & Writing Pass/Revise Gates', () => {
  it('evaluateGrammarMastery rejects 3/5 (60%) with exact missedQuestionIds and passes 4/5 (80%) and 5/5 (100%)', () => {
    const failed = evaluateGrammarMastery({
      correctCount: 3,
      totalCount: 5,
      missedQuestionIds: ['q2', 'q5'],
    });
    assert.equal(failed.passed, false);
    assert.equal(failed.scorePct, 60);
    assert.deepEqual(failed.missedQuestionIds, ['q2', 'q5']);
    assert.ok(failed.coachingHint?.includes('Retry Missed Questions'));

    const passed80 = evaluateGrammarMastery({
      correctCount: 4,
      totalCount: 5,
      missedQuestionIds: ['q5'],
    });
    assert.equal(passed80.passed, true);
    assert.equal(passed80.scorePct, 80);
    assert.equal(passed80.coachingHint, null);

    const passed100 = evaluateGrammarMastery({
      correctCount: 5,
      totalCount: 5,
      missedQuestionIds: [],
    });
    assert.equal(passed100.passed, true);
    assert.equal(passed100.scorePct, 100);
  });

  it('evaluateWritingMastery enforces in_range (40-120w), >=2 keywords, and score >=70', () => {
    const belowWords = evaluateWritingMastery({
      wordCount: 28,
      targetRange: 'below',
      vocabularyUsedCount: 3,
      score: 85,
    });
    assert.equal(belowWords.passed, false);
    assert.ok(belowWords.coachingHint?.includes('40–120'));

    const aboveWords = evaluateWritingMastery({
      wordCount: 135,
      targetRange: 'above',
      vocabularyUsedCount: 3,
      score: 85,
    });
    assert.equal(aboveWords.passed, false);

    const lowVocab = evaluateWritingMastery({
      wordCount: 65,
      targetRange: 'in_range',
      vocabularyUsedCount: 1,
      score: 82,
    });
    assert.equal(lowVocab.passed, false);
    assert.ok(lowVocab.coachingHint?.includes('keyword'));

    const lowScore = evaluateWritingMastery({
      wordCount: 65,
      targetRange: 'in_range',
      vocabularyUsedCount: 2,
      score: 64,
    });
    assert.equal(lowScore.passed, false);
    assert.ok(lowScore.coachingHint?.includes('70%'));

    const passed = evaluateWritingMastery({
      wordCount: 72,
      targetRange: 'in_range',
      vocabularyUsedCount: 2,
      score: 70,
    });
    assert.equal(passed.passed, true);
    assert.equal(passed.coachingHint, null);
  });

  it('validates extended writingEvaluateResponseSchema with score, passed, and revisionSteps', () => {
    const validPass = writingEvaluateResponseSchema.safeParse({
      wordCount: 68,
      targetRange: 'in_range',
      score: 84,
      passed: true,
      tenseConsistency: 'Consistent past tense across all sentences.',
      vocabularyUsed: ['collaborate', 'clarify'],
      encouragingFeedback: 'Clear, well-structured paragraph with strong verbs.',
      revisionSteps: [],
    });
    assert.equal(validPass.success, true);

    const validRevise = writingEvaluateResponseSchema.safeParse({
      wordCount: 34,
      targetRange: 'below',
      score: 58,
      passed: false,
      tenseConsistency: 'Switch "go" to "went" after "Yesterday".',
      vocabularyUsed: ['clarify'],
      encouragingFeedback: 'Good start! Add one more example to expand your draft.',
      revisionSteps: [
        'Add 1–2 sentences to reach 40–120 words.',
        'Include one more target keyword such as "collaborate".',
      ],
    });
    assert.equal(validRevise.success, true);

    // Rejects invalid score (>100), missing passed, or >2 revisionSteps
    assert.equal(
      writingEvaluateResponseSchema.safeParse({
        wordCount: 55,
        targetRange: 'in_range',
        score: 120,
        passed: true,
        tenseConsistency: 'Good.',
        vocabularyUsed: [],
        encouragingFeedback: 'Nice.',
        revisionSteps: [],
      }).success,
      false
    );

    assert.equal(
      writingEvaluateResponseSchema.safeParse({
        wordCount: 55,
        targetRange: 'in_range',
        score: 60,
        passed: false,
        tenseConsistency: 'Good.',
        vocabularyUsed: [],
        encouragingFeedback: 'Needs revision.',
        revisionSteps: ['Step 1', 'Step 2', 'Step 3'],
      }).success,
      false
    );
  });
});

describe('Milestone 8A — Speaking Session & Unit Vocabulary Mastery Gates', () => {
  it('evaluateSpeakingSessionMastery distinguishes standard (45s/65%) from checkpoint (60s/70%)', () => {
    const standardPass = evaluateSpeakingSessionMastery({
      lessonType: 'standard',
      studentTurns: 3,
      activeSpeakingSec: 45,
      overallScore: 65,
      retriedCardsCount: 1,
    });
    assert.equal(standardPass.passed, true);

    // Same metrics fail for a checkpoint lesson (needs 60s and 70%)
    const checkpointFail = evaluateSpeakingSessionMastery({
      lessonType: 'checkpoint',
      studentTurns: 3,
      activeSpeakingSec: 45,
      overallScore: 65,
      retriedCardsCount: 1,
    });
    assert.equal(checkpointFail.passed, false);
    assert.ok(checkpointFail.coachingHint?.includes('checkpoint'));

    const checkpointPass = evaluateSpeakingSessionMastery({
      lessonType: 'checkpoint',
      studentTurns: 3,
      activeSpeakingSec: 60,
      overallScore: 70,
      retriedCardsCount: 1,
    });
    assert.equal(checkpointPass.passed, true);

    // Missing coaching retry fails even with high score
    const missingRetry = evaluateSpeakingSessionMastery({
      lessonType: 'standard',
      studentTurns: 4,
      activeSpeakingSec: 75,
      overallScore: 90,
      retriedCardsCount: 0,
    });
    assert.equal(missingRetry.passed, false);
  });

  it('evaluateUnitVocabMastery enforces >=75% mastery threshold', () => {
    const below75 = evaluateUnitVocabMastery({
      totalUnitVocab: 8,
      verifiedOrPracticedCount: 5,
    });
    assert.equal(below75.passed, false);
    assert.equal(below75.masteredPct, 63);
    assert.equal(below75.requiredCount, 6);

    const exact75 = evaluateUnitVocabMastery({
      totalUnitVocab: 8,
      verifiedOrPracticedCount: 6,
    });
    assert.equal(exact75.passed, true);
    assert.equal(exact75.masteredPct, 75);

    const emptyUnit = evaluateUnitVocabMastery({
      totalUnitVocab: 0,
      verifiedOrPracticedCount: 0,
    });
    assert.equal(emptyUnit.passed, true);
  });
});
