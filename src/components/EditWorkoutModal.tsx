'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { displayToKg, kgToDisplay } from '@/lib/config';
import type { WeightUnit, Workout, WorkoutInput } from '@/lib/types';

interface EditWorkoutModalProps {
  workout: Workout | null;
  unit: WeightUnit;
  onClose: () => void;
  onSave: (id: number, input: WorkoutInput) => Promise<void>;
}

export function EditWorkoutModal({ workout, unit, onClose, onSave }: EditWorkoutModalProps) {
  const [performedOn, setPerformedOn] = useState('');
  const [exercise, setExercise] = useState('');
  const [sets, setSets] = useState('1');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!workout) return;
    setPerformedOn(workout.performedOn);
    setExercise(workout.exercise);
    setSets(String(workout.sets));
    setReps(workout.reps !== null ? String(workout.reps) : '');
    setWeight(workout.weightKg !== null ? String(kgToDisplay(workout.weightKg, unit)) : '');
    setDurationSec(workout.durationSec !== null ? String(workout.durationSec) : '');
    setNotes(workout.notes ?? '');
    setError(null);
  }, [workout, unit]);

  useEffect(() => {
    if (!workout) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workout, onClose]);

  if (!workout) return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!workout || saving) return;

    const trimmedExercise = exercise.trim();
    if (!trimmedExercise) {
      setError('Enter an exercise name.');
      return;
    }

    const parsedSets = Number.parseInt(sets, 10);
    if (!Number.isInteger(parsedSets) || parsedSets < 1) {
      setError('Sets must be at least 1.');
      return;
    }

    const parsedReps = reps.trim() === '' ? null : Number.parseInt(reps, 10);
    if (parsedReps !== null && (!Number.isInteger(parsedReps) || parsedReps < 0)) {
      setError('Reps must be 0 or higher.');
      return;
    }

    const parsedWeight = weight.trim() === '' ? null : Number(weight);
    if (parsedWeight !== null && (!Number.isFinite(parsedWeight) || parsedWeight < 0)) {
      setError('Weight must be 0 or higher.');
      return;
    }

    const parsedDuration = durationSec.trim() === '' ? null : Number.parseInt(durationSec, 10);
    if (parsedDuration !== null && (!Number.isInteger(parsedDuration) || parsedDuration < 0)) {
      setError('Duration must be 0 or higher.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(workout.id, {
        performedOn,
        exercise: trimmedExercise,
        sets: parsedSets,
        reps: parsedReps,
        weightKg: parsedWeight === null ? null : displayToKg(parsedWeight, unit),
        durationSec: parsedDuration,
        notes: notes.trim() ? notes.trim() : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update workout.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-workout-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="edit-workout-title" className="text-lg font-semibold text-[var(--ink-primary)]">
            Edit workout
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-exercise"
                className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
              >
                Exercise
              </label>
              <input
                id="edit-exercise"
                type="text"
                required
                value={exercise}
                onChange={(e) => setExercise(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label htmlFor="edit-date" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Date
              </label>
              <input
                id="edit-date"
                type="date"
                required
                value={performedOn}
                onChange={(e) => setPerformedOn(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="edit-sets" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Sets
              </label>
              <input
                id="edit-sets"
                type="number"
                inputMode="numeric"
                min={1}
                required
                value={sets}
                onChange={(e) => setSets(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="edit-reps" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Reps
              </label>
              <input
                id="edit-reps"
                type="number"
                inputMode="numeric"
                min={0}
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="—"
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="edit-weight" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Weight ({unit})
              </label>
              <input
                id="edit-weight"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="—"
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="edit-duration"
                className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
              >
                Duration (s)
              </label>
              <input
                id="edit-duration"
                type="number"
                inputMode="numeric"
                min={0}
                value={durationSec}
                onChange={(e) => setDurationSec(e.target.value)}
                placeholder="—"
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-notes" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
              Notes
            </label>
            <input
              id="edit-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional cue or tempo"
              className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 flex-1 rounded-xl bg-[var(--accent-forge)] text-sm font-semibold text-[var(--accent-forge-ink)] hover:bg-[var(--accent-forge-hover)] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
