import { type NextRequest, NextResponse } from 'next/server';
import {
  checkLoginRateLimit,
  checkSameOrigin,
  clearFailedLogins,
  createSessionToken,
  getClientIp,
  getSessionTtlSeconds,
  isAuthEnabled,
  recordFailedLogin,
  SESSION_COOKIE_NAME,
  shouldUseSecureCookie,
  verifyPasscode,
} from '@/lib/auth';

export async function POST(request: NextRequest) {
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  if (!isAuthEnabled()) {
    return NextResponse.json(
      { authenticated: true, authRequired: false },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const clientIp = getClientIp(request);
  const rate = checkLoginRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Try again in ${rate.retryAfterSec} seconds.` },
      {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(rate.retryAfterSec),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const passcode =
    body && typeof body === 'object' && typeof (body as Record<string, unknown>).passcode === 'string'
      ? ((body as Record<string, unknown>).passcode as string)
      : '';

  const expected = process.env.APP_PASSWORD ?? '';
  if (!passcode || !verifyPasscode(passcode, expected)) {
    recordFailedLogin(clientIp);
    return NextResponse.json(
      { error: 'Incorrect passcode.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  clearFailedLogins(clientIp);
  const token = createSessionToken();
  const response = NextResponse.json(
    { authenticated: true, authRequired: true },
    { headers: { 'Cache-Control': 'no-store' } },
  );

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    maxAge: getSessionTtlSeconds(),
  });

  return response;
}
