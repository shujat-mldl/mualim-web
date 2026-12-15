import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { loadAndValidateAuthoredUnits } from '../curriculum/load-units.ts';
import { GROQ_MODELS, withGroqLlmFailover } from '../src/lib/groq/client.ts';
import { ORPHEUS_TTS_VOICES, ttsRequestSchema } from '../src/lib/groq/schemas.ts';
import { computeNextStreak } from '../src/lib/progress/streak.ts';
import {
  concatenatePcmWavBuffers,
  DEFAULT_COACH_VOICE,
  formatChunkForOrpheusPrompt,
  inferSpeakerGender,
  normalizeTextForNaturalSpeech,
  ORPHEUS_MAX_INPUT_CHARS,
  resolveDialogueVoicesForTurns,
  splitTextIntoOrpheusChunks,
} from '../src/lib/speech/normalize-tts.ts';

describe('Milestone 7A — Groq LLM Automatic Failover', () => {
  it('succeeds on the primary model without invoking fallback', async () => {
    const calledModels: string[] = [];

    const outcome = await withGroqLlmFailover(
      '/api/speaking/turn',
      async (model) => {
        calledModels.push(model);
        return { ok: true, model };
      },
      2_000
    );

    assert.equal(outcome.usedFallback, false);
    assert.equal(outcome.modelUsed, GROQ_MODELS.llm);
    assert.deepEqual(outcome.result, { ok: true, model: GROQ_MODELS.llm });
    assert.deepEqual(calledModels, [GROQ_MODELS.llm]);
  });

  it('fails over automatically to openai/gpt-oss-20b on 429 rate limit errors', async () => {
    const calledModels: string[] = [];
    const warnings: unknown[][] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };

    try {
      const outcome = await withGroqLlmFailover(
        '/api/speaking/feedback',
        async (model) => {
          calledModels.push(model);
          if (model === GROQ_MODELS.llm) {
            const err = Object.assign(new Error('Rate limit exceeded (TPM)'), {
              status: 429,
            });
            throw err;
          }
          return { recovered: true, model };
        },
        2_000
      );

      assert.equal(outcome.usedFallback, true);
      assert.equal(outcome.modelUsed, GROQ_MODELS.llmFallback);
      assert.equal(outcome.modelUsed, 'openai/gpt-oss-20b');
      assert.deepEqual(outcome.result, {
        recovered: true,
        model: 'openai/gpt-oss-20b',
      });
      assert.ok(calledModels.includes(GROQ_MODELS.llm));
      assert.ok(calledModels.includes('openai/gpt-oss-20b'));
      assert.equal(warnings.length, 1);
      assert.equal(warnings[0]?.[0], '[groq-llm-failover]');
      assert.deepEqual(warnings[0]?.[1], {
        route: '/api/speaking/feedback',
        primaryModel: GROQ_MODELS.llm,
        fallbackModel: 'openai/gpt-oss-20b',
        status: 429,
      });
    } finally {
      console.warn = originalWarn;
    }
  });

  it('does NOT fail over on 400 client errors', async () => {
    const calledModels: string[] = [];
    const warnings: unknown[][] = [];
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      warnings.push(args);
    };

    try {
      await assert.rejects(
        () =>
          withGroqLlmFailover(
            '/api/writing/evaluate',
            async (model) => {
              calledModels.push(model);
              const err = Object.assign(new Error('Bad Request: invalid schema'), {
                status: 400,
              });
              throw err;
            },
            2_000
          ),
        (err: unknown) => {
          assert.ok(err instanceof Error);
          assert.equal((err as { status?: number }).status, 400);
          return true;
        }
      );

      assert.deepEqual(calledModels, [GROQ_MODELS.llm]);
      assert.equal(warnings.length, 0);
    } finally {
      console.warn = originalWarn;
    }
  });
});

describe('Milestone 7A — PKT Daily Streak Computation', () => {
  it('starts a new streak at 1 on first activity', () => {
    assert.deepEqual(computeNextStreak(null, '2026-11-29', 0), {
      nextStreak: 1,
      changed: true,
    });
  });

  it('keeps streak idempotent on the same PKT calendar day', () => {
    assert.deepEqual(computeNextStreak('2026-11-29', '2026-11-29', 5), {
      nextStreak: 5,
      changed: false,
    });
    assert.deepEqual(computeNextStreak('2026-11-29', '2026-11-29', 0), {
      nextStreak: 1,
      changed: false,
    });
  });

  it('increments streak by 1 on consecutive PKT days including month/year rollover', () => {
    assert.deepEqual(computeNextStreak('2026-11-28', '2026-11-29', 3), {
      nextStreak: 4,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2026-12-31', '2027-01-01', 9), {
      nextStreak: 10,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2028-02-28', '2028-02-29', 2), {
      nextStreak: 3,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2028-02-29', '2028-03-01', 3), {
      nextStreak: 4,
      changed: true,
    });
  });

  it('resets streak to 1 after a multi-day gap (>= 2 days)', () => {
    assert.deepEqual(computeNextStreak('2026-11-26', '2026-11-29', 8), {
      nextStreak: 1,
      changed: true,
    });
    assert.deepEqual(computeNextStreak('2026-12-30', '2027-01-01', 4), {
      nextStreak: 1,
      changed: true,
    });
  });
});

