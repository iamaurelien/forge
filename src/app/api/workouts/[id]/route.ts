import { type NextRequest, NextResponse } from 'next/server';
import { checkSameOrigin, requireAuth } from '@/lib/auth';
import { parseWorkoutId, validateWorkoutInput } from '@/lib/validation';
import { deleteWorkout, updateWorkout } from '@/lib/workouts';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const { id: rawId } = await context.params;
  const id = parseWorkoutId(rawId);
  if (id === null) {
    return NextResponse.json(
      { error: 'Invalid workout id.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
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

  const parsed = validateWorkoutInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const workout = await updateWorkout(id, parsed.data);
    if (!workout) {
      return NextResponse.json(
        { error: 'Workout not found.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json({ workout }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/workouts PATCH]', err instanceof Error ? err.message : 'Unexpected error');
    return NextResponse.json(
      { error: 'Could not update workout.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const { id: rawId } = await context.params;
  const id = parseWorkoutId(rawId);
  if (id === null) {
    return NextResponse.json(
      { error: 'Invalid workout id.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const deleted = await deleteWorkout(id);
    if (!deleted) {
      return NextResponse.json(
        { error: 'Workout not found.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json({ deleted: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/workouts DELETE]', err instanceof Error ? err.message : 'Unexpected error');
    return NextResponse.json(
      { error: 'Could not delete workout.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
