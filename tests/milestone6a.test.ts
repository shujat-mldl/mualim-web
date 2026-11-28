import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { FALLBACK_CURRICULUM_UNITS } from '../src/lib/curriculum/fallback-data.ts';
import { lessonContentSchema } from '../src/lib/curriculum/schemas.ts';

const FORBIDDEN_TERMS_REGEX = /\b(NCP|IGCSE|CEFR|Grade\s*9|Grade\s*10|Matric)\b/i;

const minimalLegacyPayload = {
  whatToDo: 'Practice giving a calm opinion with two reasons.',
  whyMatters: 'Structured opinions are easier for listeners to follow.',
  urduIntro: 'اس سبق میں آپ دلائل کے ساتھ رائے بیان کرنا سیکھیں گے۔',
  conceptTitle: 'State Your View + Give Two Reasons',
  conceptLead: 'Use clear signposts when presenting your view:',
  urduConcept: 'اپنی رائے کے ساتھ واضح دلائل دیں۔',
  badExample: '"This is bad."',
  goodExample: '"I disagree because of two clear reasons."',
  examples: [
    {
      sentence: 'First, check whether the article comes from a credible source.',
      tip: 'Use "First" to organize your point.',
    },
  ],
  speakPrompt: 'Explain your view in 2–3 clear sentences.',
  speakStarter: '"In my view, ______ because ______."',
  grammarQs: [
    {
      id: 'q1',
      prompt: '1. Choose the accurate verb:',
      opts: ['verify', 'verifying', 'verified'],
      ans: 'verify',
    },
  ],
  writingPrompt: 'Write 40–100 words explaining your view.',
  writingPlaceholder: 'Example: In my view...',
  writingSample:
    'In my view, we should always verify online headlines before forwarding them to classmates.',
  rubricKeywords: ['verify', 'credible'],
};

describe('Milestone 6A Backwards-Compatible LessonContent Schema', () => {
  it('accepts legacy minimal lesson payloads and every seeded fallback lesson cleanly', () => {
    const legacyResult = lessonContentSchema.safeParse(minimalLegacyPayload);
    assert.equal(legacyResult.success, true);

    let totalLessonsChecked = 0;
    for (const unit of FALLBACK_CURRICULUM_UNITS) {
      for (const lesson of unit.lessons) {
        totalLessonsChecked += 1;
        const parsed = lessonContentSchema.safeParse(lesson.content);
        assert.equal(
          parsed.success,
          true,
          `Fallback lesson ${lesson.id} should pass lessonContentSchema`
        );
      }
    }
    assert.ok(totalLessonsChecked >= 10);
  });

  it('catches malformed rich Milestone 6A fields cleanly via Zod', () => {
    // Empty modelDialogue speaker
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        modelDialogue: [
          { speaker: '   ', line: 'Hello there!' },
          { speaker: 'Bilal', line: 'Hi!' },
        ],
      }).success,
      false
    );

    // Empty modelDialogue line
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        modelDialogue: [
          { speaker: 'Ayesha', line: '' },
          { speaker: 'Bilal', line: 'Hi!' },
        ],
      }).success,
      false
    );

    // Fewer than 2 dialogue turns
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        modelDialogue: [{ speaker: 'Ayesha', line: 'Only one line.' }],
      }).success,
      false
    );

    // Invalid grammar question category
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        grammarQs: [
          {
            ...minimalLegacyPayload.grammarQs[0],
            category: 'invalid_category',
          },
        ],
      }).success,
      false
    );

    // Empty scenario field
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        scenario: {
          setting: 'Computer Lab',
          role: '',
          goal: 'Practice speaking',
        },
      }).success,
      false
    );

    // Empty writingChecklist item
    assert.equal(
      lessonContentSchema.safeParse({
        ...minimalLegacyPayload,
        writingChecklist: ['Check verb tenses', '   '],
      }).success,
      false
    );
  });

  it('validates enriched flagship lesson u1-l1 in fallback-data.ts and supabase/seed.sql with zero forbidden terms', () => {
    const unit1 = FALLBACK_CURRICULUM_UNITS.find((u) => u.id === 'u1');
    const u1l1 = unit1?.lessons.find((l) => l.id === 'u1-l1');
    assert.ok(u1l1, 'Expected flagship lesson u1-l1 in fallback-data.ts');

    const parsedFallback = lessonContentSchema.safeParse(u1l1.content);
    assert.equal(parsedFallback.success, true);

    assert.ok(u1l1.content.scenario);
    assert.ok(u1l1.content.spotTheSlip);
    assert.equal(u1l1.content.keyRules?.length, 3);
    assert.equal(u1l1.content.l1Traps?.length, 2);
    assert.equal(u1l1.content.modelDialogue?.length, 5);
    assert.equal(u1l1.content.pronunciationFocus?.length, 3);
    assert.equal(u1l1.content.shadowLines?.length, 2);
    assert.equal(u1l1.content.speakingFrame?.length, 3);
    assert.equal(u1l1.content.grammarQs.length, 5);
    assert.equal(u1l1.content.writingChecklist?.length, 3);

    for (const q of u1l1.content.grammarQs) {
      assert.ok(
        q.explanation && q.explanation.trim().length > 0,
        `Question ${q.id} must include an explanation`
      );
      assert.ok(
        q.opts.includes(q.ans),
        `Question ${q.id} answer must exist in opts`
      );
    }

    const serializedFallback = JSON.stringify(u1l1.content);
    assert.equal(
      FORBIDDEN_TERMS_REGEX.test(serializedFallback),
      false,
      'Flagship lesson u1-l1 must not contain forbidden exam-board or grade strings'
    );

    // Verify u1-l1 JSONB payload in supabase/seed.sql parses identically
    const seedSql = readFileSync(
      new URL('../supabase/seed.sql', import.meta.url),
      'utf8'
    );
    const seedMatch = seedSql.match(
      /'u1-l1',\s*'u1',\s*1,\s*'Listening & Repeating Key Ideas',\s*'standard',\s*12,\s*7,\s*'([\s\S]*?)'::jsonb/
    );
    assert.ok(seedMatch?.[1], 'Expected u1-l1 JSONB payload in supabase/seed.sql');

    const unescapedJson = seedMatch[1].replace(/''/g, "'");
    const parsedSeedRaw: unknown = JSON.parse(unescapedJson);
    const parsedSeed = lessonContentSchema.safeParse(parsedSeedRaw);
    assert.equal(parsedSeed.success, true);
    if (parsedSeed.success && parsedFallback.success) {
      assert.deepEqual(parsedSeed.data, parsedFallback.data);
    }
  });
});