describe('Milestone 7A — Orpheus TTS Request Schema', () => {
  it('validates allowed text and defaults voice to troy', () => {
    const parsed = ttsRequestSchema.safeParse({
      text: '  Hello! Let us practice speaking clearly today.  ',
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(
        parsed.data.text,
        'Hello! Let us practice speaking clearly today.'
      );
      assert.equal(parsed.data.voice, 'troy');
      assert.equal(parsed.data.voice, DEFAULT_COACH_VOICE);
    }
  });

  it('accepts every supported Orpheus voice', () => {
    for (const voice of ORPHEUS_TTS_VOICES) {
      const parsed = ttsRequestSchema.safeParse({
        text: 'Welcome to Mualim Speaking Studio.',
        voice,
      });
      assert.equal(parsed.success, true);
      if (parsed.success) {
        assert.equal(parsed.data.voice, voice);
      }
    }
  });

  it('rejects empty text, >600-char payloads, and invalid voices', () => {
    assert.equal(ttsRequestSchema.safeParse({ text: '' }).success, false);
    assert.equal(ttsRequestSchema.safeParse({ text: '    ' }).success, false);
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'a'.repeat(601) }).success,
      false
    );
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'a'.repeat(600) }).success,
      true
    );
    assert.equal(
      ttsRequestSchema.safeParse({ text: 'Hello', voice: 'unknown-voice' })
        .success,
      false
    );
  });
});

function buildSyntheticPcmWav(
  samples: readonly number[],
  options?: { sampleRate?: number; listChunkPayloadBytes?: number }
): ArrayBuffer {
  const sampleRate = options?.sampleRate ?? 24_000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataBytes = samples.length * 2;
  const listPayloadLen = options?.listChunkPayloadBytes ?? 0;
  const listSectionBytes = listPayloadLen > 0 ? 8 + listPayloadLen : 0;
  const totalBytes = 12 + 24 + listSectionBytes + 8 + dataBytes;

  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);
  const writeFourCC = (offset: number, fourCC: string) => {
    for (let i = 0; i < 4; i += 1) {
      view.setUint8(offset + i, fourCC.charCodeAt(i));
    }
  };

  writeFourCC(0, 'RIFF');
  view.setUint32(4, totalBytes - 8, true);
  writeFourCC(8, 'WAVE');

  writeFourCC(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  let cursor = 36;
  if (listPayloadLen > 0) {
    writeFourCC(cursor, 'LIST');
    view.setUint32(cursor + 4, listPayloadLen, true);
    for (let i = 0; i < listPayloadLen; i += 1) {
      view.setUint8(cursor + 8 + i, 0x41 + (i % 26));
    }
    cursor += 8 + listPayloadLen;
  }

  writeFourCC(cursor, 'data');
  view.setUint32(cursor + 4, dataBytes, true);
  cursor += 8;

  for (let i = 0; i < samples.length; i += 1) {
    view.setInt16(cursor + i * 2, samples[i]!, true);
  }

  return buffer;
}

