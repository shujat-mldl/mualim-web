import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { evaluateSpokenAttempt } from '../src/lib/speech/spoken-feedback.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave 1 — Core Spoken Sentence Alignment Engine, Diagnostic Feedback Modal & InlineListenRepeatRow', () => {
  const sampleSentence =
    'In my view, sharing verified facts keeps every class chat calm and helpful.';

  it('passes clean whole-sentence delivery with verdict "good"', () => {
    const result = evaluateSpokenAttempt({
      targetText: sampleSentence,
      transcript:
        'In my view sharing verified facts keeps every class chat calm and helpful.',
      mode: 'sentence',
    });

    assert.equal(result.isGood, true);
    assert.equal(result.verdict, 'good');
    assert.equal(result.totalTargetWords, 13);
    assert.equal(result.matchedWordCount, 13);
    assert.equal(result.closeWordCount, 0);
    assert.equal(result.coverageRatio, 1);
    assert.equal(result.missingRequiredPhrase, false);
    assert.ok(result.tokenDiffs.every((t) => t.status === 'matched'));
  });

  it('rejects isolated 1–3 word chunks or partial half-sentences as "incomplete_sentence"', () => {
    const isolated = evaluateSpokenAttempt({
      targetText: sampleSentence,
      transcript: 'in my view',
      mode: 'sentence',
    });

    assert.equal(isolated.isGood, false);
    assert.equal(isolated.verdict, 'incomplete_sentence');
    assert.equal(isolated.matchedWordCount, 3);
    assert.equal(
      isolated.tokenDiffs.filter((t) => t.status === 'missed').length,
      10
    );
    assert.equal(isolated.tokenDiffs[0]?.status, 'matched');
    assert.equal(isolated.tokenDiffs[12]?.status, 'missed');

    const halfSentence = evaluateSpokenAttempt({
      targetText: sampleSentence,
      transcript: 'In my view sharing verified facts',
      mode: 'sentence',
    });

    assert.equal(halfSentence.isGood, false);
    assert.equal(halfSentence.verdict, 'incomplete_sentence');
    assert.equal(halfSentence.matchedWordCount, 6);
    assert.equal(
      halfSentence.tokenDiffs.slice(6).every((t) => t.status === 'missed'),
      true
    );
  });

  it('aligns contractions and small cardinal numbers cleanly across both directions', () => {
    const contractionToExpanded = evaluateSpokenAttempt({
      targetText: "I'm sure we can't finish 2 posters in 15 minutes.",
      transcript: 'I am sure we cannot finish two posters in fifteen minutes.',
      mode: 'sentence',
    });
    assert.equal(contractionToExpanded.isGood, true);
    assert.equal(contractionToExpanded.verdict, 'good');
    assert.equal(
      contractionToExpanded.tokenDiffs.every((t) => t.status === 'matched'),
      true
    );

    const expandedToContraction = evaluateSpokenAttempt({
      targetText: 'I am sure we cannot finish two posters in fifteen minutes.',
      transcript: "I'm sure we can't finish 2 posters in 15 minutes.",
      mode: 'sentence',
    });
    assert.equal(expandedToContraction.isGood, true);
    assert.equal(expandedToContraction.verdict, 'good');
    assert.equal(
      expandedToContraction.tokenDiffs.every((t) => t.status === 'matched'),
      true
    );
  });

  it('enforces requiredPhrase and surfaces "missing_key_phrase" when omitted or replaced', () => {
    const result = evaluateSpokenAttempt({
      targetText: sampleSentence,
      transcript:
        'In my view sharing clear details keeps every class chat calm and helpful.',
      mode: 'sentence',
      requiredPhrase: 'verified facts',
    });

    assert.equal(result.isGood, false);
    assert.equal(result.verdict, 'missing_key_phrase');
    assert.equal(result.missingRequiredPhrase, true);
    assert.match(result.coachingHeadline, /verified facts/i);
  });

  it('diagnoses Pakistani EFL pronunciation slips (-ed, -s, /v/-/w/, /p/-/f/) and multi-syllable stress tips', () => {
    const edAndSSlip = evaluateSpokenAttempt({
      targetText:
        'Yesterday our team walked past the west gate and keeps clear facts.',
      transcript:
        'Yesterday our team walk fast the vest gate and keep clear fact.',
      mode: 'sentence',
    });

    assert.equal(edAndSSlip.isGood, false);
    assert.equal(edAndSSlip.verdict, 'pronunciation_slips');

    const byWord = new Map(
      edAndSSlip.tokenDiffs.map((d) => [d.normalizedWord, d])
    );
    assert.equal(byWord.get('walked')?.status, 'close_pronunciation');
    assert.equal(byWord.get('past')?.status, 'close_pronunciation');
    assert.equal(byWord.get('west')?.status, 'close_pronunciation');
    assert.equal(byWord.get('keeps')?.status, 'close_pronunciation');
    assert.equal(byWord.get('facts')?.status, 'close_pronunciation');
    assert.ok(edAndSSlip.stressAndSoundTips.length >= 1);
    assert.ok(edAndSSlip.stressAndSoundTips.length <= 3);

    // Pair / fair & vest / west contrast check + explicit pronunciationHints
    const hintSentence = evaluateSpokenAttempt({
      targetText:
        'Each pair brought vest materials for the science exhibition.',
      transcript:
        'Each fair brought west material for the science exibishun.',
      mode: 'sentence',
      pronunciationHints: [
        {
          word: 'exhibition',
          ipa: '/ˌek.sɪˈbɪʃ.ən/',
          stress: 'ek · si · BISH · un',
          tip: 'Give the third syllable BISH the strongest beat.',
        },
        {
          word: 'materials',
          ipa: '/məˈtɪə.ri.əlz/',
        },
      ],
    });

    assert.equal(hintSentence.isGood, false);
    const hintDiffMap = new Map(
      hintSentence.tokenDiffs.map((d) => [d.normalizedWord, d])
    );
    assert.equal(hintDiffMap.get('pair')?.status, 'close_pronunciation');
    assert.equal(hintDiffMap.get('vest')?.status, 'close_pronunciation');
    assert.equal(hintDiffMap.get('materials')?.status, 'close_pronunciation');
    assert.ok(hintSentence.stressAndSoundTips.length >= 1);
    assert.ok(
      hintSentence.stressAndSoundTips.some(
        (tip) =>
          tip.word.toLowerCase() === 'exhibition' ||
          tip.word.toLowerCase() === 'materials' ||
          tip.cue.includes('/p/ vs. /f/') ||
          tip.cue.includes('/v/ vs. /w/')
      )
    );
  });

  it('evaluates word_or_chunk mode accurately for clean hits and near-miss slips', () => {
    const cleanWord = evaluateSpokenAttempt({
      targetText: 'exhibition',
      transcript: 'exhibition',
      mode: 'word_or_chunk',
    });
    assert.equal(cleanWord.isGood, true);
    assert.equal(cleanWord.verdict, 'good');

    const cleanChunk = evaluateSpokenAttempt({
      targetText: 'if you bring',
      transcript: 'if you bring',
      mode: 'word_or_chunk',
    });
    assert.equal(cleanChunk.isGood, true);
    assert.equal(cleanChunk.verdict, 'good');

    const nearMiss = evaluateSpokenAttempt({
      targetText: 'vest',
      transcript: 'west',
      mode: 'word_or_chunk',
    });
    assert.equal(nearMiss.isGood, false);
    assert.equal(nearMiss.verdict, 'pronunciation_slips');
    assert.equal(nearMiss.tokenDiffs[0]?.status, 'close_pronunciation');
    assert.ok(
      nearMiss.stressAndSoundTips.some((tip) => tip.cue.includes('/v/ vs. /w/'))
    );
  });

  it('classifies empty or whitespace speech as "empty_speech"', () => {
    const empty = evaluateSpokenAttempt({
      targetText: sampleSentence,
      transcript: '   ',
      mode: 'sentence',
    });
    assert.equal(empty.isGood, false);
    assert.equal(empty.verdict, 'empty_speech');
    assert.equal(empty.coverageRatio, 0);
    assert.equal(empty.spokenWordCount, 0);
  });

  it('enforces relative-import, zero-corpus, overlay-stack, audio-cleanup, and color/hygiene contracts across Wave 1 files', () => {
    const engineSrc = readRepoFile('src/lib/speech/spoken-feedback.ts');
    const modalSrc = readRepoFile(
      'src/components/features/speaking/SpokenFeedbackModal.tsx'
    );
    const rowSrc = readRepoFile(
      'src/components/features/speaking/InlineListenRepeatRow.tsx'
    );

    // 1. spoken-feedback.ts hygiene
    assert.doesNotMatch(
      engineSrc,
      /from\s+['"]@\//,
      'spoken-feedback.ts must use relative .ts imports only'
    );
    assert.doesNotMatch(
      engineSrc,
      /generated-units|fallback-data|curriculum\/queries|progress\/queries/,
      'spoken-feedback.ts must never import heavy corpus or server query modules'
    );
    assert.doesNotMatch(
      engineSrc,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'spoken-feedback.ts must contain zero Cobalt tokens'
    );

    // 2. InlineListenRepeatRow.tsx hygiene & wiring
    assert.doesNotMatch(
      rowSrc,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'InlineListenRepeatRow.tsx must contain zero literal Cobalt strings'
    );
    assert.match(rowSrc, /<SpokenFeedbackModal\b/);
    assert.match(rowSrc, /speakEnglishText/);
    assert.match(rowSrc, /stopSpeechPlayback/);
    assert.match(rowSrc, /subscribeLabSignOut/);
    assert.match(rowSrc, /\/api\/speaking\/transcribe/);
    assert.match(rowSrc, /URL\.revokeObjectURL/);

    // 3. SpokenFeedbackModal.tsx overlay-stack, audio cleanup & hygiene
    assert.match(modalSrc, /<Modal\b/);
    assert.match(modalSrc, /subscribeLabSignOut/);
    assert.match(modalSrc, /URL\.revokeObjectURL/);
    assert.match(modalSrc, /dispatchActiveMediaPing/);
    assert.match(modalSrc, /\/api\/speaking\/transcribe/);
    assert.doesNotMatch(
      modalSrc,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'SpokenFeedbackModal.tsx must delegate recording Cobalt strictly to .is-recording CSS classes'
    );

    // 4. Zero forbidden exam/grade/player strings across all 3 Wave 1 modules
    const forbiddenRegex =
      /\b(NCP|IGCSE|CEFR|Grade 9|Grade 10|Matric|spider-web|constellation|players?)\b|#20A854/i;
    for (const [label, src] of [
      ['spoken-feedback.ts', engineSrc],
      ['SpokenFeedbackModal.tsx', modalSrc],
      ['InlineListenRepeatRow.tsx', rowSrc],
    ] as const) {
      assert.doesNotMatch(
        src,
        forbiddenRegex,
        `${label} must contain zero forbidden curriculum/UI terms`
      );
    }
  });
});
