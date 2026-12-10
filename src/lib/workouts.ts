import { isDemoMode } from './config';
import { getSqlClient } from './db';
import {
  createDemoWorkout,
  deleteDemoWorkout,
  getDemoWorkoutById,
  listDemoWorkouts,
  updateDemoWorkout,
} from './demo-store';
import type { RecentExercise, Workout, WorkoutDaily, WorkoutInput } from './types';

interface DbWorkoutRow {
  id: string | number;
  performed_on: string;
  exercise: string;
  sets: number;
  reps: number | null;
  weight_kg: string | number | null;
  duration_sec: number | null;
  notes: string | null;
  created_at: string | Date;
}

interface DbWorkoutDailyRow {
  performed_on: string;
  exercise: string;
  total_reps: string | number;
  volume_kg: string | number;
}

function mapWorkoutRow(row: DbWorkoutRow): Workout {
  return {
    id: Number(row.id),
    performedOn: String(row.performed_on).slice(0, 10),
    exercise: row.exercise,
    sets: Number(row.sets),
    reps: row.reps === null || row.reps === undefined ? null : Number(row.reps),
    weightKg: row.weight_kg === null || row.weight_kg === undefined ? null : Number(row.weight_kg),
    durationSec:
      row.duration_sec === null || row.duration_sec === undefined ? null : Number(row.duration_sec),
    notes: row.notes ?? null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? ''),
  };
}

export interface ListWorkoutsFilters {
  exercise?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export async function listWorkouts(filters: ListWorkoutsFilters = {}): Promise<Workout[]> {
  const limit = Math.min(Math.max(filters.limit ?? 500, 1), 2000);

  if (isDemoMode()) {
    let items = listDemoWorkouts();
    if (filters.exercise) {
      const needle = filters.exercise.toLowerCase();
      items = items.filter((w) => w.exercise.toLowerCase().includes(needle));
    }
    if (filters.from) {
      const from = filters.from;
      items = items.filter((w) => w.performedOn >= from);
    }
    if (filters.to) {
      const to = filters.to;
      items = items.filter((w) => w.performedOn <= to);
    }
    return items.slice(0, limit);
  }

  const sql = getSqlClient();
  const exercisePattern = filters.exercise ? `%${filters.exercise}%` : null;
  const fromDate = filters.from ?? null;
  const toDate = filters.to ?? null;

  const rows = (await sql`
    select
      id,
      to_char(performed_on, 'YYYY-MM-DD') as performed_on,
      exercise,
      sets,
      reps,
      weight_kg,
      duration_sec,
      notes,
      created_at
    from public.workouts
    where (${exercisePattern}::text is null or exercise ilike ${exercisePattern})
      and (${fromDate}::date is null or performed_on >= ${fromDate}::date)
      and (${toDate}::date is null or performed_on <= ${toDate}::date)
    order by performed_on desc, id desc
    limit ${limit}
  `) as DbWorkoutRow[];

  return rows.map(mapWorkoutRow);
}

export async function getWorkoutById(id: number): Promise<Workout | null> {
  if (isDemoMode()) {
    return getDemoWorkoutById(id);
  }

  const sql = getSqlClient();
  const rows = (await sql`
    select
      id,
      to_char(performed_on, 'YYYY-MM-DD') as performed_on,
      exercise,
      sets,
      reps,
      weight_kg,
      duration_sec,
      notes,
      created_at
    from public.workouts
    where id = ${id}
    limit 1
  `) as DbWorkoutRow[];

  const row = rows[0];
  return row ? mapWorkoutRow(row) : null;
}

export async function createWorkout(input: WorkoutInput): Promise<Workout> {
  if (isDemoMode()) {
    return createDemoWorkout(input);
  }

  const sql = getSqlClient();
  const rows = (await sql`
    insert into public.workouts (
      performed_on,
      exercise,
      sets,
      reps,
      weight_kg,
      duration_sec,
      notes
    )
    values (
      ${input.performedOn}::date,
      ${input.exercise},
      ${input.sets},
      ${input.reps},
      ${input.weightKg},
      ${input.durationSec},
      ${input.notes}
    )
    returning
      id,
      to_char(performed_on, 'YYYY-MM-DD') as performed_on,
      exercise,
      sets,
      reps,
      weight_kg,
      duration_sec,
      notes,
      created_at
  `) as DbWorkoutRow[];

  const row = rows[0];
  if (!row) {
    throw new Error('Failed to create workout entry.');
  }
  return mapWorkoutRow(row);
}

export async function updateWorkout(id: number, input: WorkoutInput): Promise<Workout | null> {
  if (isDemoMode()) {
    return updateDemoWorkout(id, input);
  }

  const sql = getSqlClient();
  const rows = (await sql`
    update public.workouts
    set
      performed_on = ${input.performedOn}::date,
      exercise = ${input.exercise},
      sets = ${input.sets},
      reps = ${input.reps},
      weight_kg = ${input.weightKg},
      duration_sec = ${input.durationSec},
      notes = ${input.notes}
    where id = ${id}
    returning
      id,
      to_char(performed_on, 'YYYY-MM-DD') as performed_on,
      exercise,
      sets,
      reps,
      weight_kg,
      duration_sec,
      notes,
      created_at
  `) as DbWorkoutRow[];

  const row = rows[0];
  return row ? mapWorkoutRow(row) : null;
}

export async function deleteWorkout(id: number): Promise<boolean> {
  if (isDemoMode()) {
    return deleteDemoWorkout(id);
  }

  const sql = getSqlClient();
  const rows = (await sql`
    delete from public.workouts
    where id = ${id}
    returning id
  `) as Array<{ id: string | number }>;

  return rows.length > 0;
}

export async function listDailyRollups(): Promise<WorkoutDaily[]> {
  if (isDemoMode()) {
    const map = new Map<string, WorkoutDaily>();
    for (const w of listDemoWorkouts()) {
      const key = `${w.performedOn}::${w.exercise}`;
      const reps = w.sets * (w.reps ?? 0);
      const vol = reps * (w.weightKg ?? 0);
      const existing = map.get(key);
      if (existing) {
        existing.totalReps += reps;
        existing.volumeKg = Math.round((existing.volumeKg + vol) * 100) / 100;
      } else {
        map.set(key, {
          performedOn: w.performedOn,
          exercise: w.exercise,
          totalReps: reps,
          volumeKg: Math.round(vol * 100) / 100,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.performedOn.localeCompare(a.performedOn));
  }

  const sql = getSqlClient();
  const rows = (await sql`
    select
      to_char(performed_on, 'YYYY-MM-DD') as performed_on,
      exercise,
      total_reps,
      volume_kg
    from public.workout_daily
    order by performed_on desc, exercise asc
  `) as DbWorkoutDailyRow[];

  return rows.map((row) => ({
    performedOn: String(row.performed_on).slice(0, 10),
    exercise: row.exercise,
    totalReps: Number(row.total_reps ?? 0),
    volumeKg: Number(row.volume_kg ?? 0),
  }));
}

export function deriveRecentExercises(workouts: Workout[]): RecentExercise[] {
  const byKey = new Map<string, RecentExercise>();

  for (const w of workouts) {
    const key = w.exercise.trim().toLowerCase();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        exercise: w.exercise,
        lastPerformedOn: w.performedOn,
        lastSets: w.sets,
        lastReps: w.reps,
        lastWeightKg: w.weightKg,
        lastDurationSec: w.durationSec,
        sessionCount: 1,
      });
    } else {
      existing.sessionCount += 1;
    }
  }

  return Array.from(byKey.values());
}
