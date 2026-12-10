import type { WorkoutInput } from './types';

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function parseOptionalInt(
  raw: unknown,
  field: string,
  min: number,
  max: number,
): ValidationResult<number | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, data: null };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(num) || num < min || num > max) {
    return { ok: false, error: `${field} must be a whole number between ${min} and ${max}.` };
  }
  return { ok: true, data: num };
}

function parseOptionalWeight(raw: unknown): ValidationResult<number | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, data: null };
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 2000) {
    return { ok: false, error: 'Weight must be a number between 0 and 2000 kg.' };
  }
  return { ok: true, data: Math.round(num * 100) / 100 };
}

export function validateWorkoutInput(raw: unknown): ValidationResult<WorkoutInput> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const body = raw as Record<string, unknown>;

  const performedOn = typeof body.performedOn === 'string' ? body.performedOn.trim() : '';
  if (!isValidIsoDate(performedOn)) {
    return { ok: false, error: 'Date must use YYYY-MM-DD format.' };
  }

  const exercise = typeof body.exercise === 'string' ? body.exercise.trim().replace(/\s+/g, ' ') : '';
  if (exercise.length === 0) {
    return { ok: false, error: 'Exercise name is required.' };
  }
  if (exercise.length > 120) {
    return { ok: false, error: 'Exercise name must be 120 characters or fewer.' };
  }

  const setsRaw = body.sets === undefined || body.sets === null || body.sets === '' ? 1 : Number(body.sets);
  if (!Number.isInteger(setsRaw) || setsRaw < 1 || setsRaw > 500) {
    return { ok: false, error: 'Sets must be a whole number between 1 and 500.' };
  }

  const repsResult = parseOptionalInt(body.reps, 'Reps', 0, 100000);
  if (!repsResult.ok) return repsResult;

  const weightResult = parseOptionalWeight(body.weightKg);
  if (!weightResult.ok) return weightResult;

  const durationResult = parseOptionalInt(body.durationSec, 'Duration', 0, 86400);
  if (!durationResult.ok) return durationResult;

  let notes: string | null = null;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      return { ok: false, error: 'Notes must be text.' };
    }
    const trimmed = body.notes.trim();
    if (trimmed.length > 500) {
      return { ok: false, error: 'Notes must be 500 characters or fewer.' };
    }
    notes = trimmed.length > 0 ? trimmed : null;
  }

  return {
    ok: true,
    data: {
      performedOn,
      exercise,
      sets: setsRaw,
      reps: repsResult.data,
      weightKg: weightResult.data,
      durationSec: durationResult.data,
      notes,
    },
  };
}

export function parseWorkoutId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return id;
}