describe('Phase 2 — Model Voice Upgrade: Natural Speech Normalization, Orpheus <=200-Char Chunking, RIFF WAV Stitching & Speaker Personas', () => {
  it('normalizes blanks, placeholders, ranges, arrows, and slash alternatives cleanly and idempotently', () => {
    const cases: Array<[string, RegExp | string]> = [
      ['Before presenting, let us ______ who will explain.', /\bblank\b/],
      ['Fill in ___ to complete the rule.', /\bblank\b/],
      ['Choose --- for the past tense verb.', /\bblank\b/],
      ['Complete [blank] with a polite modal.', /\bblank\b/],
      ['Welcome to ______!', 'Welcome to, blank!'],
      ['1. ______ we place recycling bins outside?', '1. Blank, we place recycling bins outside?'],
      ['Sincerely, [Your Name]', 'Sincerely, your name'],
      ['Welcome to [landmark]!', 'Welcome to the landmark!'],
      ['Write 40–120 words clearly.', 'Write 40 to 120 words clearly.'],
      ['Situation -> Action -> Result', 'Situation, then Action, then Result'],
      ['Turn left/right at the library.', 'Turn left or right at the library.'],
      ['I worked / volunteered last summer.', 'I worked or volunteered last summer.'],
    ];

    for (const [input, expected] of cases) {
      const normalized = normalizeTextForNaturalSpeech(input);
      if (typeof expected === 'string') {
        assert.equal(normalized, expected, `Unexpected normalization for: ${input}`);
      } else {
        assert.match(normalized, expected, `Expected ${expected} for: ${input}`);
      }

      assert.doesNotMatch(normalized, /_/, `Must strip underscores: ${normalized}`);
      assert.doesNotMatch(normalized, /---/, `Must strip triple hyphens: ${normalized}`);
      assert.doesNotMatch(normalized, /->|→/, `Must strip arrows: ${normalized}`);
      assert.doesNotMatch(normalized, /[[\]]/, `Must strip brackets: ${normalized}`);
      assert.equal(
        normalizeTextForNaturalSpeech(normalized),
        normalized,
        `Normalization must be idempotent for: ${input}`
      );
    }

    // Preserve single hyphens in compound words & numeric fractions
    assert.equal(
      normalizeTextForNaturalSpeech('Assalam-o-Alaikum! Score 4/5 in role-play.'),
      'Assalam-o-Alaikum! Score 4/5 in role-play.'
    );
  });

  it('audits all 24 units / 168 lessons so every spoken string chunks <=200 chars for Orpheus with zero raw blanks or arrows', () => {
    const unitsDir = resolve(import.meta.dirname, '..', 'curriculum', 'units');
    const loaded = loadAndValidateAuthoredUnits({ unitsDir, strictAll: true });
    assert.equal(loaded.units.length, 24);
    assert.equal(loaded.totalLessons, 168);

    // Single-word vocab remains crisp/untagged; 4+ word sentences get [friendly]
    assert.equal(formatChunkForOrpheusPrompt('collaborate'), 'collaborate');
    assert.equal(formatChunkForOrpheusPrompt('active listening'), 'active listening');
    assert.equal(
      formatChunkForOrpheusPrompt('Great job explaining your main point clearly.'),
      '[friendly] Great job explaining your main point clearly.'
    );

    let auditedStrings = 0;
    for (const unit of loaded.units) {
      for (const vocabItem of unit.vocab) {
        const normalized = normalizeTextForNaturalSpeech(vocabItem.ex);
        const chunks = splitTextIntoOrpheusChunks(normalized);
        assert.ok(chunks.length >= 1, `Expected >=1 chunk for ${unit.id} vocab ${vocabItem.word}`);
        for (const chunk of chunks) {
          const formatted = formatChunkForOrpheusPrompt(chunk);
          assert.ok(
            formatted.length <= ORPHEUS_MAX_INPUT_CHARS,
            `${unit.id} vocab ${vocabItem.word} exceeded 200 chars (${formatted.length})`
          );
          assert.doesNotMatch(formatted, /_{2,}|->|→/);
        }
        auditedStrings += 1;
      }

      for (const lesson of unit.lessons) {
        const c = lesson.content;
        const fields: string[] = [
          c.whatToDo,
          c.whyMatters,
          c.conceptLead,
          c.badExample,
          c.goodExample,
          c.speakPrompt,
          c.speakStarter,
          ...(c.modelDialogue ?? []).map((t) => t.line),
          ...(c.shadowLines ?? []),
          ...(c.speakingFrame ?? []),
        ];

        for (const raw of fields) {
          const normalized = normalizeTextForNaturalSpeech(raw);
          const chunks = splitTextIntoOrpheusChunks(normalized);
          assert.ok(
            chunks.length >= 1,
            `Expected >=1 chunk in ${lesson.id} for "${raw.slice(0, 40)}"`
          );
          for (const chunk of chunks) {
            const formatted = formatChunkForOrpheusPrompt(chunk);
            assert.ok(
              formatted.length <= ORPHEUS_MAX_INPUT_CHARS,
              `${lesson.id} chunk exceeded 200 chars (${formatted.length}): ${formatted}`
            );
            assert.doesNotMatch(
              formatted,
              /_{2,}|->|→/,
              `${lesson.id} leaked raw blank/arrow: ${formatted}`
            );
          }
          auditedStrings += 1;
        }
      }
    }

    assert.ok(auditedStrings > 2000, `Expected >2000 audited corpus strings, got ${auditedStrings}`);
  });

  it('concatenates RIFF/PCM WAV buffers dynamically (including LIST metadata subchunks) with 130ms breath silence', () => {
    const samples1 = [1200, -1200, 2400, -2400, 3600, -3600];
    const samples2 = [4800, -4800, 6000, -6000];
    const wav1 = buildSyntheticPcmWav(samples1, {
      sampleRate: 24_000,
      listChunkPayloadBytes: 20,
    });
    const wav2 = buildSyntheticPcmWav(samples2, { sampleRate: 24_000 });

    // Single-buffer pass-through returns identical buffer reference
    assert.equal(concatenatePcmWavBuffers([wav1], 130), wav1);

    const stitched = concatenatePcmWavBuffers([wav1, wav2], 130);
    const view = new DataView(stitched);

    const readFourCC = (offset: number) =>
      String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );

    assert.equal(readFourCC(0), 'RIFF');
    assert.equal(readFourCC(8), 'WAVE');
    assert.equal(readFourCC(12), 'fmt ');
    assert.equal(readFourCC(36), 'data');

    const pauseFrameCount = Math.round((24_000 * 130) / 1000);
    const silenceBytes = pauseFrameCount * 2;
    const data1Bytes = samples1.length * 2;
    const data2Bytes = samples2.length * 2;
    const expectedTotalBytes = 44 + data1Bytes + silenceBytes + data2Bytes;

    assert.equal(stitched.byteLength, expectedTotalBytes);
    assert.equal(view.getUint32(4, true), expectedTotalBytes - 8);
    assert.equal(view.getUint32(40, true), data1Bytes + silenceBytes + data2Bytes);

    // Exact PCM sample preservation before silence gap
    for (let i = 0; i < samples1.length; i += 1) {
      assert.equal(view.getInt16(44 + i * 2, true), samples1[i]);
    }

    // Zero-filled 130ms silence gap
    const silenceStart = 44 + data1Bytes;
    const outBytes = new Uint8Array(stitched);
    for (let i = 0; i < silenceBytes; i += 1) {
      assert.equal(outBytes[silenceStart + i], 0);
    }

    // Exact PCM sample preservation after silence gap
    const secondStart = silenceStart + silenceBytes;
    for (let i = 0; i < samples2.length; i += 1) {
      assert.equal(view.getInt16(secondStart + i * 2, true), samples2[i]);
    }
  });

  it('resolves female/male speaker personas consistently with zero consecutive different-speaker collisions across all 168 dialogues', () => {
    const femalePool = new Set(['diana', 'hannah', 'autumn']);
    const malePool = new Set(['daniel', 'austin', 'troy']);

    for (const label of ['Fatima', 'Mentor Ayesha', 'Nurse Farida', 'Dr. Sana', 'Mrs. Malik']) {
      assert.equal(inferSpeakerGender(label), 'female', `Expected female for ${label}`);
      const [voice] = resolveDialogueVoicesForTurns([label]);
      assert.ok(femalePool.has(voice!), `Expected female voice for ${label}, got ${voice}`);
    }

    for (const label of ['Usman', 'Bilal', 'Teacher Tariq', 'Mr. Kamran', 'Judge Prof. Malik']) {
      assert.equal(inferSpeakerGender(label), 'male', `Expected male for ${label}`);
      const [voice] = resolveDialogueVoicesForTurns([label]);
      assert.ok(malePool.has(voice!), `Expected male voice for ${label}, got ${voice}`);
    }

    const unitsDir = resolve(import.meta.dirname, '..', 'curriculum', 'units');
    const loaded = loadAndValidateAuthoredUnits({ unitsDir, strictAll: true });

    let dialogueCount = 0;
    for (const unit of loaded.units) {
      for (const lesson of unit.lessons) {
        const turns = lesson.content.modelDialogue ?? [];
        if (turns.length === 0) continue;
        dialogueCount += 1;

        const speakers = turns.map((t) => t.speaker);
        const voices = resolveDialogueVoicesForTurns(speakers);
        assert.equal(voices.length, speakers.length);

        const voiceBySpeaker = new Map<string, string>();
        for (let i = 0; i < speakers.length; i += 1) {
          const speakerKey = speakers[i]!.trim().toLowerCase();
          const voice = voices[i]!;
          const gender = inferSpeakerGender(speakers[i]!);

          if (gender === 'female') {
            assert.ok(
              femalePool.has(voice),
              `${lesson.id}: female speaker "${speakers[i]}" received non-female voice "${voice}"`
            );
          } else if (gender === 'male') {
            assert.ok(
              malePool.has(voice),
              `${lesson.id}: male speaker "${speakers[i]}" received non-male voice "${voice}"`
            );
          }

          if (voiceBySpeaker.has(speakerKey)) {
            assert.equal(
              voice,
              voiceBySpeaker.get(speakerKey),
              `${lesson.id}: speaker "${speakers[i]}" changed voice mid-dialogue`
            );
          } else {
            voiceBySpeaker.set(speakerKey, voice);
          }

          if (i > 0) {
            const prevKey = speakers[i - 1]!.trim().toLowerCase();
            if (prevKey !== speakerKey) {
              assert.notEqual(
                voice,
                voices[i - 1],
                `${lesson.id}: consecutive different speakers "${speakers[i - 1]}" and "${speakers[i]}" collided on voice "${voice}"`
              );
            }
          }
        }
      }
    }

    assert.equal(dialogueCount, 168);
  });
});
