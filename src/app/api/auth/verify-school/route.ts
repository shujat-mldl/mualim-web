import { NextResponse } from 'next/server';
import {
  verifySchoolRequestSchema,
  verifySchoolResponseSchema,
} from '@/lib/groq/schemas';
import {
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';

const LOCAL_PREVIEW_SCHOOLS: Record<
  string,
  { id: string; code: string; name: string; sharedLabTimeoutSec: number }
> = {
  'LHR-094': {
    id: '00000000-0000-4000-8000-000000000094',
    code: 'LHR-094',
    name: 'Model Secondary School, Lahore',
    sharedLabTimeoutSec: 600,
  },
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = verifySchoolRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Please enter a valid school code.',
      },
      { status: 400 }
    );
  }

  const { schoolCode } = parsed.data;

  if (
    !isSupabaseServerConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'School verification service is not configured. Please contact your administrator.',
        },
        { status: 503 }
      );
    }

    const previewSchool = LOCAL_PREVIEW_SCHOOLS[schoolCode];
    if (!previewSchool) {
      return NextResponse.json(
        {
          error:
            'School code not recognized. Use LHR-094 for local development preview or configure Supabase credentials.',
        },
        { status: 404 }
      );
    }

    const validated = verifySchoolResponseSchema.parse(previewSchool);
    return NextResponse.json(validated, { status: 200 });
  }

  try {
    const supabase = createSupabaseServiceRoleClient();
    const { data, error } = await supabase
      .from('schools')
      .select('id, code, name, shared_lab_timeout_sec')
      .eq('code', schoolCode)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: 'Unable to verify school code right now. Please retry.' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'No school found for that code. Check with your lab teacher.' },
        { status: 404 }
      );
    }

    const safeProjection = verifySchoolResponseSchema.parse({
      id: data.id,
      code: data.code,
      name: data.name,
      sharedLabTimeoutSec: data.shared_lab_timeout_sec,
    });

    return NextResponse.json(safeProjection, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'School verification service is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
