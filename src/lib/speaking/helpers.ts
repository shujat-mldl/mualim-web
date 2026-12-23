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

const NOISE_PROBABILITY_THRESHOLD = 0.62;
export const MAX_SINGLE_TURN_SEC = 120;

export interface WhisperSegment {
  start: number;
  end: number;
  text: string;
  no_speech_prob?: number;
}

export interface WhisperAcousticTelemetry {
  phonationTimeRatio: number;
  maxMidClausePauseSec: number;
  maxInterSegmentPauseSec: number;
  hesitationFreezeCount: number;
  segmentWpmStdDev: number;
  burstFreezeDetected: boolean;
  teleprompterScriptRisk: boolean;
}

const CONVERSATIONAL_FILLER_OR_REPAIR_RE =
  /\b(?:um+|uh+|erm+|er|hmm+|you\s+know|i\s+mean|actually|basically|sorry,?\s+i\s+meant|wait,?\s+let\s+me|let\s+me\s+rephrase)\b|--/i;

function round2Decimals(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Gap L1 — Pure deterministic Whisper segment acoustic prosody & teleprompter
 * telemetry kernel.
 * Detects anxious L2 burst-and-freeze delivery (rapid speaking bursts followed
 * by >= 2.0s mid-clause hesitation freezes that average out to a misleading
 * overall WPM) and acoustically flags flat, unpaused verbatim script reading.
 */
export function computeWhisperAcousticTelemetry(params: {
  segments?: readonly WhisperSegment[];
  transcript: string;
  verifiedDurationSec: number;
  clientDurationSec?: number;
  vadPhonationRatio?: number;
}): WhisperAcousticTelemetry {
  const cleanTranscript = params.transcript.trim();
  const totalWords = cleanTranscript
    ? cleanTranscript.split(/\s+/).filter(Boolean).length
    : 0;

  if (totalWords === 0) {
    return {
      phonationTimeRatio: 0,
      maxMidClausePauseSec: 0,
      maxInterSegmentPauseSec: 0,
      hesitationFreezeCount: 0,
      segmentWpmStdDev: 0,
      burstFreezeDetected: false,
      teleprompterScriptRisk: false,
    };
  }

  const validSegments = (params.segments ?? [])
    .filter((seg) => {
      const hasWords = seg.text.trim().length > 0;
      const validSpan =
        Number.isFinite(seg.start) &&
        Number.isFinite(seg.end) &&
        seg.end > seg.start;
      const isLikelyNoise =
        typeof seg.no_speech_prob === 'number' &&
        seg.no_speech_prob >= NOISE_PROBABILITY_THRESHOLD;
      return hasWords && validSpan && !isLikelyNoise;
    })
    .sort((a, b) => a.start - b.start);

  let segmentActiveSec = 0;
  let maxMidClausePauseSec = 0;
  let maxInterSegmentPauseSec = 0;
  let hesitationFreezeCount = 0;
  const qualifyingWpms: number[] = [];

  for (let i = 0; i < validSegments.length; i += 1) {
    const seg = validSegments[i]!;
    const segDur = seg.end - seg.start;
    segmentActiveSec += segDur;

    const segWords = seg.text.trim().split(/\s+/).filter(Boolean).length;
    if (segWords >= 4 && segDur >= 1.2) {
      qualifyingWpms.push((segWords / segDur) * 60);
    }

    if (i > 0) {
      const prev = validSegments[i - 1]!;
      const gap = Math.max(0, seg.start - prev.end);
      if (gap > maxInterSegmentPauseSec) {
        maxInterSegmentPauseSec = gap;
      }
      if (gap >= 2.0) {
        hesitationFreezeCount += 1;
      }
      const prevEndsTerminal = /[.?!]["'”’)\]]*$/.test(prev.text.trim());
      if (!prevEndsTerminal && gap > maxMidClausePauseSec) {
        maxMidClausePauseSec = gap;
      }
    }
  }

  const totalSegmentSpan =
    validSegments.length > 0
      ? Math.max(
          validSegments[validSegments.length - 1]!.end,
          validSegments[validSegments.length - 1]!.end - validSegments[0]!.start
        )
      : 0;

  const clientDur =
    typeof params.clientDurationSec === 'number' &&
    Number.isFinite(params.clientDurationSec) &&
    params.clientDurationSec > 0
      ? params.clientDurationSec
      : params.verifiedDurationSec;

  const totalSpanSec = Math.max(
    0.1,
    params.verifiedDurationSec,
    clientDur,
    totalSegmentSpan
  );

  const hasValidVad =
    typeof params.vadPhonationRatio === 'number' &&
    Number.isFinite(params.vadPhonationRatio);
  const boundedVad = hasValidVad
    ? Math.min(1, Math.max(0, params.vadPhonationRatio!))
    : null;

  let rawPhonationRatio: number;
  if (validSegments.length > 0) {
    const segRatio = Math.min(1, Math.max(0, segmentActiveSec / totalSpanSec));
    rawPhonationRatio =
      boundedVad !== null ? 0.6 * boundedVad + 0.4 * segRatio : segRatio;
  } else if (boundedVad !== null) {
    rawPhonationRatio = boundedVad;
  } else {
    rawPhonationRatio = Math.min(
      1,
      Math.max(0, params.verifiedDurationSec / totalSpanSec)
    );
  }

  const phonationTimeRatio = round2Decimals(
    Math.min(1, Math.max(0, rawPhonationRatio))
  );
  const roundedMidClausePause = round2Decimals(maxMidClausePauseSec);
  const roundedInterSegPause = round2Decimals(maxInterSegmentPauseSec);

  let segmentWpmStdDev = 0;
  let maxSegmentWpm = 0;
  if (qualifyingWpms.length > 0) {
    maxSegmentWpm = Math.max(...qualifyingWpms);
  }
  if (qualifyingWpms.length >= 2) {
    const mean =
      qualifyingWpms.reduce((acc, w) => acc + w, 0) / qualifyingWpms.length;
    const variance =
      qualifyingWpms.reduce((acc, w) => acc + (w - mean) ** 2, 0) /
      qualifyingWpms.length;
    segmentWpmStdDev = round2Decimals(Math.sqrt(variance));
  }

  const effectiveActiveSec = Math.max(
    1,
    params.verifiedDurationSec > 0 ? params.verifiedDurationSec : totalSpanSec
  );
  const overallWpm = (totalWords / effectiveActiveSec) * 60;

  const burstFreezeDetected =
    (hesitationFreezeCount >= 1 && maxSegmentWpm >= 185) ||
    (roundedMidClausePause >= 2.2 && overallWpm >= 155);

  const hasConversationalMarkers =
    CONVERSATIONAL_FILLER_OR_REPAIR_RE.test(cleanTranscript);

  const teleprompterScriptRisk =
    totalWords >= 65 &&
    qualifyingWpms.length >= 3 &&
    hesitationFreezeCount === 0 &&
    roundedInterSegPause < 0.28 &&
    phonationTimeRatio >= 0.89 &&
    segmentWpmStdDev <= 14 &&
    !hasConversationalMarkers;

  return {
    phonationTimeRatio,
    maxMidClausePauseSec: roundedMidClausePause,
    maxInterSegmentPauseSec: roundedInterSegPause,
    hesitationFreezeCount,
    segmentWpmStdDev,
    burstFreezeDetected,
    teleprompterScriptRisk,
  };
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

const WHISPER_SILENCE_HALLUCINATION_PHRASES = new Set([
  'thank you',
  'thanks for watching',
  'thank you for watching',
  'thanks for listening',
  'thank you very much',
  'you',
  'bye',
  'goodbye',
  'okay',
  'ok',
  'uh',
  'um',
  'hmm',
  'mm',
  'ah',
  'oh',
  'subtitles by',
  'amara org',
  'transcribed by',
  'music',
  'silence',
  'applause',
]);

const WHISPER_CREDITS_HALLUCINATION_REGEX =
  /^(?:subtitles by|amara org|transcribed by)\b/;

/**
 * Detects silent microphone recordings and common Whisper silence hallucinations
 * ("Thank you.", "Thanks for watching.", "You", filler-only noise, subtitle credits)
 * using client WebAudio RMS VAD telemetry and Whisper no_speech_prob metadata.
 */
export function isWhisperSilenceHallucination(params: {
  transcript: string;
  segments?: readonly WhisperSegment[];
  vadPhonationRatio?: number;
  vadSampledFrames?: number;
}): boolean {
  const lower = params.transcript
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!lower) return true;

  if (
    typeof params.vadSampledFrames === 'number' &&
    Number.isFinite(params.vadSampledFrames) &&
    params.vadSampledFrames >= 12 &&
    typeof params.vadPhonationRatio === 'number' &&
    Number.isFinite(params.vadPhonationRatio) &&
    params.vadPhonationRatio < 0.02
  ) {
    return true;
  }

  const matchesHallucinationPhrase =
    WHISPER_SILENCE_HALLUCINATION_PHRASES.has(lower) ||
    WHISPER_CREDITS_HALLUCINATION_REGEX.test(lower);

  if (!matchesHallucinationPhrase) {
    return false;
  }

  let noSpeechSum = 0;
  let noSpeechCount = 0;
  if (params.segments && params.segments.length > 0) {
    for (const seg of params.segments) {
      if (
        typeof seg.no_speech_prob === 'number' &&
        Number.isFinite(seg.no_speech_prob)
      ) {
        noSpeechSum += seg.no_speech_prob;
        noSpeechCount += 1;
      }
    }
  }
  const meanNoSpeechProb =
    noSpeechCount > 0 ? noSpeechSum / noSpeechCount : 0;

  if (meanNoSpeechProb >= 0.35) {
    return true;
  }

  if (
    typeof params.vadPhonationRatio === 'number' &&
    Number.isFinite(params.vadPhonationRatio) &&
    params.vadPhonationRatio < 0.08
  ) {
    return true;
  }

  return false;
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

// ============================================================================
// Vocabulary Pronunciation Matching (Accent- & Whisper-Tolerant)
// ============================================================================

function normalizeSpokenText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const aChar = a[i - 1];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = aChar === b[j - 1] ? 0 : 1;
      const deletion = (prev[j] ?? 0) + 1;
      const insertion = (curr[j - 1] ?? 0) + 1;
      const substitution = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(deletion, insertion, substitution);
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[b.length] ?? Math.max(a.length, b.length);
}

function addDerivationalVariants(base: string, forms: Set<string>): void {
  if (base.length < 4) {
    return;
  }

  // Forward inflections (plurals, past tense, gerunds)
  forms.add(`${base}s`);
  forms.add(`${base}es`);
  forms.add(`${base}ed`);
  forms.add(`${base}ing`);

  // Forward derivations (-tion/-ation/-ition, -able/-ability, -al/-ial, -ive/-ative, -ment, -ly)
  forms.add(`${base}ly`);
  forms.add(`${base}ment`);
  forms.add(`${base}able`);
  forms.add(`${base}ability`);
  forms.add(`${base}ation`);
  forms.add(`${base}ive`);
  forms.add(`${base}ative`);
  if (base.length >= 5) {
    forms.add(`${base}al`);
    forms.add(`${base}ial`);
    forms.add(`${base}tion`);
    forms.add(`${base}ition`);
  }

  if (base.endsWith('e')) {
    const baseWithoutE = base.slice(0, -1);
    forms.add(`${base}d`);
    if (baseWithoutE.length >= 3) {
      forms.add(`${baseWithoutE}ing`);
      forms.add(`${baseWithoutE}ed`);
    }
    if (baseWithoutE.length >= 4) {
      forms.add(`${baseWithoutE}ion`);
      forms.add(`${baseWithoutE}ation`);
      forms.add(`${baseWithoutE}ition`);
      forms.add(`${baseWithoutE}able`);
      forms.add(`${baseWithoutE}ability`);
      forms.add(`${baseWithoutE}al`);
      forms.add(`${baseWithoutE}ial`);
      forms.add(`${baseWithoutE}ive`);
      forms.add(`${baseWithoutE}ative`);
    }
    if (base.endsWith('le') && base.length >= 6) {
      forms.add(`${base.slice(0, -1)}y`);
    }
    if (base.endsWith('de') && base.length >= 6) {
      const stemBeforeDe = base.slice(0, -2);
      forms.add(`${stemBeforeDe}sive`);
      forms.add(`${stemBeforeDe}sion`);
    }
    if ((base.endsWith('ize') || base.endsWith('ise')) && base.length >= 7) {
      const stem = base.slice(0, -3);
      forms.add(`${stem}y`);
      forms.add(`${stem}ies`);
      forms.add(`${stem}ied`);
      forms.add(`${base.slice(0, -1)}ation`);
    }
  }

  if (base.endsWith('y') && base.length >= 4) {
    const baseWithoutY = base.slice(0, -1);
    forms.add(`${baseWithoutY}ies`);
    forms.add(`${baseWithoutY}ied`);
    if (baseWithoutY.length >= 4) {
      forms.add(`${baseWithoutY}ily`);
      forms.add(`${baseWithoutY}ial`);
      forms.add(`${baseWithoutY}ic`);
      forms.add(`${baseWithoutY}ical`);
      forms.add(`${baseWithoutY}ize`);
      forms.add(`${baseWithoutY}ise`);
      forms.add(`${baseWithoutY}izing`);
      forms.add(`${baseWithoutY}ising`);
      forms.add(`${baseWithoutY}ized`);
      forms.add(`${baseWithoutY}ised`);
    }
    if (baseWithoutY.length >= 5) {
      forms.add(`${baseWithoutY}etic`);
    }
    if (base.endsWith('ify') && base.length >= 5) {
      const ifyStem = base.slice(0, -1);
      forms.add(`${ifyStem}ication`);
    }
  }

  // Stem normalization for already-inflected target words (e.g., "preserved")
  if (base.endsWith('ies') && base.length >= 5) {
    forms.add(`${base.slice(0, -3)}y`);
  }
  if (base.endsWith('ied') && base.length >= 5) {
    forms.add(`${base.slice(0, -3)}y`);
  }
  if (base.endsWith('ing') && base.length >= 6) {
    const stem = base.slice(0, -3);
    forms.add(stem);
    forms.add(`${stem}e`);
    if ((base.endsWith('izing') || base.endsWith('ising')) && base.length >= 9) {
      const yStem = base.slice(0, -5);
      forms.add(`${yStem}y`);
      forms.add(`${yStem}ize`);
      forms.add(`${yStem}ise`);
    }
  }
  if (base.endsWith('ed') && base.length >= 5) {
    forms.add(base.slice(0, -2));
    forms.add(base.slice(0, -1));
    if ((base.endsWith('ized') || base.endsWith('ised')) && base.length >= 8) {
      const yStem = base.slice(0, -4);
      forms.add(`${yStem}y`);
      forms.add(`${yStem}ize`);
      forms.add(`${yStem}ise`);
    }
  }
  if (base.endsWith('es') && base.length >= 5) {
    forms.add(base.slice(0, -2));
    forms.add(base.slice(0, -1));
  }
  if (base.endsWith('s') && base.length >= 5) {
    forms.add(base.slice(0, -1));
  }

  // Reverse derivations: -ication / -ation / -ition / -tion / -ion
  if (base.endsWith('ication') && base.length >= 10) {
    const stem = base.slice(0, -7);
    forms.add(`${stem}y`);
    forms.add(`${stem}ies`);
    forms.add(`${stem}ied`);
    forms.add(`${stem}ying`);
  }
  if (base.endsWith('ation') && base.length >= 9) {
    const stem = base.slice(0, -5);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}ate`);
  }
  if (base.endsWith('ition') && base.length >= 9) {
    const stem = base.slice(0, -5);
    forms.add(stem);
    forms.add(`${stem}e`);
  }
  if (base.endsWith('tion') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}t`);
    forms.add(`${stem}te`);
  }
  if (base.endsWith('ion') && base.length >= 7) {
    const stem = base.slice(0, -3);
    forms.add(stem);
    forms.add(`${stem}e`);
  }

  // Reverse derivations: -ability / -ibility / -able / -ible
  if (base.endsWith('ability') && base.length >= 11) {
    const stem = base.slice(0, -7);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}able`);
  }
  if (base.endsWith('ibility') && base.length >= 11) {
    const stem = base.slice(0, -7);
    forms.add(`${stem}ible`);
    forms.add(`${stem}ibly`);
  }
  if (base.endsWith('able') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}ability`);
    forms.add(`${stem}ably`);
  }
  if (base.endsWith('ible') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}ibility`);
    forms.add(`${stem}ibly`);
  }

  // Reverse derivations: -sive / -sion / -ative / -ive
  if (base.endsWith('sive') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}de`);
    forms.add(`${stem}sion`);
  }
  if (base.endsWith('sion') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}de`);
    forms.add(`${stem}sive`);
  }
  if (base.endsWith('ative') && base.length >= 9) {
    const stem = base.slice(0, -5);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}ate`);
  }
  if (base.endsWith('ive') && base.length >= 7) {
    const stem = base.slice(0, -3);
    forms.add(stem);
    forms.add(`${stem}e`);
  }

  // Reverse derivations: -ally / -ical / -ial / -al / -ic / -etic
  if (base.endsWith('ally') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(stem);
    forms.add(`${stem}al`);
    forms.add(`${stem}e`);
    forms.add(`${stem}ic`);
  }
  if (base.endsWith('ical') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}ic`);
    forms.add(`${stem}y`);
  }
  if (base.endsWith('ial') && base.length >= 7) {
    const stem = base.slice(0, -3);
    forms.add(stem);
    forms.add(`${stem}e`);
    forms.add(`${stem}y`);
  }
  if (base.endsWith('al') && base.length >= 7) {
    const stem = base.slice(0, -2);
    forms.add(stem);
    forms.add(`${stem}e`);
    if (stem.length >= 5 && stem[stem.length - 1] === stem[stem.length - 2]) {
      forms.add(stem.slice(0, -1));
    }
  }
  if (base.endsWith('ic') && base.length >= 6) {
    const stem = base.slice(0, -2);
    forms.add(`${stem}y`);
    forms.add(`${stem}ical`);
  }
  if (base.endsWith('etic') && base.length >= 9) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}y`);
  }

  // Reverse derivations: -ment, -ence/-ent, -ance/-ant
  if (base.endsWith('ment') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(stem);
    forms.add(`${stem}e`);
  }
  if (base.endsWith('ence') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}ent`);
    forms.add(`${stem}ently`);
  }
  if (base.endsWith('ent') && base.length >= 7) {
    const stem = base.slice(0, -3);
    forms.add(`${stem}ence`);
  }
  if (base.endsWith('ance') && base.length >= 8) {
    const stem = base.slice(0, -4);
    forms.add(`${stem}ant`);
  }
  if (base.endsWith('ant') && base.length >= 7) {
    const stem = base.slice(0, -3);
    forms.add(`${stem}ance`);
  }

  // Reverse derivations: -ily / -ly
  if (base.endsWith('ily') && base.length >= 7) {
    forms.add(`${base.slice(0, -3)}y`);
  }
  if (base.endsWith('ly') && base.length >= 6) {
    const stem = base.slice(0, -2);
    forms.add(stem);
    forms.add(`${stem}e`);
    if (base.endsWith('bly') && base.length >= 7) {
      forms.add(`${base.slice(0, -1)}e`);
    }
  }
}

function buildInflectionVariants(word: string): Set<string> {
  const forms = new Set<string>([word]);
  if (word.length < 4) {
    return forms;
  }

  addDerivationalVariants(word, forms);

  // Also normalize pluralized derived nouns (e.g., "collaborations" -> "collaboration" -> "collaborate")
  if (word.endsWith('s') && !word.endsWith('ss') && word.length >= 6) {
    addDerivationalVariants(word.slice(0, -1), forms);
  }

  return forms;
}

function matchesWordByInflection(targetToken: string, spokenToken: string): boolean {
  if (targetToken === spokenToken) return true;
  if (targetToken.length < 4 || spokenToken.length < 4) return false;

  const targetForms = buildInflectionVariants(targetToken);
  if (targetForms.has(spokenToken)) return true;

  const spokenForms = buildInflectionVariants(spokenToken);
  for (const form of spokenForms) {
    if (targetForms.has(form)) {
      return true;
    }
  }

  return false;
}

/**
 * Verifies whether a student's Whisper transcript matches a target vocabulary
 * word or short phrase with gentle inflection and accent/spelling tolerance.
 * Strictly rejects empty or silence-only transcripts.
 */
export function matchSpokenVocabularyWord(
  targetWord: string,
  transcript: string
): { matched: boolean; normalizedTranscript: string } {
  const normalizedTranscript = normalizeSpokenText(transcript);
  const normalizedTarget = normalizeSpokenText(targetWord);

  if (!transcript.trim() || !normalizedTranscript || !normalizedTarget) {
    return { matched: false, normalizedTranscript };
  }

  // 1. Exact whole-word or whole-phrase match
  if (` ${normalizedTranscript} `.includes(` ${normalizedTarget} `)) {
    return { matched: true, normalizedTranscript };
  }

  const targetTokens = normalizedTarget.split(' ').filter(Boolean);
  const spokenTokens = normalizedTranscript.split(' ').filter(Boolean);

  if (targetTokens.length === 1) {
    const targetToken = targetTokens[0]!;

    // 2. Minor inflection/stem match for words >= 4 chars
    if (targetToken.length >= 4) {
      for (const token of spokenTokens) {
        if (matchesWordByInflection(targetToken, token)) {
          return { matched: true, normalizedTranscript };
        }
      }
    }

    // 3. Gentle Levenshtein distance <= 1 for single words >= 5 chars
    if (targetToken.length >= 5) {
      for (const token of spokenTokens) {
        if (
          Math.abs(token.length - targetToken.length) <= 1 &&
          levenshteinDistance(targetToken, token) <= 1
        ) {
          return { matched: true, normalizedTranscript };
        }
      }
    }

    return { matched: false, normalizedTranscript };
  }

  // Multi-word phrase: allow minor inflection match on words >= 4 chars in contiguous span
  if (spokenTokens.length >= targetTokens.length) {
    for (let start = 0; start <= spokenTokens.length - targetTokens.length; start += 1) {
      let allMatched = true;
      for (let offset = 0; offset < targetTokens.length; offset += 1) {
        const expected = targetTokens[offset]!;
        const actual = spokenTokens[start + offset]!;
        if (!matchesWordByInflection(expected, actual)) {
          allMatched = false;
          break;
        }
      }
      if (allMatched) {
        return { matched: true, normalizedTranscript };
      }
    }
  }

  return { matched: false, normalizedTranscript };
}
