export const MAX_AUDIO_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_AUDIO_MIME_PREFIXES = [
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/m4a',
  'audio/x-m4a',
  'audio/flac',
] as const;

const NOISE_PROBABILITY_THRESHOLD = 0.8;
const MAX_SINGLE_TURN_SEC = 300;

export interface WhisperSegment {
  start: number;
  end: number;
  text: string;
  no_speech_prob?: number;
}

export type AudioUploadValidationResult =
  | { ok: true }
  | { ok: false; status: 400 | 413 | 415; error: string };

/**
 * Validates audio file upload size and MIME type before forwarding to Groq Whisper.
 */
export function validateAudioUpload(
  sizeBytes: number,
  mimeType: string
): AudioUploadValidationResult {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return {
      ok: false,
      status: 400,
      error:
        'The recorded audio clip was empty. Check your headset mute switch and try speaking again.',
    };
  }

  if (sizeBytes > MAX_AUDIO_UPLOAD_BYTES) {
    return {
      ok: false,
      status: 413,
      error:
        'Audio clip is larger than 5 MB. Please keep each speaking turn concise and try again.',
    };
  }

  const baseMime = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  const isAllowed = ALLOWED_AUDIO_MIME_PREFIXES.some(
    (allowed) => baseMime === allowed
  );

  if (!isAllowed) {
    return {
      ok: false,
      status: 415,
      error:
        'Unsupported audio format. Please record using your browser microphone (WebM, MP4, OGG, WAV, or MP3).',
    };
  }

  return { ok: true };
}

/**
 * Speaking-First Invariant:
 * Computes verified active student speaking seconds strictly from Whisper's
 * non-empty speech segments (excluding probable silence/lab noise) and caps
 * safely against clientDurationSec when provided.
 * Empty/whitespace transcripts ALWAYS return 0 so background lab noise never
 * counts toward speaking minutes.
 */
export function computeVerifiedSpeechSec(
  segments: readonly WhisperSegment[] | undefined,
  transcript: string,
  clientDurationSec?: number
): number {
  const cleanedTranscript = transcript.trim();
  if (!cleanedTranscript) {
    return 0;
  }

  let verifiedRaw = 0;

  if (segments && segments.length > 0) {
    for (const seg of segments) {
      const hasWords = seg.text.trim().length > 0;
      const validSpan =
        Number.isFinite(seg.start) &&
        Number.isFinite(seg.end) &&
        seg.end > seg.start;
      const isLikelyNoise =
        typeof seg.no_speech_prob === 'number' &&
        seg.no_speech_prob >= NOISE_PROBABILITY_THRESHOLD;

      if (hasWords && validSpan && !isLikelyNoise) {
        verifiedRaw += seg.end - seg.start;
      }
    }

    if (verifiedRaw <= 0) {
      return 0;
    }
  } else {
    // Fallback estimation only when Whisper omitted segments for a non-empty transcript
    const words = cleanedTranscript.split(/\s+/).filter(Boolean).length;
    verifiedRaw = Math.max(1, words / 2.2);
  }

  let seconds = Math.max(1, Math.round(verifiedRaw));

  if (
    typeof clientDurationSec === 'number' &&
    Number.isFinite(clientDurationSec) &&
    clientDurationSec > 0
  ) {
    seconds = Math.min(seconds, Math.ceil(clientDurationSec));
  }

  return Math.min(MAX_SINGLE_TURN_SEC, Math.max(0, seconds));
}

export interface OpeningCoachContent {
  openingMessage: string;
  initialHints: string[];
}

/**
 * Builds a warm, topic-matched opening AI Coach prompt and initial hints.
 * Strictly omits any mention of pressing Space when spaceShortcut is false.
 */
export function buildOpeningCoachMessage(
  topicTitle: string,
  spaceShortcut: boolean,
  taskPrompt?: string
): OpeningCoachContent {
  const cleanTopic = topicTitle.trim();
  const lower = cleanTopic.toLowerCase();
  const startCue = spaceShortcut
    ? 'Click the microphone or press Space when you are ready'
    : 'Click the microphone when you are ready';

  if (
    lower.includes('lahore') ||
    lower.includes('heritage') ||
    lower.includes('visited') ||
    lower.includes('place')
  ) {
    return {
      openingMessage: `Assalam-o-Alaikum! Today we are practicing "${cleanTopic}". ${startCue}, and tell me in 2–3 clear sentences about a memorable place in Pakistan you visited.`,
      initialHints: [
        'Start with a past time phrase: "Last winter..." or "Last Friday..."',
        'Use past-tense verbs: visited, walked, saw, built, noticed.',
        'Add one vivid detail: "What impressed me most was..."',
      ],
    };
  }

  if (lower.includes('science') || lower.includes('experiment')) {
    return {
      openingMessage: `Assalam-o-Alaikum! Welcome to "${cleanTopic}". ${startCue}, and explain what problem your project solves and how your team tested it.`,
      initialHints: [
        'State your goal clearly: "Our project solves..."',
        'Use sequence words: "First we built..., then we tested..."',
        'Share the result: "During our test, it worked well because..."',
      ],
    };
  }

  if (
    lower.includes('proposal') ||
    lower.includes('solution') ||
    lower.includes('principal') ||
    lower.includes('conservation')
  ) {
    return {
      openingMessage: `Assalam-o-Alaikum! Today we are practicing "${cleanTopic}". ${startCue}, and share one practical improvement for your school along with its benefit.`,
      initialHints: [
        'Name the challenge: "One challenge on our campus is..."',
        'Use polite modals: "We could..." or "A sustainable solution would be..."',
        'Explain the benefit: "This would help our school because..."',
      ],
    };
  }

  const promptLead = taskPrompt?.trim()
    ? `${taskPrompt.trim()} `
    : 'Share your opening 2–3 complete sentences with one clear example. ';

  return {
    openingMessage: `Assalam-o-Alaikum! Welcome to "${cleanTopic}". ${promptLead}${startCue}.`,
    initialHints: [
      `Open clearly: "In my view, ${cleanTopic} matters because..."`,
      'Support your point with one concrete example from school or daily life.',
      'Wrap up with a short, confident closing sentence.',
    ],
  };
}
