import { NextResponse } from 'next/server';
import { isAuthEnabled } from '@/lib/auth';
import { isDemoMode } from '@/lib/config';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      mode: isDemoMode() ? 'demo' : 'neon',
      authRequired: isAuthEnabled(),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
