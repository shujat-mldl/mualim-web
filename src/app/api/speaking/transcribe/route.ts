import { NextResponse } from 'next/server';
import {
  getGroqClient,
  GROQ_MODELS,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqResilience,
} from '@/lib/groq/client';
import {
  transcribeResponseSchema,
  whisperVerboseResponseSchema,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import {
  computeVerifiedSpeechSec,
  computeWhisperAcousticTelemetry,
  isWhisperSilenceHallucination,
  validateAudioUpload,
} from '@/lib/speaking/helpers';

const MAX_TRANSCRIBES_PER_HOUR = 60;
const HOUR_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speaking-transcribe:${auth.userId}`,
    MAX_TRANSCRIBES_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly speaking turn limit. Your recording is safe — please try again in about ${minutes} minute${minutes > 1 ? 's' : ''}.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Expected multipart/form-data containing an audio file.' },
      { status: 400 }
    );
  }

  const audioEntry = formData.get('audio');
  if (!(audioEntry instanceof File)) {
    return NextResponse.json(
      { error: 'Missing recorded audio file in upload.' },
      { status: 400 }
    );
  }

  const validation = validateAudioUpload(audioEntry.size, audioEntry.type);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error },
      { status: validation.status }
    );
  }

  const rawClientDuration = formData.get('clientDurationSec');
  let clientDurationSec: number | undefined;
  if (typeof rawClientDuration === 'string' && rawClientDuration.trim()) {
    const parsedNum = Number(rawClientDuration);
    if (Number.isFinite(parsedNum) && parsedNum > 0) {
      clientDurationSec = Math.min(120, Math.round(parsedNum));
    }
  }

  const rawVadPhonationRatio = formData.get('vadPhonationRatio');
  let vadPhonationRatio: number | undefined;
  if (
    typeof rawVadPhonationRatio === 'string' &&
    rawVadPhonationRatio.trim()
  ) {
    const parsedRatio = Number(rawVadPhonationRatio);
    if (
      Number.isFinite(parsedRatio) &&
      parsedRatio >= 0 &&
      parsedRatio <= 1
    ) {
      vadPhonationRatio = parsedRatio;
    }
  }

  const rawVadSampledFrames = formData.get('vadSampledFrames');
  let vadSampledFrames: number | undefined;
  if (typeof rawVadSampledFrames === 'string' && rawVadSampledFrames.trim()) {
    const parsedFrames = Number(rawVadSampledFrames);
    if (Number.isFinite(parsedFrames) && parsedFrames >= 0) {
      vadSampledFrames = Math.floor(parsedFrames);
    }
  }

  const isVerifiedVadSilence =
    vadSampledFrames !== undefined &&
    vadSampledFrames >= 12 &&
    vadPhonationRatio !== undefined &&
    vadPhonationRatio < 0.02;

  if (!process.env.GROQ_API_KEY) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Speech transcription service is not configured. Your recording is preserved — please notify your lab teacher.',
        },
        { status: 503 }
      );
    }

    if (isVerifiedVadSilence) {
      const silentPayload = transcribeResponseSchema.parse({
        transcript: '',
        verifiedDurationSec: 0,
      });
      return NextResponse.json(silentPayload, { status: 200 });
    }

    const rawPreviewTarget = formData.get('previewTargetText');
    const previewTranscript =
      typeof rawPreviewTarget === 'string' && rawPreviewTarget.trim().length > 0
        ? rawPreviewTarget.trim().slice(0, 400)
        : 'Last winter our cohort visited Lahore Fort and walked across the main courtyard to admire the preserved Mughal arches.';
    const verifiedDurationSec = computeVerifiedSpeechSec(
      undefined,
      previewTranscript,
      clientDurationSec ?? 7
    );
    const acousticTelemetry =
      verifiedDurationSec > 0
        ? computeWhisperAcousticTelemetry({
            transcript: previewTranscript,
            verifiedDurationSec,
            clientDurationSec: clientDurationSec ?? 7,
            vadPhonationRatio,
          })
        : undefined;

    const payload = transcribeResponseSchema.parse({
      transcript: previewTranscript,
      verifiedDurationSec,
      ...(acousticTelemetry ? { acousticTelemetry } : {}),
    });
    return NextResponse.json(payload, { status: 200 });
  }

  if (isVerifiedVadSilence) {
    const silentPayload = transcribeResponseSchema.parse({
      transcript: '',
      verifiedDurationSec: 0,
    });
    return NextResponse.json(silentPayload, { status: 200 });
  }

  try {
    const groq = getGroqClient();

    const rawWhisper: unknown = await withGroqResilience(
      (signal) =>
        groq.audio.transcriptions.create(
          {
            file: audioEntry,
            model: GROQ_MODELS.whisper,
            language: 'en',
            response_format: 'verbose_json',
            temperature: 0,
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.whisper
    );

    const parsedWhisper = whisperVerboseResponseSchema.safeParse(rawWhisper);
    if (!parsedWhisper.success) {
      return NextResponse.json(
        {
          error:
            'Received an unexpected transcription response. Click Retry Upload to try again without re-speaking.',
        },
        { status: 502 }
      );
    }

    const transcript = parsedWhisper.data.text.trim();
    if (
      isWhisperSilenceHallucination({
        transcript,
        segments: parsedWhisper.data.segments,
        vadPhonationRatio,
        vadSampledFrames,
      })
    ) {
      const silentPayload = transcribeResponseSchema.parse({
        transcript: '',
        verifiedDurationSec: 0,
      });
      return NextResponse.json(silentPayload, { status: 200 });
    }

    const verifiedDurationSec = computeVerifiedSpeechSec(
      parsedWhisper.data.segments,
      transcript,
      clientDurationSec
    );
    const acousticTelemetry =
      verifiedDurationSec > 0
        ? computeWhisperAcousticTelemetry({
            segments: parsedWhisper.data.segments,
            transcript,
            verifiedDurationSec,
            clientDurationSec,
            vadPhonationRatio,
          })
        : undefined;

    const payload = transcribeResponseSchema.parse({
      transcript: verifiedDurationSec > 0 ? transcript : '',
      verifiedDurationSec,
      ...(acousticTelemetry ? { acousticTelemetry } : {}),
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    logSanitizedGroqError('/api/speaking/transcribe', error);
    return NextResponse.json(
      {
        error:
          'Could not reach the speech transcription service (school Wi-Fi or timeout). Your recorded turn is still saved — click Retry Upload.',
      },
      { status: 503 }
    );
  }
}
