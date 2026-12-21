import type { TtsVoice } from '../groq/schemas.ts';

export const DEFAULT_COACH_VOICE: TtsVoice = 'troy';
export const ORPHEUS_MAX_INPUT_CHARS = 200;
export const ORPHEUS_SAFE_CHUNK_CHARS = 180;

const FEMALE_ORPHEUS_VOICES: readonly TtsVoice[] = [
  'diana',
  'hannah',
  'autumn',
];
const MALE_ORPHEUS_VOICES: readonly TtsVoice[] = ['daniel', 'austin', 'troy'];

export function isFemaleOrpheusVoice(voice: TtsVoice): boolean {
  return voice === 'diana' || voice === 'hannah' || voice === 'autumn';
}

const FEMALE_HONORIFICS = new Set([
  'miss',
  'mrs',
  'ms',
  'nurse',
  'sister',
  'madam',
  'maam',
  'aunt',
  'mother',
  'mom',
]);

const MALE_HONORIFICS = new Set([
  'mr',
  'sir',
  'uncle',
  'brother',
  'father',
  'dad',
  'imam',
]);

const FEMALE_GIVEN_NAMES = new Set([
  'fatima',
  'hina',
  'zainab',
  'sana',
  'amina',
  'amna',
  'mariam',
  'maryam',
  'ayesha',
  'aisha',
  'zoya',
  'areeba',
  'hira',
  'maham',
  'zara',
  'sadia',
  'aiman',
  'naila',
  'noor',
  'khadija',
  'neha',
  'samiya',
  'kiran',
  'nadia',
  'farah',
  'hamna',
  'bilquis',
  'farida',
  'rubina',
  'sara',
  'sarah',
  'rabia',
  'uzma',
  'bushra',
  'sidra',
  'iqra',
  'mehreen',
  'anum',
  'nimra',
  'laiba',
  'hafsa',
  'eman',
  'hannah',
  'elena',
  'eleanor',
  'mei',
  'claire',
  'sophie',
  'lucy',
  'emma',
  'chloe',
  'maya',
]);

const MALE_GIVEN_NAMES = new Set([
  'usman',
  'bilal',
  'saad',
  'hamza',
  'omar',
  'umar',
  'tariq',
  'salman',
  'zain',
  'faisal',
  'ahsan',
  'farhan',
  'daniyal',
  'danial',
  'danyal',
  'kamran',
  'danish',
  'adeel',
  'jawad',
  'rehan',
  'naeem',
  'raza',
  'taha',
  'naveed',
  'hamid',
  'kashif',
  'adnan',
  'ahmed',
  'ahmad',
  'hassan',
  'hasan',
  'arsalan',
  'salim',
  'saleem',
  'rashid',
  'ali',
  'malik',
  'imran',
  'irfan',
  'waqar',
  'zubair',
  'junaid',
  'haris',
  'talha',
  'yasir',
  'fahad',
  'shahid',
  'asif',
  'amir',
  'ben',
  'david',
  'karim',
  'liam',
  'owen',
  'alistair',
  'mercer',
  'arthur',
  'james',
  'oliver',
]);

/**
 * Normalizes curriculum, grammar, and coaching strings into natural,
 * human-speakable English for both Groq Orpheus TTS and browser SpeechSynthesis.
 * Deterministic and idempotent.
 */
