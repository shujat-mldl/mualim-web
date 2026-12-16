import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  evaluateWrittenSlipFix,
  formatSlipCardPrompt,
  isUrduHintSafeForNoSpoilers,
  normalizeForSlipComparison,
} from '../src/lib/curriculum/slip-feedback.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

interface RawUnitFile {
  id: string;
  lessons: Array<{
    id: string;
    content: {
      scenario?: {
        setting: string;
        role: string;
        goal: string;
      };
      spotTheSlip?: {
        prompt: string;
        slipSentence: string;
        correctedSentence: string;
        why: string;
      };
      l1Traps?: Array<{
        commonSlip: string;
        naturalEnglish: string;
        explanation: string;
        urduHint?: string;
      }>;
    };
  }>;
}

describe('Whole-Sentence Slip Feedback Engine & Zero-Spoiler Diagnostics', () => {
  it('rejects 1-3 word partial fragments as incomplete_sentence without leaking the answer', () => {
    const res1 = evaluateWrittenSlipFix({
      slipSentence: 'The gate was build in 1673 and the walls preserved well.',
      correctedSentence:
        'The gate was built in 1673 and the walls were preserved well.',
      studentInput: 'built',
      prompt:
        'Find the unnatural phrasing and replace it with the correct past-tense or passive form:',
      explanation:
        '"Build" needs the past-participle "built" and "preserved" requires the passive auxiliary "were" to match the subject.',
    });

    assert.equal(res1.isCorrect, false);
    assert.equal(res1.verdict, 'incomplete_sentence');
    assert.equal(res1.studentWordCount, 1);
    assert.ok(res1.diagnosticClues.length >= 2);
    assert.equal(
      [res1.headline, res1.summary, ...res1.diagnosticClues]
        .join(' ')
        .toLowerCase()
        .includes(
          'the gate was built in 1673 and the walls were preserved well.'
        ),
      false
    );

    const res3 = evaluateWrittenSlipFix({
      slipSentence: 'Let us discuss about the solar project together.',
      correctedSentence: 'Let us discuss the solar project together.',
      studentInput: 'discuss the project',
    });

    assert.equal(res3.isCorrect, false);
    assert.equal(res3.verdict, 'incomplete_sentence');
    assert.equal(res3.studentWordCount, 3);
  });

  it('rejects unchanged slips as unchanged_slip and flags slip tokens & missing-word markers', () => {
    const res = evaluateWrittenSlipFix({
      slipSentence: 'The gate was build in 1673 and the walls preserved well.',
      correctedSentence:
        'The gate was built in 1673 and the walls were preserved well.',
      studentInput: 'The gate was build in 1673 and the walls preserved well.',
      prompt:
        'Find the unnatural phrasing and replace it with the correct past-tense or passive form:',
      explanation:
        '"Build" needs the past-participle "built" and "preserved" requires the passive auxiliary "were" to match the subject.',
    });

    assert.equal(res.isCorrect, false);
    assert.equal(res.verdict, 'unchanged_slip');
    const flaggedTexts = res.studentTokens
      .filter((t) => t.status === 'flagged')
      .map((t) => t.text);
    assert.ok(flaggedTexts.includes('build'));
    assert.ok(
      res.studentTokens.some((t) => t.text === 'walls' && t.missingAfter === true),
      'Must mark missingAfter right after "walls" for missing auxiliary'
    );
    assert.ok(
      res.diagnosticClues.some((clue) => clue.includes('▴')),
      'Must include missing-word diagnostic clue'
    );
  });

  it('rejects partially edited sentences that retain a slip as slip_retained', () => {
    // 1. "more healthier" retained
    const doubleComp = evaluateWrittenSlipFix({
      slipSentence:
        'You are taking too much sugar every break; lemon water is more healthier than fizzy drinks!',
      correctedSentence:
        'Lemon water is much healthier and more refreshing than fizzy drinks — cutting down on sugary drinks helps keep energy steady in the long run.',
      studentInput:
        'Lemon water is more healthier and more refreshing than fizzy drinks — cutting down on sugary drinks helps keep energy steady in the long run.',
    });
    assert.equal(doubleComp.isCorrect, false);
    assert.equal(doubleComp.verdict, 'slip_retained');

    // 2. "discuss about" retained
    const discussAbout = evaluateWrittenSlipFix({
      slipSentence: 'Let us discuss about the solar project together.',
      correctedSentence: 'Let us discuss the solar project together.',
      studentInput: 'We can discuss about the solar project together.',
    });
    assert.equal(discussAbout.isCorrect, false);
    assert.equal(discussAbout.verdict, 'slip_retained');
    assert.ok(
      discussAbout.studentTokens.some(
        (t) => t.text === 'about' && t.status === 'flagged'
      )
    );

    // 3. "was build" retained while second hunk is fixed
    const wasBuild = evaluateWrittenSlipFix({
      slipSentence: 'The gate was build in 1673 and the walls preserved well.',
      correctedSentence:
        'The gate was built in 1673 and the walls were preserved well.',
      studentInput:
        'The gate was build in 1673 and the walls were preserved well.',
    });
    assert.equal(wasBuild.isCorrect, false);
    assert.equal(wasBuild.verdict, 'slip_retained');
    assert.ok(
      wasBuild.studentTokens.some(
        (t) => t.text === 'build' && t.status === 'flagged'
      )
    );

    // 4. Missing "to" after "listen"
    const missingTo = evaluateWrittenSlipFix({
      slipSentence: 'I agree with Ali, so please listen my point instead.',
      correctedSentence:
        'I agree with Ali, so please listen to my point instead.',
      studentInput: 'I agree with Ali, so kindly listen my point instead.',
    });
    assert.equal(missingTo.isCorrect, false);
    assert.equal(missingTo.verdict, 'slip_retained');
    assert.ok(
      missingTo.studentTokens.some(
        (t) => t.text === 'listen' && t.missingAfter === true
      )
    );

    // 5. Missing "were" before "preserved" while first hunk is fixed
    const missingWere = evaluateWrittenSlipFix({
      slipSentence: 'The gate was build in 1673 and the walls preserved well.',
      correctedSentence:
        'The gate was built in 1673 and the walls were preserved well.',
      studentInput:
        'The gate was built in 1673 and the walls preserved well.',
    });
    assert.equal(missingWere.isCorrect, false);
    assert.equal(missingWere.verdict, 'slip_retained');
    assert.ok(
      missingWere.studentTokens.some(
        (t) => t.text === 'walls' && t.missingAfter === true
      )
    );
  });

  it('accepts clean whole-sentence fixes and contraction, UK/US spelling, and number equivalents', () => {
    const exactFix = evaluateWrittenSlipFix({
      slipSentence: 'The gate was build in 1673 and the walls preserved well.',
      correctedSentence:
        'The gate was built in 1673 and the walls were preserved well.',
      studentInput:
        'The gate was built in 1673 and the walls were preserved well.',
    });
    assert.equal(exactFix.isCorrect, true);
    assert.equal(exactFix.verdict, 'correct');
    assert.deepEqual(exactFix.diagnosticClues, []);

    const contractionLets = evaluateWrittenSlipFix({
      slipSentence: 'Let us discuss about the solar project together.',
      correctedSentence: 'Let us discuss the solar project together.',
      studentInput: "Let's discuss the solar project together.",
    });
    assert.equal(contractionLets.isCorrect, true);
    assert.equal(contractionLets.verdict, 'correct');

    const contractionDont = evaluateWrittenSlipFix({
      slipSentence: 'I am not understanding the concept.',
      correctedSentence: 'I do not understand the concept.',
      studentInput: "I don't understand the concept.",
    });
    assert.equal(contractionDont.isCorrect, true);
    assert.equal(contractionDont.verdict, 'correct');

    const ukUsAndNumbers = evaluateWrittenSlipFix({
      slipSentence:
        'Our neighbour organised a colourful programme four hundred years back.',
      correctedSentence:
        'Our neighbor organized a colorful program four hundred years ago.',
      studentInput:
        'Our neighbour organised a colourful programme 400 years ago.',
    });
    assert.equal(ukUsAndNumbers.isCorrect, true);
    assert.equal(ukUsAndNumbers.verdict, 'correct');

    assert.equal(
      normalizeForSlipComparison("Let's organise colourful programmes!"),
      'let us organize colorful programs'
    );
    assert.equal(
      formatSlipCardPrompt(
        'Spot two common slips, then reveal the natural English version:'
      ),
      'Spot two common slips, then rewrite the whole sentence naturally:'
    );
  });

  it('isUrduHintSafeForNoSpoilers blocks Urdu hints containing English replacement words and permits slip-only hints', () => {
    assert.equal(
      isUrduHintSafeForNoSpoilers(
        'اردو میں "مجھے یہ قدم بتائیں" کہتے ہیں، لیکن انگریزی میں "explain" کے بعد "to me" آتا ہے۔',
        'Explain me this step',
        'Explain this step to me'
      ),
      false
    );
    assert.equal(
      isUrduHintSafeForNoSpoilers(
        'اردو میں ہم "کے بارے میں بات کرنا" کہتے ہیں، لیکن انگریزی میں discuss کے ساتھ about نہیں لگتا۔',
        'Let us discuss about the solar project together.',
        'Let us discuss the solar project together.'
      ),
      true
    );
  });

  it('EXHAUSTIVE 504-CARD CORPUS PROOF: validates all 24 units / 168 lessons (504 slip cards), 0% answer leakage, and city-neutral school settings', () => {
    let totalCards = 0;
    let totalLessons = 0;

    const cityRegex =
      /\b(Lahore|Karachi|Islamabad|Rawalpindi|Peshawar|Quetta|Multan|Faisalabad|Sialkot|Hyderabad|Gujranwala|Bahawalpur|Sargodha|Sukkur|Abbottabad|Mardan|Swat|Gilgit|Skardu|Gwadar|Chitral)\b/i;
    const heritageVenueAllowRegex =
      /(Lahore Fort|Badshahi Mosque|Rohtas Fort|Mohenjo-daro|Taxila|Multan Blue-Pottery|Walled City)/i;

    for (let unitIdx = 1; unitIdx <= 24; unitIdx++) {
      const unit = JSON.parse(
        readRepoFile(`curriculum/units/u${unitIdx}.json`)
      ) as RawUnitFile;

      assert.equal(unit.lessons.length, 7, `u${unitIdx}.json must have 7 lessons`);

      for (const lesson of unit.lessons) {
        totalLessons += 1;

        // City-neutral generic school/campus/lab scenario setting assertion
        const setting = lesson.content.scenario?.setting ?? '';
        if (cityRegex.test(setting)) {
          assert.match(
            setting,
            heritageVenueAllowRegex,
            `${lesson.id} setting "${setting}" must not pin a generic school room/lab/club/courtyard to a city`
          );
        }

        const spot = lesson.content.spotTheSlip;
        assert.ok(spot, `${lesson.id} must define spotTheSlip`);

        const cards: Array<{
          label: string;
          slip: string;
          fix: string;
          prompt?: string;
          explanation: string;
        }> = [
          {
            label: `${lesson.id}:spotTheSlip`,
            slip: spot.slipSentence,
            fix: spot.correctedSentence,
            prompt: spot.prompt,
            explanation: spot.why,
          },
        ];

        const traps = lesson.content.l1Traps ?? [];
        assert.equal(traps.length, 2, `${lesson.id} must have 2 speaking slip traps`);

        traps.forEach((trap, idx) => {
          cards.push({
            label: `${lesson.id}:trap[${idx}]`,
            slip: trap.commonSlip,
            fix: trap.naturalEnglish,
            explanation: trap.explanation,
          });
        });

        for (const card of cards) {
          totalCards += 1;
          const fixWordCount = card.fix
            .trim()
            .split(/\s+/)
            .filter(Boolean).length;
          assert.ok(
            fixWordCount >= 5,
            `${card.label} target sentence must be a complete sentence (>= 5 words, got ${fixWordCount}: "${card.fix}")`
          );

          // 1. Exact corrected sentence passes
          const passRes = evaluateWrittenSlipFix({
            slipSentence: card.slip,
            correctedSentence: card.fix,
            studentInput: card.fix,
            prompt: card.prompt,
            explanation: card.explanation,
          });
          assert.equal(
            passRes.isCorrect,
            true,
            `${card.label} corrected sentence must pass`
          );
          assert.equal(passRes.verdict, 'correct');

          // 2. Unchanged slip fails & leaks ZERO answer
          const unchangedRes = evaluateWrittenSlipFix({
            slipSentence: card.slip,
            correctedSentence: card.fix,
            studentInput: card.slip,
            prompt: card.prompt,
            explanation: card.explanation,
          });
          assert.equal(
            unchangedRes.isCorrect,
            false,
            `${card.label} unchanged slip must fail`
          );

          // 3. 2-word fragment fails & leaks ZERO answer
          const twoWordFragment = card.fix.trim().split(/\s+/).slice(0, 2).join(' ');
          const fragmentRes = evaluateWrittenSlipFix({
            slipSentence: card.slip,
            correctedSentence: card.fix,
            studentInput: twoWordFragment,
            prompt: card.prompt,
            explanation: card.explanation,
          });
          assert.equal(
            fragmentRes.isCorrect,
            false,
            `${card.label} 2-word fragment must fail`
          );

          const lowerFix = card.fix.trim().toLowerCase();
          for (const failed of [unchangedRes, fragmentRes]) {
            const surfaces = [
              failed.headline,
              failed.summary,
              ...failed.diagnosticClues,
            ];
            for (const line of surfaces) {
              assert.equal(
                line.toLowerCase().includes(lowerFix),
                false,
                `${card.label} leaked correctedSentence inside failed feedback: "${line}"`
              );
            }
          }
        }
      }
    }

    assert.equal(totalLessons, 168);
    assert.equal(totalCards, 504);
  });

  it('enforces zero Cobalt, zero corpus imports in slip-feedback.ts, WAI-ARIA <Modal usage, and mobile-safe 16px input hygiene', () => {
    const engineSource = readRepoFile('src/lib/curriculum/slip-feedback.ts');
    const cardSource = readRepoFile(
      'src/components/features/lesson/SpotTheSlipCard.tsx'
    );
    const modalSource = readRepoFile(
      'src/components/features/lesson/SlipFeedbackModal.tsx'
    );
    const cssSource = readRepoFile('src/app/globals.css');

    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;

    for (const [name, src] of [
      ['slip-feedback.ts', engineSource],
      ['SpotTheSlipCard.tsx', cardSource],
      ['SlipFeedbackModal.tsx', modalSource],
    ] as const) {
      assert.doesNotMatch(
        src,
        cobaltRegex,
        `${name} must contain ZERO Cobalt tokens or strings`
      );
    }

    assert.doesNotMatch(
      engineSource,
      /generated-units|fallback-data|from\s+['"]@\//,
      'slip-feedback.ts must remain a pure zero-corpus module with zero @/ imports'
    );

    assert.match(
      modalSource,
      /<Modal\b/,
      'SlipFeedbackModal.tsx must mount the shared WAI-ARIA <Modal> primitive'
    );
    assert.match(
      modalSource,
      /isUrduHintSafeForNoSpoilers/,
      'SlipFeedbackModal.tsx must guard Urdu hints against Latin answer leakage'
    );
    assert.match(
      cardSource,
      /<SlipFeedbackModal\b/,
      'SpotTheSlipCard.tsx must wire <SlipFeedbackModal /> for incorrect attempts'
    );
    assert.match(
      cardSource,
      /<InlineListenRepeatRow\b/,
      'SpotTheSlipCard.tsx must wire <InlineListenRepeatRow /> inline once solved'
    );
    assert.match(
      cssSource,
      /\.slip-rewrite-input\s*\{[^}]*font-size:\s*16px;/,
      '.slip-rewrite-input must enforce 16px font-size to prevent iOS Safari focus zoom'
    );
  });
});
