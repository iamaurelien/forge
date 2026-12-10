import { type NextRequest, NextResponse } from 'next/server';
import { checkSameOrigin, SESSION_COOKIE_NAME, shouldUseSecureCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const response = NextResponse.json({ authenticated: false }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    maxAge: 0,
  });
  return response;
}