export function normalizeTextForNaturalSpeech(rawText: string): string {
  let text = rawText.trim();
  if (!text) return '';

  // a. Normalize typographic quotes & strip single balanced outer double-quote wrapper
  text = text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  while (
    text.length >= 2 &&
    text.startsWith('"') &&
    text.endsWith('"') &&
    text.indexOf('"', 1) === text.length - 1
  ) {
    text = text.slice(1, -1).trim();
  }
  if (!text) return '';

  // b. Normalize bracketed placeholders BEFORE any vocal-direction logic
  text = text
    .replace(/\[\s*(?:blank|_{2,}|\.{3,})\s*\]/gi, ', blank, ')
    .replace(/\[\s*your\s+name\s*\]/gi, 'your name')
    .replace(/\[\s*name\s*\]/gi, 'their name')
    .replace(/\[\s*person\s*\]/gi, 'the person')
    .replace(/\[\s*landmark\s*\]/gi, 'the landmark')
    .replace(/\[\s*place\s*\]/gi, 'the place')
    .replace(/\[\s*no\s+but\s*\]/gi, 'without saying but')
    .replace(/\[\s*([^\]]+?)\s*\]/g, '$1')
    .replace(/[[\]]/g, '');

  // c. Replace fill-in-the-blank runs with paused "blank"
  text = text
    .replace(/_{2,}/g, ', blank, ')
    .replace(/(?<!\w)_(?!\w)/g, ', blank, ')
    .replace(/_/g, ' ')
    .replace(/(?<!\w)-{2,}(?!\w)/g, ', blank, ')
    .replace(/-{3,}/g, ', blank, ');

  // d. Convert numeric ranges (e.g. 40–120 -> 40 to 120, 2-3 -> 2 to 3)
  text = text.replace(/(\d+)\s*[–—-]\s*(\d+)/g, '$1 to $2');

  // e. Convert arrows (-> or →) into natural sequence phrasing
  text = text.replace(/\s*(?:->|→)\s*/g, ', then ');

  // f. Convert em-dashes, en-dashes, and ellipses
  text = text
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\.{3,}|…/g, '... ');

  // g. Convert spoken slash alternatives without touching numeric fractions (4/5)
  text = text
    .replace(/\bwhen\s*\/\s*where\b/gi, 'when and where')
    .replace(/\bhigh\s*\/\s*low\b/gi, 'High and Low')
    .replace(
      /\b([A-Za-z][A-Za-z'-]*(?:\s*\/\s*[A-Za-z][A-Za-z'-]*){2,})\b/g,
      (match) => {
        const items = match
          .split(/\s*\/\s*/)
          .map((item) => item.trim())
          .filter(Boolean);
        if (items.length < 3) return match;
        return `${items.slice(0, -1).join(', ')}, or ${items[items.length - 1]}`;
      }
    )
    .replace(
      /\b([A-Za-z][A-Za-z'-]*)\s*\/\s*([A-Za-z][A-Za-z'-]*)\b/g,
      '$1 or $2'
    )
    .replace(/(-\w+)\s*\/\s*(-\w+)/g, '$1 or $2');

  // h. Punctuation & whitespace polish for natural cadence
  text = text
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+([,?!;:])/g, '$1')
    .replace(/^,\s*/, '')
    .replace(/([.?!:])\s*,\s*/g, '$1 ')
    .replace(/\(\s*,\s*/g, '(')
    .replace(/,\s*([.?!:;)])/g, '$1')
    .replace(/,\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  text = text
    .replace(
      /^(\d+\.\s*)?blank\b/,
      (_, prefix: string | undefined) => `${prefix ?? ''}Blank`
    )
    .replace(/([.?!]\s+)blank\b/g, '$1Blank');

  return text;
}

/**
 * Applies subtle Orpheus Speech-LLM vocal direction on conversational
 * utterances (3+ words) while keeping 1-2 word isolated vocabulary drills
 * tag-free and crisp, never exceeding ORPHEUS_MAX_INPUT_CHARS (200).
 */
export function formatChunkForOrpheusPrompt(chunk: string): string {
  const trimmed = chunk.trim();
  if (!trimmed) return '';

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount <= 2) {
    return trimmed.slice(0, ORPHEUS_MAX_INPUT_CHARS);
  }

  if (!trimmed.startsWith('[')) {
    const directed = `[friendly] ${trimmed}`;
    if (directed.length <= ORPHEUS_MAX_INPUT_CHARS) {
      return directed;
    }
  }

  return trimmed.slice(0, ORPHEUS_MAX_INPUT_CHARS);
}

