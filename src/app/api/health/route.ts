import { NextResponse } from 'next/server';
import { evaluateHealthReadiness } from '@/lib/health';

export const dynamic = 'force-dynamic';

export function GET() {
  const { httpStatus, payload } = evaluateHealthReadiness(process.env);

  return NextResponse.json(payload, {
    status: httpStatus,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
