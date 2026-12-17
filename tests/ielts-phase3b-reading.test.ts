import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  countIeltsReadingWords,
  estimateIeltsReadingBand,
  evaluateIeltsReadingQuestion,
  evaluateIeltsReadingSet,
  isNearMissSpelling,
  normalizeIeltsReadingAnswer,
  splitParagraphByProofSpans,
} from '../src/lib/ielts/reading-evaluator.ts';
import type { IeltsReadingQuestion } from '../src/types/ielts.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('IELTS Phase 3B — Reading Precision Evaluator, Proof-Span Highlighter & Flagship Lesson ielts-m2-l1', () => {
  it('counts hyphenated compounds as 1 word and normalizes typographic quotes, whitespace, and trailing periods cleanly', () => {
    assert.equal(countIeltsReadingWords(''), 0);
    assert.equal(countIeltsReadingWords('   '), 0);
    assert.equal(countIeltsReadingWords('salt-tolerant'), 1);
    assert.equal(countIeltsReadingWords('salt-tolerant shoots'), 2);
    assert.equal(countIeltsReadingWords('the salt-tolerant shoots'), 3);
    assert.equal(countIeltsReadingWords('check-in'), 1);

    assert.equal(
      normalizeIeltsReadingAnswer('  Salt-Tolerant   Shoots. '),
      'salt-tolerant shoots'
    );
    assert.equal(
      normalizeIeltsReadingAnswer('writer\u2019s \u201Cclaim\u201D.'),
      'writer\'s "claim"'
    );
  });

  it('grades T/F/NG, Short-Answer word-limit penalties, 1-letter spelling/plural mortality, multi-select, and track band asymmetry accurately', () => {
    const tfngGrounded: IeltsReadingQuestion = {
      id: 'q-tfng-1',
      archetype: 'true_false_not_given',
      prompt: 'Test grounded claim.',
      options: ['TRUE', 'FALSE', 'NOT GIVEN'],
      acceptedAnswers: ['FALSE'],
      proofParagraphLabel: 'B',
      proofQuote: 'only a subset of intertidal sites',
      explanation: 'Quantifier contradiction.',
    };

    const tfngNotGiven: IeltsReadingQuestion = {
      id: 'q-tfng-2',
      archetype: 'true_false_not_given',
      prompt: 'Test unstated comparison.',
      options: ['TRUE', 'FALSE', 'NOT GIVEN'],
      acceptedAnswers: ['NOT GIVEN'],
      proofParagraphLabel: null,
      proofQuote: null,
      explanation: 'No cost comparison stated.',
    };

    const shortAnswerHyphen: IeltsReadingQuestion = {
      id: 'q-sa-1',
      archetype: 'short_answer',
      prompt: 'Answer using NO MORE THAN TWO WORDS.',
      maxWords: 2,
      acceptedAnswers: ['salt-tolerant shoots'],
      proofParagraphLabel: 'C',
      proofQuote: 'hand-transplanted salt-tolerant shoots',
      explanation: 'Hyphenated compound counts as 1 word.',
    };

    const shortAnswerPlural: IeltsReadingQuestion = {
      id: 'q-sa-2',
      archetype: 'short_answer',
      prompt: 'Answer using NO MORE THAN TWO WORDS.',
      maxWords: 2,
      acceptedAnswers: ['sediment cores'],
      proofParagraphLabel: 'E',
      proofQuote: 'extract cylindrical sediment cores',
      explanation: 'Plural noun required.',
    };

    const multiChoice: IeltsReadingQuestion = {
      id: 'q-multi-1',
      archetype: 'multiple_choice_multi',
      prompt: 'Choose TWO letters.',
      options: ['A', 'B', 'C', 'D'],
      acceptedAnswers: ['A|C'],
      proofParagraphLabel: 'F',
      proofQuote: 'repeatable sonar transects',
      explanation: 'Both A and C apply.',
    };

    // Case-insensitive T/F/NG + proof verification
    const r1 = evaluateIeltsReadingQuestion(tfngGrounded, 'false', 'B');
    assert.equal(r1.isCorrect, true);
    assert.equal(r1.proofVerified, true);
    assert.equal(r1.isNotGivenItem, false);

    const r2 = evaluateIeltsReadingQuestion(tfngNotGiven, 'not given', 'NONE');
    assert.equal(r2.isCorrect, true);
    assert.equal(r2.proofVerified, true);
    assert.equal(r2.isNotGivenItem, true);

    // Exact hyphenated 2-word Short-Answer passes
    const r3 = evaluateIeltsReadingQuestion(
      shortAnswerHyphen,
      'salt-tolerant shoots',
      'C'
    );
    assert.equal(r3.isCorrect, true);
    assert.equal(r3.wordCount, 2);
    assert.equal(r3.exceededWordLimit, false);

    // Word-limit penalty: 3 words on maxWords=2 -> 0 marks even with target words inside
    const r3Over = evaluateIeltsReadingQuestion(
      shortAnswerHyphen,
      'the salt-tolerant shoots',
      'C'
    );
    assert.equal(r3Over.isCorrect, false);
    assert.equal(r3Over.wordCount, 3);
    assert.equal(r3Over.exceededWordLimit, true);
    assert.equal(r3Over.failureReason, 'exceeded_word_limit');

    // 1-letter spelling / singular-plural mortality
    assert.equal(isNearMissSpelling('sediment core', ['sediment cores']), true);
    assert.equal(
      isNearMissSpelling('acustic mapping', ['acoustic mapping']),
      true
    );
    const r4NearMiss = evaluateIeltsReadingQuestion(
      shortAnswerPlural,
      'sediment core',
      'E'
    );
    assert.equal(r4NearMiss.isCorrect, false);
    assert.equal(r4NearMiss.nearMissSpellingWarning, true);
    assert.equal(r4NearMiss.failureReason, 'near_miss_spelling_or_plural');

    // Order-independent multiple_choice_multi
    const r5 = evaluateIeltsReadingQuestion(multiChoice, 'C|A', 'F');
    assert.equal(r5.isCorrect, true);

    // Set evaluation & Band asymmetry (Academic vs General Training)
    const setEval = evaluateIeltsReadingSet(
      [tfngGrounded, tfngNotGiven, shortAnswerHyphen, shortAnswerPlural],
      {
        'q-tfng-1': 'FALSE',
        'q-tfng-2': 'NOT GIVEN',
        'q-sa-1': 'salt-tolerant shoots',
        'q-sa-2': 'sediment core',
      },
      {
        'q-tfng-1': 'B',
        'q-tfng-2': 'NONE',
        'q-sa-1': 'C',
        'q-sa-2': 'E',
      },
      'academic'
    );
    assert.equal(setEval.score, 3);
    assert.equal(setEval.total, 4);
    assert.equal(setEval.scorePct, 75);
    assert.equal(setEval.passed, true);
    assert.equal(setEval.estimatedBand, 7.0);
    assert.equal(setEval.spellingMortalityCount, 1);
    assert.equal(setEval.proofVerifiedCount, 4);

    // Track asymmetry: 75% is Band 7.0 in Academic vs Band 6.0 in General Training; 85% is Band 7.0 in GT
    assert.equal(estimateIeltsReadingBand(75, 'academic'), 7.0);
    assert.equal(estimateIeltsReadingBand(75, 'general_training'), 6.0);
    assert.equal(estimateIeltsReadingBand(85, 'general_training'), 7.0);
    assert.equal(estimateIeltsReadingBand(88, 'academic'), 8.0);

    // Full Official Cambridge 0.0–9.0 boundary assertions (zero artificial Band 5.5 floor)
    assert.equal(estimateIeltsReadingBand(0, 'academic'), 0.0);
    assert.equal(estimateIeltsReadingBand(0, 'general_training'), 0.0);
    assert.equal(estimateIeltsReadingBand(3, 'academic'), 1.0);
    assert.equal(estimateIeltsReadingBand(3, 'general_training'), 1.0);
    assert.equal(estimateIeltsReadingBand(25, 'academic'), 4.0);
    assert.equal(estimateIeltsReadingBand(38, 'general_training'), 4.0);
    assert.equal(estimateIeltsReadingBand(100, 'academic'), 9.0);
    assert.equal(estimateIeltsReadingBand(100, 'general_training'), 9.0);

    const blankEval = evaluateIeltsReadingSet(
      [tfngGrounded, tfngNotGiven, shortAnswerHyphen, shortAnswerPlural],
      {},
      {},
      'academic'
    );
    assert.equal(blankEval.score, 0);
    assert.equal(blankEval.estimatedBand, 0.0);
    assert.equal(blankEval.passed, false);
  });

  it('splits paragraph text deterministically by verbatim proof spans without losing characters', () => {
    const paragraph =
      'Coastal teams paired fiber mats with salt-tolerant shoots while survey vessels ran acoustic mapping.';
    const segments = splitParagraphByProofSpans(paragraph, [
      { questionId: 'm2-l1-q6', quote: 'salt-tolerant shoots' },
      { questionId: 'm2-l1-q8', quote: 'acoustic mapping' },
    ]);

    assert.equal(
      segments.map((s) => s.text).join(''),
      paragraph,
      'Concatenated proof-span segments must reconstruct the exact paragraph text'
    );
    const highlighted = segments.filter((s) => s.questionIds.length > 0);
    assert.equal(highlighted.length, 2);
    assert.deepEqual(highlighted[0]?.questionIds, ['m2-l1-q6']);
    assert.equal(highlighted[0]?.text, 'salt-tolerant shoots');
    assert.deepEqual(highlighted[1]?.questionIds, ['m2-l1-q8']);
    assert.equal(highlighted[1]?.text, 'acoustic mapping');

    // No matches returns single unhighlighted segment
    const plain = splitParagraphByProofSpans(paragraph, [
      { questionId: 'q-none', quote: 'nonexistent phrase' },
    ]);
    assert.deepEqual(plain, [{ text: paragraph, questionIds: [] }]);
  });

  it('validates authored curriculum/ielts/units/m2.json (ielts-m2-l1) through the full pipeline with verbatim proof spans & Nastaliq Urdu', () => {
    const fullReport = validateIeltsFullPipeline();
    assert.equal(
      fullReport.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got:\n${fullReport.errors.join('\n')}`
    );
    assert.equal(fullReport.generatedInSync, true);

    const loaded = loadAndValidateAuthoredIeltsModules({
      unitsDir: resolve(ROOT, 'curriculum/ielts/units'),
      strictAll: false,
    });
    assert.ok(
      loaded.authoredSkillLessonCount >= 2,
      `Expected at least 2 authored IELTS skill lessons, found ${loaded.authoredSkillLessonCount}`
    );

    const m2Lesson1 = loaded.authoredLessonsById['ielts-m2-l1'];
    assert.ok(m2Lesson1, 'Expected authored lesson ielts-m2-l1');
    assert.match(
      m2Lesson1.content.eli5.urduMentalModel,
      /[\u0600-\u06FF]/,
      'ielts-m2-l1 eli5.urduMentalModel must contain Nastaliq Urdu script'
    );

    assert.equal(m2Lesson1.content.mastery.kind, 'reading');
    if (m2Lesson1.content.mastery.kind === 'reading') {
      assert.equal(m2Lesson1.content.mastery.paragraphs.length, 6);
      assert.equal(m2Lesson1.content.mastery.questions.length, 8);

      const paragraphMap = new Map(
        m2Lesson1.content.mastery.paragraphs.map((p) => [p.label, p.text])
      );

      const tfngCount = m2Lesson1.content.mastery.questions.filter(
        (q) => q.archetype === 'true_false_not_given'
      ).length;
      const shortAnswerCount = m2Lesson1.content.mastery.questions.filter(
        (q) => q.archetype === 'short_answer'
      ).length;
      assert.equal(tfngCount, 5);
      assert.equal(shortAnswerCount, 3);

      for (const q of m2Lesson1.content.mastery.questions) {
        const isNotGiven = q.acceptedAnswers.some(
          (a) => a.trim().toLowerCase() === 'not given'
        );
        if (isNotGiven) {
          assert.equal(q.proofParagraphLabel, null);
          assert.equal(q.proofQuote, null);
        } else {
          assert.ok(q.proofParagraphLabel, `${q.id} must specify proofParagraphLabel`);
          assert.ok(q.proofQuote, `${q.id} must specify proofQuote`);
          const paraText = paragraphMap.get(q.proofParagraphLabel!);
          assert.ok(
            paraText && paraText.includes(q.proofQuote!.trim()),
            `${q.id} proofQuote must appear verbatim in Paragraph ${q.proofParagraphLabel}`
          );
        }
      }
    }
  });

  it('enforces zero Cobalt and zero forbidden terms across Phase 3B Reading runtime and content files', () => {
    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;
    const filesToCheck = [
      'src/lib/ielts/reading-evaluator.ts',
      'src/components/features/ielts/IeltsReadingMasteryStudio.tsx',
      'curriculum/ielts/units/m2.json',
    ] as const;

    for (const relPath of filesToCheck) {
      const content = readRepoFile(relPath);
      assert.doesNotMatch(
        content,
        cobaltRegex,
        `${relPath} must contain ZERO Cobalt tokens or strings`
      );
      const forbidden = findIeltsForbiddenTerms(content);
      assert.deepEqual(
        forbidden,
        [],
        `${relPath} must contain ZERO forbidden terms, found: ${forbidden.join(', ')}`
      );
    }
  });
});
