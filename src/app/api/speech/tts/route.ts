import { NextResponse } from 'next/server';
import {
  getGroqClient,
  GROQ_MODELS,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqResilience,
} from '@/lib/groq/client';
import { ttsRequestSchema } from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import {
  concatenatePcmWavBuffers,
  formatChunkForOrpheusPrompt,
  normalizeTextForNaturalSpeech,
  splitTextIntoOrpheusChunks,
} from '@/lib/speech/normalize-tts';

const MAX_TTS_PER_HOUR = 120;
const HOUR_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `speech-tts:${auth.userId}`,
    MAX_TTS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Speech synthesis rate limit reached. Falling back to device voice.',
        reason: 'rate_limited',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid TTS request payload.',
      },
      { status: 400 }
    );
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      {
        error: 'Natural speech synthesis is not configured.',
        reason: 'missing_api_key',
      },
      {
        status: 503,
        headers: { 'X-TTS-Fallback-Reason': 'missing_api_key' },
      }
    );
  }

  const { text, voice } = parsed.data;
  const normalized = normalizeTextForNaturalSpeech(text);
  const chunks = splitTextIntoOrpheusChunks(normalized);
  if (chunks.length === 0) {
    return NextResponse.json(
      { error: 'Text contains no speakable words.' },
      { status: 400 }
    );
  }

  try {
    const groq = getGroqClient();
    const chunkBuffers: ArrayBuffer[] = [];

    for (const chunk of chunks) {
      const chunkBuffer = await withGroqResilience(async (signal) => {
        const speechResponse = await groq.audio.speech.create(
          {
            model: GROQ_MODELS.tts,
            input: formatChunkForOrpheusPrompt(chunk),
            voice,
            response_format: 'wav',
          },
          { signal }
        );
        const buffer = await speechResponse.arrayBuffer();
        if (buffer.byteLength === 0) {
          throw new Error('Empty audio buffer returned by Groq Orpheus TTS.');
        }
        return buffer;
      }, GROQ_TIMEOUTS_MS.tts);

      chunkBuffers.push(chunkBuffer);
    }

    const wavArrayBuffer = concatenatePcmWavBuffers(chunkBuffers, 130);

    return new Response(wavArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    logSanitizedGroqError('/api/speech/tts', error);
    const errText =
      error instanceof Error
        ? `${error.name} ${error.message}`.toLowerCase()
        : String(error ?? '').toLowerCase();
    const reason =
      errText.includes('terms') || errText.includes('model_terms_required')
        ? 'model_terms_required'
        : errText.includes('429') || errText.includes('rate_limit')
          ? 'rate_limited'
          : 'upstream_unavailable';
    return NextResponse.json(
      {
        error: 'Natural speech synthesis is temporarily unavailable.',
        reason,
      },
      {
        status: 503,
        headers: { 'X-TTS-Fallback-Reason': reason },
      }
    );
  }
}
