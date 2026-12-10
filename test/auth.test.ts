import { afterEach, describe, expect, it } from 'vitest';
import {
  checkLoginRateLimit,
  createSessionToken,
  recordFailedLogin,
  resetRateLimiterForTests,
  verifyPasscode,
  verifySessionToken,
} from '@/lib/auth';

describe('auth security primitives', () => {
  const originalPassword = process.env.APP_PASSWORD;
  const originalSecret = process.env.SESSION_SECRET;

  afterEach(() => {
    process.env.APP_PASSWORD = originalPassword;
    process.env.SESSION_SECRET = originalSecret;
    resetRateLimiterForTests();
  });

  it('verifies passcodes in constant time', () => {
    expect(verifyPasscode('correct-horse-battery', 'correct-horse-battery')).toBe(true);
    expect(verifyPasscode('wrong-pass', 'correct-horse-battery')).toBe(false);
    expect(verifyPasscode('', 'correct-horse-battery')).toBe(false);
  });

  it('signs, validates, rejects tampered and expired session tokens', () => {
    process.env.APP_PASSWORD = 'demo-pass-for-unit-test';
    process.env.SESSION_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    const now = Date.UTC(2026, 11, 7, 12, 0, 0);
    const token = createSessionToken(now);

    expect(verifySessionToken(token, now + 60_000)).toBe(true);
    expect(verifySessionToken(`${token}tampered`, now + 60_000)).toBe(false);
    expect(verifySessionToken(token, now + 40 * 24 * 60 * 60 * 1000)).toBe(false);
    expect(verifySessionToken(undefined, now)).toBe(false);
  });

  it('rate-limits repeated failed login attempts per IP', () => {
    const ip = '203.0.113.10';
    const base = Date.UTC(2026, 11, 7, 12, 0, 0);

    for (let i = 0; i < 8; i++) {
      expect(checkLoginRateLimit(ip, base + i * 1000).allowed).toBe(true);
      recordFailedLogin(ip, base + i * 1000);
    }

    const blocked = checkLoginRateLimit(ip, base + 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // Allowed again after 15-minute window expires
    const later = checkLoginRateLimit(ip, base + 16 * 60 * 1000);
    expect(later.allowed).toBe(true);
  });
});
