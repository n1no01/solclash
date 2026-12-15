import { NextResponse } from 'next/server';
import { ACTIONS_CORS_HEADERS } from '@/lib/actions';

/** Tells blink clients that /challenge/<player> links on this site have a matching Action API. */
export function GET() {
  return NextResponse.json(
    { rules: [{ pathPattern: '/challenge/*', apiPath: '/api/actions/challenge/*' }] },
    { headers: ACTIONS_CORS_HEADERS }
  );
}
export const OPTIONS = () => new NextResponse(null, { status: 204, headers: ACTIONS_CORS_HEADERS });
