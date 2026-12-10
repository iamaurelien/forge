import { type NextRequest, NextResponse } from 'next/server';
import { checkSameOrigin, requireAuth } from '@/lib/auth';
import { isValidIsoDate, validateWorkoutInput } from '@/lib/validation';
import { createWorkout, deriveRecentExercises, listWorkouts } from '@/lib/workouts';

export async function GET(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const { searchParams } = request.nextUrl;
  const exercise = searchParams.get('exercise')?.trim() || undefined;
  const from = searchParams.get('from')?.trim() || undefined;
  const to = searchParams.get('to')?.trim() || undefined;
  const rawLimit = searchParams.get('limit');
  const limit = rawLimit ? Number.parseInt(rawLimit, 10) : undefined;

  if (from && !isValidIsoDate(from)) {
    return NextResponse.json(
      { error: 'Invalid "from" date. Use YYYY-MM-DD.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  if (to && !isValidIsoDate(to)) {
    return NextResponse.json(
      { error: 'Invalid "to" date. Use YYYY-MM-DD.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const workouts = await listWorkouts({
      exercise,
      from,
      to,
      limit: Number.isFinite(limit) ? limit : undefined,
    });
    const recentExercises = deriveRecentExercises(workouts);

    return NextResponse.json({ workouts, recentExercises }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/workouts GET]', err instanceof Error ? err.message : 'Unexpected error');
    return NextResponse.json(
      { error: 'Could not load workouts. Verify database configuration or enable demo mode.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const originError = checkSameOrigin(request);
  if (originError) return originError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const parsed = validateWorkoutInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const workout = await createWorkout(parsed.data);
    return NextResponse.json({ workout }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/workouts POST]', err instanceof Error ? err.message : 'Unexpected error');
    return NextResponse.json(
      { error: 'Could not save workout. Verify database configuration.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
