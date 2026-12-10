import { getPublicConfig, getTodayIsoDate, isMockEmpty } from './config';
import type { Workout, WorkoutInput } from './types';

interface DemoState {
  nextId: number;
  workouts: Workout[];
  initializedEmpty: boolean;
}

const globalForDemo = globalThis as unknown as { __forgeDemoState?: DemoState };

function shiftIsoDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function buildFixtures(): Workout[] {
  const today = getTodayIsoDate(getPublicConfig().timeZone);
  const seed: Array<Omit<Workout, 'id' | 'createdAt'>> = [
    // Today
    {
      performedOn: today,
      exercise: 'Jump Rope',
      sets: 3,
      reps: 80,
      weightKg: null,
      durationSec: 210,
      notes: 'Warm-up cadence, steady rhythm',
    },
    {
      performedOn: today,
      exercise: 'Kettlebell Swing',
      sets: 4,
      reps: 20,
      weightKg: 12,
      durationSec: null,
      notes: 'Two-hand hip hinge',
    },
    // 1 day ago
    {
      performedOn: shiftIsoDate(today, -1),
      exercise: 'Dumbbell Overhead Press',
      sets: 4,
      reps: 12,
      weightKg: 10,
      durationSec: null,
      notes: 'Pair of 5 kg dumbbells',
    },
    {
      performedOn: shiftIsoDate(today, -1),
      exercise: 'Dumbbell Row',
      sets: 4,
      reps: 14,
      weightKg: 10,
      durationSec: null,
      notes: 'Controlled pause at top',
    },
    // 3 days ago
    {
      performedOn: shiftIsoDate(today, -3),
      exercise: 'Goblet Squat',
      sets: 4,
      reps: 15,
      weightKg: 12,
      durationSec: null,
      notes: 'Full depth, 60s rest',
    },
    {
      performedOn: shiftIsoDate(today, -3),
      exercise: 'Jump Rope',
      sets: 4,
      reps: 90,
      weightKg: null,
      durationSec: 270,
      notes: 'Alternating foot intervals',
    },
    // 6 days ago
    {
      performedOn: shiftIsoDate(today, -6),
      exercise: 'Kettlebell Swing',
      sets: 4,
      reps: 18,
      weightKg: 12,
      durationSec: null,
      notes: 'Crisp lockout',
    },
    {
      performedOn: shiftIsoDate(today, -6),
      exercise: 'Push-ups',
      sets: 3,
      reps: 16,
      weightKg: null,
      durationSec: null,
      notes: 'Tempo 2-1-1',
    },
    // 8 days ago
    {
      performedOn: shiftIsoDate(today, -8),
      exercise: 'Goblet Squat',
      sets: 3,
      reps: 15,
      weightKg: 12,
      durationSec: null,
      notes: null,
    },
    {
      performedOn: shiftIsoDate(today, -8),
      exercise: 'Dumbbell Row',
      sets: 3,
      reps: 14,
      weightKg: 10,
      durationSec: null,
      notes: null,
    },
    // 11 days ago
    {
      performedOn: shiftIsoDate(today, -11),
      exercise: 'Jump Rope',
      sets: 3,
      reps: 75,
      weightKg: null,
      durationSec: 195,
      notes: null,
    },
    {
      performedOn: shiftIsoDate(today, -11),
      exercise: 'Kettlebell Swing',
      sets: 3,
      reps: 20,
      weightKg: 12,
      durationSec: null,
      notes: null,
    },
    // 15 days ago
    {
      performedOn: shiftIsoDate(today, -15),
      exercise: 'Dumbbell Overhead Press',
      sets: 3,
      reps: 12,
      weightKg: 10,
      durationSec: null,
      notes: null,
    },
    {
      performedOn: shiftIsoDate(today, -15),
      exercise: 'Goblet Squat',
      sets: 3,
      reps: 12,
      weightKg: 12,
      durationSec: null,
      notes: null,
    },
    // 19 days ago
    {
      performedOn: shiftIsoDate(today, -19),
      exercise: 'Kettlebell Swing',
      sets: 3,
      reps: 16,
      weightKg: 12,
      durationSec: null,
      notes: null,
    },
    {
      performedOn: shiftIsoDate(today, -19),
      exercise: 'Jump Rope',
      sets: 3,
      reps: 60,
      weightKg: null,
      durationSec: 165,
      notes: null,
    },
    // 25 days ago
    {
      performedOn: shiftIsoDate(today, -25),
      exercise: 'Dumbbell Row',
      sets: 3,
      reps: 12,
      weightKg: 10,
      durationSec: null,
      notes: null,
    },
    {
      performedOn: shiftIsoDate(today, -25),
      exercise: 'Push-ups',
      sets: 3,
      reps: 12,
      weightKg: null,
      durationSec: null,
      notes: null,
    },
  ];

  return seed.map((entry, idx) => ({
    ...entry,
    id: idx + 1,
    createdAt: `${entry.performedOn}T18:${String(10 + (idx % 40)).padStart(2, '0')}:00.000Z`,
  }));
}

function getDemoState(): DemoState {
  const empty = isMockEmpty();
  if (!globalForDemo.__forgeDemoState || globalForDemo.__forgeDemoState.initializedEmpty !== empty) {
    const workouts = empty ? [] : buildFixtures();
    globalForDemo.__forgeDemoState = {
      nextId: workouts.length + 1,
      workouts,
      initializedEmpty: empty,
    };
  }
  return globalForDemo.__forgeDemoState;
}

export function resetDemoStore(customWorkouts?: Workout[]): void {
  if (customWorkouts) {
    const maxId = customWorkouts.reduce((acc, w) => Math.max(acc, w.id), 0);
    globalForDemo.__forgeDemoState = {
      nextId: maxId + 1,
      workouts: customWorkouts.map((w) => ({ ...w })),
      initializedEmpty: isMockEmpty(),
    };
    return;
  }
  globalForDemo.__forgeDemoState = undefined;
}

export function listDemoWorkouts(): Workout[] {
  const state = getDemoState();
  return [...state.workouts].sort((a, b) => {
    if (a.performedOn !== b.performedOn) return b.performedOn.localeCompare(a.performedOn);
    return b.id - a.id;
  });
}

export function getDemoWorkoutById(id: number): Workout | null {
  const state = getDemoState();
  return state.workouts.find((w) => w.id === id) ?? null;
}

export function createDemoWorkout(input: WorkoutInput): Workout {
  const state = getDemoState();
  const created: Workout = {
    id: state.nextId++,
    ...input,
    createdAt: new Date().toISOString(),
  };
  state.workouts.unshift(created);
  return created;
}

export function updateDemoWorkout(id: number, input: WorkoutInput): Workout | null {
  const state = getDemoState();
  const idx = state.workouts.findIndex((w) => w.id === id);
  if (idx === -1) return null;
  const updated: Workout = {
    ...state.workouts[idx],
    ...input,
  };
  state.workouts[idx] = updated;
  return updated;
}

export function deleteDemoWorkout(id: number): boolean {
  const state = getDemoState();
  const before = state.workouts.length;
  state.workouts = state.workouts.filter((w) => w.id !== id);
  return state.workouts.length < before;
}
