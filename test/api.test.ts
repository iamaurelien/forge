import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as healthGet } from '@/app/api/health/route';
import { GET as statsGet } from '@/app/api/stats/route';
import { DELETE as workoutDelete, PATCH as workoutPatch } from '@/app/api/workouts/[id]/route';
import { GET as workoutsGet, POST as workoutsPost } from '@/app/api/workouts/route';
import { resetRateLimiterForTests, SESSION_COOKIE_NAME } from '@/lib/auth';
import { resetDemoStore } from '@/lib/demo-store';

describe('API route handlers (demo mode)', () => {
  const prevDemo = process.env.DEMO_MODE;
  const prevPass = process.env.APP_PASSWORD;
  const prevSecret = process.env.SESSION_SECRET;

  beforeEach(() => {
    process.env.DEMO_MODE = '1';
    delete process.env.APP_PASSWORD;
    delete process.env.SESSION_SECRET;
    resetRateLimiterForTests();
    resetDemoStore();
  });

  afterEach(() => {
    process.env.DEMO_MODE = prevDemo;
    if (prevPass === undefined) delete process.env.APP_PASSWORD;
    else process.env.APP_PASSWORD = prevPass;
    if (prevSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = prevSecret;
    resetRateLimiterForTests();
    resetDemoStore();
  });

  it('reports health status in demo mode with no-store header', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { ok: boolean; mode: string; authRequired: boolean };
    expect(body).toEqual({ ok: true, mode: 'demo', authRequired: false });
  });

  it('supports full workout CRUD lifecycle and updates stats', async () => {
    // Create
    const createReq = new NextRequest('http://localhost:3000/api/workouts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({
        performedOn: '2026-12-07',
        exercise: 'Kettlebell Clean',
        sets: 3,
        reps: 10,
        weightKg: 12,
        durationSec: null,
        notes: 'Smooth rack position',
      }),
    });
    const createRes = await workoutsPost(createReq);
    expect(createRes.status).toBe(201);
    expect(createRes.headers.get('cache-control')).toBe('no-store');
    const created = ((await createRes.json()) as { workout: { id: number; exercise: string } }).workout;
    expect(created.exercise).toBe('Kettlebell Clean');

    // Read
    const listRes = await workoutsGet(new NextRequest('http://localhost:3000/api/workouts?exercise=Clean'));
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as { workouts: Array<{ id: number }> };
    expect(listed.workouts.some((w) => w.id === created.id)).toBe(true);

    // Update
    const patchReq = new NextRequest(`http://localhost:3000/api/workouts/${created.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({
        performedOn: '2026-12-07',
        exercise: 'Kettlebell Clean',
        sets: 4,
        reps: 10,
        weightKg: 12,
        durationSec: null,
        notes: 'Added a fourth set',
      }),
    });
    const patchRes = await workoutPatch(patchReq, { params: Promise.resolve({ id: String(created.id) }) });
    expect(patchRes.status).toBe(200);
    const patched = ((await patchRes.json()) as { workout: { sets: number } }).workout;
    expect(patched.sets).toBe(4);

    // Stats endpoint reflects entries
    const statsRes = await statsGet(new NextRequest('http://localhost:3000/api/stats'));
    expect(statsRes.status).toBe(200);
    const statsPayload = (await statsRes.json()) as { stats: { totalEntries: number } };
    expect(statsPayload.stats.totalEntries).toBeGreaterThan(0);

    // Delete
    const delReq = new NextRequest(`http://localhost:3000/api/workouts/${created.id}`, {
      method: 'DELETE',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
    });
    const delRes = await workoutDelete(delReq, { params: Promise.resolve({ id: String(created.id) }) });
    expect(delRes.status).toBe(200);

    // Second delete returns 404
    const delAgain = await workoutDelete(delReq, { params: Promise.resolve({ id: String(created.id) }) });
    expect(delAgain.status).toBe(404);
  });

  it('enforces 401 when APP_PASSWORD is set and allows access after login', async () => {
    process.env.APP_PASSWORD = 'test-passcode-123';
    process.env.SESSION_SECRET = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    const unauth = await workoutsGet(new NextRequest('http://localhost:3000/api/workouts'));
    expect(unauth.status).toBe(401);

    const loginReq = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({ passcode: 'test-passcode-123' }),
    });
    const loginRes = await loginPost(loginReq);
    expect(loginRes.status).toBe(200);
    const cookie = loginRes.cookies.get(SESSION_COOKIE_NAME)?.value;
    expect(cookie).toBeTruthy();

    const authedReq = new NextRequest('http://localhost:3000/api/workouts', {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${cookie}` },
    });
    const authedRes = await workoutsGet(authedReq);
    expect(authedRes.status).toBe(200);

    const logoutRes = await logoutPost(
      new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      }),
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.cookies.get(SESSION_COOKIE_NAME)?.value).toBe('');
  });
});