function packSegments(segments: readonly string[], limit: number): string[] {
  const packed: string[] = [];
  let current = '';

  const pushWordSplit = (segment: string) => {
    const words = segment.split(/\s+/).filter(Boolean);
    for (const word of words) {
      if (word.length > limit) {
        if (current) {
          packed.push(current);
          current = '';
        }
        for (let offset = 0; offset < word.length; offset += limit) {
          const slice = word.slice(offset, offset + limit).trim();
          if (slice) packed.push(slice);
        }
        continue;
      }

      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= limit) {
        current = `${current} ${word}`;
      } else {
        packed.push(current);
        current = word;
      }
    }
  };

  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg) continue;

    if (seg.length <= limit) {
      if (!current) {
        current = seg;
      } else if (current.length + 1 + seg.length <= limit) {
        current = `${current} ${seg}`;
      } else {
        packed.push(current);
        current = seg;
      }
      continue;
    }

    if (current) {
      packed.push(current);
      current = '';
    }

    const clauses = seg.split(/(?<=[;:,])\s+/).filter(Boolean);
    if (clauses.length > 1) {
      for (const rawClause of clauses) {
        const clause = rawClause.trim();
        if (!clause) continue;
        if (clause.length <= limit) {
          if (!current) {
            current = clause;
          } else if (current.length + 1 + clause.length <= limit) {
            current = `${current} ${clause}`;
          } else {
            packed.push(current);
            current = clause;
          }
        } else {
          if (current) {
            packed.push(current);
            current = '';
          }
          pushWordSplit(clause);
        }
      }
    } else {
      pushWordSplit(seg);
    }
  }

  if (current) {
    packed.push(current);
  }

  return packed;
}

/**
 * Splits normalized speech text cleanly along sentence/clause/word boundaries
 * into chunks <= ORPHEUS_SAFE_CHUNK_CHARS (180) so adding '[friendly] ' never
 * exceeds Groq Orpheus's 200-character hard input ceiling.
 */
export function splitTextIntoOrpheusChunks(
  normalizedText: string,
  maxChunkChars = ORPHEUS_SAFE_CHUNK_CHARS
): string[] {
  const trimmed = normalizedText.trim();
  if (!trimmed) return [];

  const limit = Math.min(ORPHEUS_SAFE_CHUNK_CHARS, Math.max(40, maxChunkChars));
  if (trimmed.length <= limit) {
    return [trimmed];
  }

  const sentences = trimmed.split(/(?<=[.?!])\s+/).filter(Boolean);
  return packSegments(sentences, limit);
}

/**
 * Infers speaker gender from Pakistani & classroom speaker labels, checking
 * honorifics first (e.g. "Mrs. Malik" -> female, "Mr. Kamran" -> male) and then
 * given-name tokens (e.g. "Mentor Ayesha", "Mariam (Peshawar)", "Dr. Sana").
 */
export function inferSpeakerGender(
  speakerLabel: string
): 'female' | 'male' | 'neutral' {
  const tokens = speakerLabel
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    if (FEMALE_HONORIFICS.has(token)) return 'female';
    if (MALE_HONORIFICS.has(token)) return 'male';
  }

  for (const token of tokens) {
    if (FEMALE_GIVEN_NAMES.has(token)) return 'female';
    if (MALE_GIVEN_NAMES.has(token)) return 'male';
  }

  return 'neutral';
}

function isFemaleVoice(voice: TtsVoice): boolean {
  return FEMALE_ORPHEUS_VOICES.includes(voice);
}

/**
 * Resolves consistent, character-matched Orpheus voices for every turn of a
 * dialogue while preventing consecutive turns by different speakers from
 * sharing the same voice.
 */
