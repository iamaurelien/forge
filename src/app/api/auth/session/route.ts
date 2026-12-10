import { type NextRequest, NextResponse } from 'next/server';
import { isAuthEnabled, isRequestAuthenticated } from '@/lib/auth';
import { isDemoMode } from '@/lib/config';

export async function GET(request: NextRequest) {
  return NextResponse.json(
    {
      authenticated: isRequestAuthenticated(request),
      authRequired: isAuthEnabled(),
      mode: isDemoMode() ? 'demo' : 'neon',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
