import { type NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getPublicConfig, getTodayIsoDate } from '@/lib/config';
import { computeStatsSummary } from '@/lib/stats';
import { listDailyRollups, listWorkouts } from '@/lib/workouts';

export async function GET(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const config = getPublicConfig();
  const todayIso = getTodayIsoDate(config.timeZone);

  try {
    const [workouts, dailyRollups] = await Promise.all([listWorkouts({ limit: 2000 }), listDailyRollups()]);
    const stats = computeStatsSummary(workouts, dailyRollups, todayIso, config.locale, 8);
    return NextResponse.json({ stats }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/stats GET]', err instanceof Error ? err.message : 'Unexpected error');
    return NextResponse.json(
      { error: 'Could not compute workout stats.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