export function resolveDialogueVoicesForTurns(
  speakers: readonly string[]
): TtsVoice[] {
  const speakerVoiceMap = new Map<string, TtsVoice>();
  let femaleCursor = 0;
  let maleCursor = 0;
  let prevVoice: TtsVoice | null = null;
  let prevSpeakerKey: string | null = null;
  const result: TtsVoice[] = [];

  const pickNextFromPool = (
    pool: readonly TtsVoice[],
    isFemalePool: boolean,
    avoidVoice: TtsVoice | null
  ): TtsVoice => {
    for (let attempt = 0; attempt < pool.length; attempt += 1) {
      const idx = isFemalePool
        ? femaleCursor++ % pool.length
        : maleCursor++ % pool.length;
      const candidate = pool[idx]!;
      if (candidate !== avoidVoice) {
        return candidate;
      }
    }
    return pool[0]!;
  };

  for (let turnIdx = 0; turnIdx < speakers.length; turnIdx += 1) {
    const rawSpeaker = speakers[turnIdx] ?? '';
    const key = rawSpeaker.trim().toLowerCase() || `speaker-${turnIdx}`;
    const gender = inferSpeakerGender(rawSpeaker);
    const existing = speakerVoiceMap.get(key);

    let chosen: TtsVoice;
    if (existing) {
      if (existing === prevVoice && prevSpeakerKey !== key) {
        const useFemale =
          gender === 'female'
            ? true
            : gender === 'male'
              ? false
              : isFemaleVoice(existing);
        chosen = pickNextFromPool(
          useFemale ? FEMALE_ORPHEUS_VOICES : MALE_ORPHEUS_VOICES,
          useFemale,
          prevVoice
        );
        speakerVoiceMap.set(key, chosen);
      } else {
        chosen = existing;
      }
    } else {
      let useFemale: boolean;
      if (gender === 'female') {
        useFemale = true;
      } else if (gender === 'male') {
        useFemale = false;
      } else if (prevVoice !== null) {
        useFemale = !isFemaleVoice(prevVoice);
      } else {
        useFemale = turnIdx % 2 === 1;
      }

      chosen = pickNextFromPool(
        useFemale ? FEMALE_ORPHEUS_VOICES : MALE_ORPHEUS_VOICES,
        useFemale,
        prevVoice
      );
      speakerVoiceMap.set(key, chosen);
    }

    result.push(chosen);
    prevVoice = chosen;
    prevSpeakerKey = key;
  }

  return result;
}

interface ParsedPcmWav {
  audioFormat: number;
  numChannels: number;
  sampleRate: number;
  byteRate: number;
  blockAlign: number;
  bitsPerSample: number;
  pcmData: Uint8Array;
}

function readAsciiFourCC(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3)
  );
}

function writeAsciiFourCC(view: DataView, offset: number, fourCC: string): void {
  view.setUint8(offset, fourCC.charCodeAt(0));
  view.setUint8(offset + 1, fourCC.charCodeAt(1));
  view.setUint8(offset + 2, fourCC.charCodeAt(2));
  view.setUint8(offset + 3, fourCC.charCodeAt(3));
}

