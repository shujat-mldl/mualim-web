import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  practiceDrillRequestSchema,
  practiceGrammarDrillResponseSchema,
  practiceWritingDrillResponseSchema,
} from '../src/lib/groq/schemas.ts';
import { matchSpokenVocabularyWord } from '../src/lib/speaking/helpers.ts';

describe('Milestone 5 Vocabulary Pronunciation Matcher (matchSpokenVocabularyWord)', () => {
  it('matches exact target words cleanly, including inside full spoken sentences', () => {
    const direct = matchSpokenVocabularyWord('heritage', 'heritage');
    assert.deepEqual(direct, {
      matched: true,
      normalizedTranscript: 'heritage',
    });

    const inSentence = matchSpokenVocabularyWord(
      'courtyard',
      'We walked across the main courtyard of Lahore Fort'
    );
    assert.equal(inSentence.matched, true);
    assert.equal(
      inSentence.normalizedTranscript,
      'we walked across the main courtyard of lahore fort'
    );
  });

  it('normalizes casing, punctuation, and extra whitespace', () => {
    const punctuated = matchSpokenVocabularyWord(
      'Magnificent',
      '  "MAGNIFICENT!!!"  '
    );
    assert.deepEqual(punctuated, {
      matched: true,
      normalizedTranscript: 'magnificent',
    });

    const hyphenated = matchSpokenVocabularyWord(
      'role-play',
      'Today we practiced a role play in class.'
    );
    assert.equal(hyphenated.matched, true);
  });

  it('matches multi-word phrases as whole phrases and supports minor inflections', () => {
    assert.equal(
      matchSpokenVocabularyWord(
        'take turns',
        'Every student should take turns politely.'
      ).matched,
      true
    );

    assert.equal(
      matchSpokenVocabularyWord(
        'take turns',
        'Our group takes turns during lab discussions.'
      ).matched,
      true
    );

    // Partial word overlap should NOT falsely match a phrase
    assert.equal(
      matchSpokenVocabularyWord('take turns', 'We undertake turns quickly.')
        .matched,
      false
    );
  });

  it('accepts minor inflections (-s/-es, -ed, -ing, -ies/-ied) for words >= 4 chars', () => {
    assert.equal(
      matchSpokenVocabularyWord('collaborate', 'Our team collaborated yesterday.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('collaborate', 'We are collaborating right now.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('courtyard', 'The fort has two large courtyards.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('verify', 'She verified the headline first.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('clarify', 'He clarifies each step slowly.')
        .matched,
      true
    );
    // Already-inflected target word matching base/gerund spoken form
    assert.equal(
      matchSpokenVocabularyWord('preserved', 'We must preserve our history.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('preserved', 'Preserving the old walls matters.')
        .matched,
      true
    );
  });

  it('applies gentle 1-character Levenshtein tolerance only on single words >= 5 chars', () => {
    assert.equal(
      matchSpokenVocabularyWord('magnificent', 'That view was magnifisent.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('etiquette', 'Good digital etiquete matters.')
        .matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('architectural', 'architectual details').matched,
      true
    );
    assert.equal(
      matchSpokenVocabularyWord('courtyard', 'cortyard').matched,
      true
    );

    // Edit distance >= 2 must be rejected
    assert.equal(
      matchSpokenVocabularyWord('verify', 'very').matched,
      false
    );
    assert.equal(
      matchSpokenVocabularyWord('heritage', 'heros').matched,
      false
    );

    // Short words (< 5 chars) must NOT accept 1-char substitution
    assert.equal(
      matchSpokenVocabularyWord('word', 'work').matched,
      false
    );
  });

  it('strictly rejects empty, whitespace-only, punctuation-only, and wrong transcripts', () => {
    assert.deepEqual(matchSpokenVocabularyWord('heritage', ''), {
      matched: false,
      normalizedTranscript: '',
    });
    assert.deepEqual(matchSpokenVocabularyWord('heritage', '   \n\t  '), {
      matched: false,
      normalizedTranscript: '',
    });
    assert.deepEqual(matchSpokenVocabularyWord('heritage', '... !!! ???'), {
      matched: false,
      normalizedTranscript: '',
    });

    // Wrong words & unrelated substrings must be rejected
    assert.equal(
      matchSpokenVocabularyWord('heritage', 'hospital').matched,
      false
    );
    assert.equal(
      matchSpokenVocabularyWord('sequence', 'contrast').matched,
      false
    );
    assert.equal(
      matchSpokenVocabularyWord('art', 'cart').matched,
      false
    );
  });
});

describe('Milestone 5 Fresh Practice Drill Zod Schemas', () => {
  it('validates practiceDrillRequestSchema and normalizes unified proficiency stages', () => {
    const validLower = practiceDrillRequestSchema.safeParse({
      unitId: 'u4',
      unitTitle: 'Telling Stories About Heritage & Places',
      stage: 'intermediate',
      focusSkills: 'Speaking, Storytelling & Descriptive Writing',
      mode: 'grammar',
    });
    assert.equal(validLower.success, true);
    if (validLower.success) {
      assert.equal(validLower.data.stage, 'intermediate');
    }

    const validTitleCase = practiceDrillRequestSchema.safeParse({
      unitId: 'u1',
      unitTitle: 'Everyday School & Teamwork',
      stage: 'Foundation',
      focusSkills: 'Speaking & Listening',
      mode: 'writing',
    });
    assert.equal(validTitleCase.success, true);
    if (validTitleCase.success) {
      assert.equal(validTitleCase.data.stage, 'foundation');
    }

    // Invalid stage or mode must fail
    assert.equal(
      practiceDrillRequestSchema.safeParse({
        unitId: 'u4',
        unitTitle: 'Heritage & Places',
        stage: 'beginner',
        focusSkills: 'Speaking',
        mode: 'grammar',
      }).success,
      false
    );
    assert.equal(
      practiceDrillRequestSchema.safeParse({
        unitId: 'u4',
        unitTitle: 'Heritage & Places',
        stage: 'intermediate',
        focusSkills: 'Speaking',
        mode: 'listening',
      }).success,
      false
    );
  });

  it('validates practiceGrammarDrillResponseSchema (5 questions) and enforces ans membership in opts', () => {
    const validGrammarPayload = {
      questions: [
        {
          id: 'fresh-q1',
          prompt: '1. Yesterday our class ______ Lahore Fort together.',
          opts: ['visited', 'visit', 'visiting', 'will visited'],
          ans: 'visited',
          explanation: 'Use past simple "visited" after "Yesterday".',
        },
        {
          id: 'fresh-q2',
          prompt: '2. She spoke calmly ______ everyone understood.',
          opts: ['so that', 'although', 'unless', 'during'],
          ans: 'so that',
          explanation: '"So that" clearly links an action to its purpose.',
        },
        {
          id: 'fresh-q3',
          prompt: '3. Which sentence uses articles accurately?',
          opts: [
            'We saw an old inscription above the main gate.',
            'We saw a old inscription above main gate.',
            'We saw old inscription above the main gate.',
            'We saw an old inscription above a whole fort.',
          ],
          ans: 'We saw an old inscription above the main gate.',
          explanation: 'Use "an" before a vowel sound and "the" for a specific gate.',
        },
        {
          id: 'fresh-q4',
          prompt: '4. Our guide ______ us how the courtyard stayed cool.',
          opts: ['told', 'telled', 'telling', 'have tell'],
          ans: 'told',
          explanation: 'Use the irregular past simple verb "told".',
        },
        {
          id: 'fresh-q5',
          prompt: '5. Choose the clearest polite request for group work:',
          opts: [
            'Could you share your diagram with our table?',
            'Give diagram to our table now.',
            'You sharing diagram with our table.',
            'How you giving diagram right now?',
          ],
          ans: 'Could you share your diagram with our table?',
          explanation: '"Could you share..." is polite and grammatically complete.',
        },
      ],
    };

    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse(validGrammarPayload).success,
      true
    );

    // Must fail if `ans` does not match any option in `opts`
    const mismatchedAnsPayload = {
      questions: [
        {
          ...validGrammarPayload.questions[0],
          ans: 'have visited',
        },
        ...validGrammarPayload.questions.slice(1),
      ],
    };
    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse(mismatchedAnsPayload).success,
      false
    );

    // Must fail if opts does not have exactly 4 distinct options
    const threeOptsPayload = {
      questions: [
        {
          ...validGrammarPayload.questions[0],
          opts: ['visited', 'visit', 'visiting'],
        },
        ...validGrammarPayload.questions.slice(1),
      ],
    };
    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse(threeOptsPayload).success,
      false
    );

    const duplicateOptsPayload = {
      questions: [
        {
          ...validGrammarPayload.questions[0],
          opts: ['visited', 'visited', 'visit', 'visiting'],
        },
        ...validGrammarPayload.questions.slice(1),
      ],
    };
    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse(duplicateOptsPayload).success,
      false
    );

    // Must fail if questions length !== 5
    assert.equal(
      practiceGrammarDrillResponseSchema.safeParse({
        questions: validGrammarPayload.questions.slice(0, 3),
      }).success,
      false
    );
  });

  it('validates practiceWritingDrillResponseSchema and enforces 4-6 rubricKeywords', () => {
    const validWritingPayload = {
      prompt:
        'Write 40–120 words describing a memorable school visit to a historical place in your city.',
      placeholder:
        'Example: Last month our class visited the old courtyard...',
      rubricKeywords: ['heritage', 'courtyard', 'preserved', 'visited', 'magnificent'],
      sampleTip:
        'Open with when and where you went, then include two vivid sensory details in past tense.',
    };

    assert.equal(
      practiceWritingDrillResponseSchema.safeParse(validWritingPayload).success,
      true
    );

    // Fewer than 4 keywords must fail
    assert.equal(
      practiceWritingDrillResponseSchema.safeParse({
        ...validWritingPayload,
        rubricKeywords: ['heritage', 'courtyard', 'visited'],
      }).success,
      false
    );

    // More than 6 keywords must fail
    assert.equal(
      practiceWritingDrillResponseSchema.safeParse({
        ...validWritingPayload,
        rubricKeywords: ['one', 'two', 'three', 'four', 'five', 'six', 'seven'],
      }).success,
      false
    );
  });
});
