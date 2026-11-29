import { NextResponse } from 'next/server';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  buildPracticeGrammarDrillSystemPrompt,
  buildPracticeWritingDrillSystemPrompt,
} from '@/lib/groq/prompts';
import {
  practiceDrillRequestSchema,
  practiceGrammarDrillResponseSchema,
  practiceWritingDrillResponseSchema,
  type PracticeDrillRequest,
  type PracticeGrammarDrillResponse,
  type PracticeWritingDrillResponse,
} from '@/lib/groq/schemas';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';

const MAX_DRILLS_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;

function buildFallbackGrammarDrill(
  req: PracticeDrillRequest
): PracticeGrammarDrillResponse {
  const shortTopic = req.unitTitle.trim();
  return practiceGrammarDrillResponseSchema.parse({
    questions: [
      {
        id: `ai-${req.unitId}-q1`,
        prompt: `1. During yesterday's class discussion on "${shortTopic}", our group ______ two clear examples.`,
        opts: ['shared', 'share', 'sharing', 'have sharing'],
        ans: 'shared',
        explanation:
          'Use the past simple verb "shared" with a finished time expression like "yesterday".',
      },
      {
        id: `ai-${req.unitId}-q2`,
        prompt:
          '2. Choose the clearest way to connect a reason to your main point:',
        opts: [
          'Our presentation worked well because every partner practiced aloud.',
          'Our presentation worked well although every partner practiced aloud.',
          'Our presentation worked well because of every partner practiced aloud.',
          'Our presentation worked well so every partner practiced aloud before.',
        ],
        ans: 'Our presentation worked well because every partner practiced aloud.',
        explanation:
          '"Because" introduces a complete clause explaining the reason clearly.',
      },
      {
        id: `ai-${req.unitId}-q3`,
        prompt:
          '3. Which sentence uses polite, well-structured academic English?',
        opts: [
          'Could you clarify how we should organize the second section?',
          'Tell me quickly what is the second section.',
          'You clarifying the second section right now.',
          'How we organizing the second section now?',
        ],
        ans: 'Could you clarify how we should organize the second section?',
        explanation:
          '"Could you clarify..." is a polite modal request followed by standard indirect question word order.',
      },
    ],
  });
}

function buildFallbackWritingDrill(
  req: PracticeDrillRequest
): PracticeWritingDrillResponse {
  const shortTopic = req.unitTitle.trim();
  return practiceWritingDrillResponseSchema.parse({
    prompt: `Fresh Practice (${shortTopic}): Write 40–120 words explaining one meaningful school or community experience linked to "${shortTopic}". Include a clear opening, two supporting details, and a short takeaway.`,
    placeholder: `Example: Last week in our school lab, we explored ${shortTopic.toLowerCase()} by...`,
    rubricKeywords: ['because', 'however', 'example', 'clearly', 'experience'],
    sampleTip:
      'Start with one clear topic sentence, add two concrete details using consistent verb tenses, and close with what you learned.',
  });
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `practice-drill:${auth.userId}`,
    MAX_DRILLS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have generated many fresh drills this hour. You can continue with the unit drill now or try again in about ${minutes} minute${minutes > 1 ? 's' : ''}.`,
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

  const parsedRequest = practiceDrillRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ??
          'Invalid practice drill request payload.',
      },
      { status: 400 }
    );
  }

  const drillReq = parsedRequest.data;

  // Deterministic non-production fallback if GROQ_API_KEY is unset; fail closed in production
  if (!process.env.GROQ_API_KEY) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Fresh drill AI service is not configured. Please use the unit practice drill or contact your lab teacher.',
        },
        { status: 503 }
      );
    }

    const fallbackPayload =
      drillReq.mode === 'grammar'
        ? buildFallbackGrammarDrill(drillReq)
        : buildFallbackWritingDrill(drillReq);

    return NextResponse.json(fallbackPayload, { status: 200 });
  }

  try {
    const groq = getGroqClient();
    const systemPrompt =
      drillReq.mode === 'grammar'
        ? buildPracticeGrammarDrillSystemPrompt({
            unitTitle: drillReq.unitTitle,
            stage: drillReq.stage,
            focusSkills: drillReq.focusSkills,
          })
        : buildPracticeWritingDrillSystemPrompt({
            unitTitle: drillReq.unitTitle,
            stage: drillReq.stage,
            focusSkills: drillReq.focusSkills,
          });

    const variationSeed = Date.now().toString(36).slice(-5);
    const userPrompt =
      drillReq.mode === 'grammar'
        ? `Generate 3 brand-new multiple-choice grammar questions for unit "${drillReq.unitId}" (${drillReq.unitTitle}), focusing on ${drillReq.focusSkills}. Variation seed: ${variationSeed}.`
        : `Generate 1 fresh 40-120 word guided writing prompt for unit "${drillReq.unitId}" (${drillReq.unitTitle}), focusing on ${drillReq.focusSkills}. Variation seed: ${variationSeed}.`;

    const { result: completion } = await withGroqLlmFailover(
      '/api/practice/generate-drill',
      (model, signal) =>
        groq.chat.completions.create(
          {
            model,
            temperature: 0.7,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error('Empty response from Groq LLM.');
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawContent);
    } catch {
      return NextResponse.json(
        {
          error:
            'Received an unexpected drill format from the AI coach. Click Generate Fresh Drill to try again.',
        },
        { status: 502 }
      );
    }

    if (drillReq.mode === 'grammar') {
      const validated = practiceGrammarDrillResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        return NextResponse.json(
          {
            error:
              'Could not verify the generated grammar questions cleanly. Click Generate Fresh Drill to try again.',
          },
          { status: 502 }
        );
      }
      return NextResponse.json(validated.data, { status: 200 });
    }

    const validated = practiceWritingDrillResponseSchema.safeParse(rawJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            'Could not verify the generated writing prompt cleanly. Click Generate Fresh Drill to try again.',
        },
        { status: 502 }
      );
    }
    return NextResponse.json(validated.data, { status: 200 });
  } catch (error) {
    logSanitizedGroqError('/api/practice/generate-drill', error);
    return NextResponse.json(
      {
        error:
          'Could not reach the AI coach right now (school Wi-Fi or timeout). You can keep practicing the unit drill or retry in a moment.',
      },
      { status: 503 }
    );
  }
}