function parsePcmWav(buffer: ArrayBuffer): ParsedPcmWav {
  if (buffer.byteLength < 44) {
    throw new Error('Invalid WAV buffer: shorter than 44-byte header.');
  }

  const view = new DataView(buffer);
  if (readAsciiFourCC(view, 0) !== 'RIFF' || readAsciiFourCC(view, 8) !== 'WAVE') {
    throw new Error('Invalid WAV buffer: missing RIFF/WAVE header.');
  }

  let fmt:
    | {
        audioFormat: number;
        numChannels: number;
        sampleRate: number;
        byteRate: number;
        blockAlign: number;
        bitsPerSample: number;
      }
    | null = null;
  let pcmData: Uint8Array | null = null;

  let offset = 12;
  while (offset + 8 <= view.byteLength) {
    const subchunkId = readAsciiFourCC(view, offset);
    const subchunkSize = view.getUint32(offset + 4, true);
    const payloadStart = offset + 8;

    if (subchunkId === 'fmt ') {
      if (payloadStart + 16 > view.byteLength) {
        throw new Error('Invalid WAV buffer: truncated fmt subchunk.');
      }
      fmt = {
        audioFormat: view.getUint16(payloadStart, true),
        numChannels: view.getUint16(payloadStart + 2, true),
        sampleRate: view.getUint32(payloadStart + 4, true),
        byteRate: view.getUint32(payloadStart + 8, true),
        blockAlign: view.getUint16(payloadStart + 12, true),
        bitsPerSample: view.getUint16(payloadStart + 14, true),
      };
    } else if (subchunkId === 'data') {
      const available = Math.max(0, view.byteLength - payloadStart);
      const length = Math.min(subchunkSize, available);
      pcmData = new Uint8Array(buffer, payloadStart, length);
    }

    offset = payloadStart + subchunkSize + (subchunkSize % 2);
  }

  if (!fmt) {
    throw new Error('Invalid WAV buffer: missing fmt subchunk.');
  }
  if (fmt.audioFormat !== 1) {
    throw new Error(
      `Unsupported WAV audio format (${fmt.audioFormat}): expected uncompressed PCM (1).`
    );
  }
  if (!pcmData) {
    throw new Error('Invalid WAV buffer: missing data subchunk.');
  }

  return {
    ...fmt,
    pcmData,
  };
}

/**
 * Concatenates multiple PCM RIFF/WAVE buffers into a single canonical 44-byte
 * header WAV with `silencePauseMs` (default 130ms) of breath silence between
 * chunks. Dynamically parses RIFF subchunks (including LIST/JUNK metadata).
 */
export function concatenatePcmWavBuffers(
  wavBuffers: readonly ArrayBuffer[],
  silencePauseMs = 130
): ArrayBuffer {
  if (wavBuffers.length === 0) {
    throw new Error('Cannot concatenate zero WAV buffers.');
  }
  if (wavBuffers.length === 1) {
    return wavBuffers[0]!;
  }

  const parsed = wavBuffers.map(parsePcmWav);
  const first = parsed[0]!;

  const pauseFrameCount = Math.max(
    0,
    Math.round((first.sampleRate * silencePauseMs) / 1000)
  );
  const pauseByteLength = pauseFrameCount * first.blockAlign;

  let totalPcmDataBytes = 0;
  for (let i = 0; i < parsed.length; i += 1) {
    totalPcmDataBytes += parsed[i]!.pcmData.byteLength;
    if (i < parsed.length - 1) {
      totalPcmDataBytes += pauseByteLength;
    }
  }

  const output = new Uint8Array(44 + totalPcmDataBytes);
  const outView = new DataView(output.buffer);

  // RIFF chunk descriptor
  writeAsciiFourCC(outView, 0, 'RIFF');
  outView.setUint32(4, 36 + totalPcmDataBytes, true);
  writeAsciiFourCC(outView, 8, 'WAVE');

  // fmt subchunk (PCM)
  writeAsciiFourCC(outView, 12, 'fmt ');
  outView.setUint32(16, 16, true);
  outView.setUint16(20, 1, true);
  outView.setUint16(22, first.numChannels, true);
  outView.setUint32(24, first.sampleRate, true);
  outView.setUint32(28, first.byteRate, true);
  outView.setUint16(32, first.blockAlign, true);
  outView.setUint16(34, first.bitsPerSample, true);

  // data subchunk header
  writeAsciiFourCC(outView, 36, 'data');
  outView.setUint32(40, totalPcmDataBytes, true);

  // Copy PCM frames separated by zero-filled silence gaps
  let cursor = 44;
  for (let i = 0; i < parsed.length; i += 1) {
    const chunk = parsed[i]!.pcmData;
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
    if (i < parsed.length - 1) {
      cursor += pauseByteLength;
    }
  }

  return output.buffer;
}
