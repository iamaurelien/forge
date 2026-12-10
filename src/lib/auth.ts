import crypto from 'node:crypto';
import { type NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'forge_session';

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 8;

interface RateEntry {
  attempts: number[];
}

const loginAttempts = new Map<string, RateEntry>();

export function isAuthEnabled(): boolean {
  return Boolean(process.env.APP_PASSWORD && process.env.APP_PASSWORD.length > 0);
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  // Derive a fallback key from APP_PASSWORD only when SESSION_SECRET is omitted in dev.
  const password = process.env.APP_PASSWORD ?? 'forge-dev-only';
  return crypto.createHash('sha256').update(`forge-session-key:${password}`).digest('hex');
}

export function getSessionTtlSeconds(): number {
  const days = Number.parseInt(process.env.SESSION_TTL_DAYS ?? '30', 10);
  const clamped = Number.isFinite(days) && days >= 1 && days <= 365 ? days : 30;
  return clamped * 24 * 60 * 60;
}

export function shouldUseSecureCookie(): boolean {
  const explicit = process.env.COOKIE_SECURE?.trim().toLowerCase();
  if (explicit === 'true' || explicit === '1') return true;
  if (explicit === 'false' || explicit === '0') return false;
  return process.env.NODE_ENV === 'production';
}

export function verifyPasscode(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(nowMs: number = Date.now()): string {
  const expiresAt = Math.floor(nowMs / 1000) + getSessionTtlSeconds();
  const nonce = crypto.randomBytes(16).toString('base64url');
  const payload = `${expiresAt}.${nonce}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined, nowMs: number = Date.now()): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expiresStr, nonce, sig] = parts;
  if (!expiresStr || !nonce || !sig) return false;

  const expiresAt = Number.parseInt(expiresStr, 10);
  if (!Number.isFinite(expiresAt) || expiresAt <= Math.floor(nowMs / 1000)) {
    return false;
  }

  const payload = `${expiresStr}.${nonce}`;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function isRequestAuthenticated(request: NextRequest): boolean {
  if (!isAuthEnabled()) return true;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function requireAuth(request: NextRequest): NextResponse | null {
  if (isRequestAuthenticated(request)) {
    return null;
  }
  return NextResponse.json(
    { error: 'Authentication required.' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function checkSameOrigin(request: NextRequest): NextResponse | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  const host = request.headers.get('host');
  if (!host) return null;
  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      return NextResponse.json(
        { error: 'Cross-origin request rejected.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid Origin header.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return null;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'local';
}

export function checkLoginRateLimit(
  clientKey: string,
  nowMs: number = Date.now(),
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = nowMs - RATE_WINDOW_MS;
  const existing = loginAttempts.get(clientKey);
  const recent = existing ? existing.attempts.filter((ts) => ts > cutoff) : [];

  if (recent.length >= RATE_MAX_ATTEMPTS) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - nowMs) / 1000));
    loginAttempts.set(clientKey, { attempts: recent });
    return { allowed: false, retryAfterSec };
  }

  loginAttempts.set(clientKey, { attempts: recent });
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(clientKey: string, nowMs: number = Date.now()): void {
  const cutoff = nowMs - RATE_WINDOW_MS;
  const existing = loginAttempts.get(clientKey);
  const recent = existing ? existing.attempts.filter((ts) => ts > cutoff) : [];
  recent.push(nowMs);
  loginAttempts.set(clientKey, { attempts: recent });
}

export function clearFailedLogins(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

export function resetRateLimiterForTests(): void {
  loginAttempts.clear();
}
