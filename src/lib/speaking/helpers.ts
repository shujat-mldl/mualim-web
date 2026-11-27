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
export const MAX_SINGLE_TURN_SEC = 120;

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

// ============================================================================
// Pure UI State-Machine & Formatting Helpers (Shared & Unit-Tested)
// ============================================================================

export type StudioMachineState =
  | 'initializing'
  | 'idle'
  | 'recording'
  | 'transcribing'
  | 'thinking'
  | 'upload_error'
  | 'generating_feedback';

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.floor(totalSeconds))
    : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface SpacebarShortcutCheckInput {
  spaceShortcutEnabled: boolean;
  modalOpen: boolean;
  activeTagName: string;
  isContentEditable: boolean;
  isRepeat: boolean;
  studioState: StudioMachineState;
}

const INTERACTIVE_TAG_NAMES = new Set([
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'BUTTON',
  'A',
]);

/**
 * Determines whether a Spacebar keydown event may toggle/start microphone
 * recording in Speaking Studio.
 */
export function canTriggerSpacebarShortcut(
  input: SpacebarShortcutCheckInput
): boolean {
  if (!input.spaceShortcutEnabled) return false;
  if (input.modalOpen) return false;
  if (input.isRepeat) return false;
  if (input.isContentEditable) return false;
  if (INTERACTIVE_TAG_NAMES.has(input.activeTagName.toUpperCase())) {
    return false;
  }
  return input.studioState === 'idle' || input.studioState === 'recording';
}

export interface ParsedSpeakingQueryParams {
  unitId: string | null;
  lessonId: string | null;
  topic: string | null;
}

function firstParam(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function parseSpeakingQueryParams(searchParams: {
  unit?: string | string[];
  lesson?: string | string[];
  topic?: string | string[];
}): ParsedSpeakingQueryParams {
  return {
    unitId: firstParam(searchParams.unit)?.slice(0, 32) ?? null,
    lessonId: firstParam(searchParams.lesson)?.slice(0, 32) ?? null,
    topic: firstParam(searchParams.topic)?.slice(0, 160) ?? null,
  };
}

export type RubricBandLabel = 'Strong' | 'Developing' | 'Focus Area';

export interface RubricBandMeta {
  label: RubricBandLabel;
  badgeClass: 'badge-emerald' | 'badge-teal' | 'badge-amber';
  barClass: 'emerald' | '' | 'amber';
}

export function getRubricBand(score: number): RubricBandMeta {
  if (score >= 80) {
    return {
      label: 'Strong',
      badgeClass: 'badge-emerald',
      barClass: 'emerald',
    };
  }
  if (score >= 65) {
    return {
      label: 'Developing',
      badgeClass: 'badge-teal',
      barClass: '',
    };
  }
  return {
    label: 'Focus Area',
    badgeClass: 'badge-amber',
    barClass: 'amber',
  };
}

export type RetryRecoveryStrategy = 'retry_turn' | 'retry_upload' | 'none';

/**
 * Decides which resilient recovery action is available after a network/API
 * error so students never lose their spoken audio or verified transcript.
 */
export function resolveRetryRecoveryStrategy(input: {
  pendingTranscript: string | null;
  hasLastBlob: boolean;
}): RetryRecoveryStrategy {
  if (input.pendingTranscript && input.pendingTranscript.trim().length > 0) {
    return 'retry_turn';
  }
  if (input.hasLastBlob) {
    return 'retry_upload';
  }
  return 'none';
}
