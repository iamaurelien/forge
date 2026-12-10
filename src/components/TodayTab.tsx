'use client';

import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  displayToKg,
  formatDisplayDate,
  formatDuration,
  formatNumber,
  formatWeight,
  kgToDisplay,
} from '@/lib/config';
import type { RecentExercise, WeightUnit, Workout, WorkoutInput } from '@/lib/types';

interface StarterPreset {
  exercise: string;
  sets: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
}

const STARTER_PRESETS: StarterPreset[] = [
  { exercise: 'Jump Rope', sets: 3, reps: 50, weightKg: null, durationSec: 180 },
  { exercise: 'Kettlebell Swing', sets: 3, reps: 20, weightKg: 12, durationSec: null },
  { exercise: 'Goblet Squat', sets: 3, reps: 15, weightKg: 12, durationSec: null },
  { exercise: 'Dumbbell Overhead Press', sets: 3, reps: 12, weightKg: 10, durationSec: null },
  { exercise: 'Dumbbell Row', sets: 3, reps: 12, weightKg: 10, durationSec: null },
  { exercise: 'Push-ups', sets: 3, reps: 15, weightKg: null, durationSec: null },
];

interface TodayTabProps {
  todayIso: string;
  locale: string;
  unit: WeightUnit;
  workouts: Workout[];
  recentExercises: RecentExercise[];
  onCreate: (input: WorkoutInput) => Promise<void>;
  onEdit: (workout: Workout) => void;
  onDelete: (id: number) => Promise<void>;
}

export function TodayTab({
  todayIso,
  locale,
  unit,
  workouts,
  recentExercises,
  onCreate,
  onEdit,
  onDelete,
}: TodayTabProps) {
  const [performedOn, setPerformedOn] = useState(todayIso);
  const [exercise, setExercise] = useState('');
  const [sets, setSets] = useState('1');
  const [reps, setReps] = useState('20');
  const [weight, setWeight] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const quickExercises = useMemo(() => {
    const seen = new Set<string>();
    const merged: Array<{
      exercise: string;
      sets: number;
      reps: number | null;
      weightKg: number | null;
      durationSec: number | null;
      isRecent: boolean;
    }> = [];

    for (const item of recentExercises.slice(0, 8)) {
      const key = item.exercise.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        exercise: item.exercise,
        sets: item.lastSets,
        reps: item.lastReps,
        weightKg: item.lastWeightKg,
        durationSec: item.lastDurationSec,
        isRecent: true,
      });
    }

    if (merged.length < 6) {
      for (const preset of STARTER_PRESETS) {
        const key = preset.exercise.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push({ ...preset, isRecent: false });
        if (merged.length >= 6) break;
      }
    }

    return merged;
  }, [recentExercises]);

  const todayWorkouts = useMemo(
    () => workouts.filter((w) => w.performedOn === performedOn),
    [workouts, performedOn],
  );

  const todayTotals = useMemo(() => {
    let totalReps = 0;
    let totalVolumeKg = 0;
    for (const w of todayWorkouts) {
      const r = w.sets * (w.reps ?? 0);
      totalReps += r;
      totalVolumeKg += r * (w.weightKg ?? 0);
    }
    return { totalReps, totalVolumeKg };
  }, [todayWorkouts]);

  function applyQuickPick(item: {
    exercise: string;
    sets: number;
    reps: number | null;
    weightKg: number | null;
    durationSec: number | null;
  }) {
    setExercise(item.exercise);
    setSets(String(item.sets));
    setReps(item.reps !== null ? String(item.reps) : '');
    setWeight(item.weightKg !== null ? String(kgToDisplay(item.weightKg, unit)) : '');
    setDurationSec(item.durationSec !== null ? String(item.durationSec) : '');
    setError(null);
  }

  function stepInt(current: string, delta: number, min: number, setter: (v: string) => void) {
    const parsed = Number.parseInt(current || '0', 10);
    const next = Math.max(min, (Number.isFinite(parsed) ? parsed : 0) + delta);
    setter(String(next));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const trimmedExercise = exercise.trim();
    if (!trimmedExercise) {
      setError('Pick an exercise above or enter a name.');
      return;
    }

    const parsedSets = Number.parseInt(sets || '1', 10);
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

    setSubmitting(true);
    setError(null);

    try {
      await onCreate({
        performedOn,
        exercise: trimmedExercise,
        sets: parsedSets,
        reps: parsedReps,
        weightKg: parsedWeight === null ? null : displayToKg(parsedWeight, unit),
        durationSec: parsedDuration,
        notes: notes.trim() ? notes.trim() : null,
      });
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log workout.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick-log composer */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="mb-3.5 flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">Log session</h2>
          <input
            aria-label="Workout date"
            type="date"
            value={performedOn}
            onChange={(e) => setPerformedOn(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] tabular-nums"
          />
        </div>

        {/* Recent / quick exercise chips */}
        <div className="mb-4">
          <p className="mb-2 text-xs text-[var(--ink-muted)]">
            {recentExercises.length > 0 ? 'Recent exercises (tap to prefill)' : 'Starter exercises'}
          </p>
          <div className="flex flex-wrap gap-2">
            {quickExercises.map((item) => {
              const selected = exercise.trim().toLowerCase() === item.exercise.toLowerCase();
              return (
                <button
                  key={item.exercise}
                  type="button"
                  onClick={() => applyQuickPick(item)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors ${
                    selected
                      ? 'border-[var(--accent-forge)] bg-[var(--accent-forge)]/15 text-[var(--accent-forge)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {item.exercise}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="exercise-input"
              className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
            >
              Exercise
            </label>
            <input
              id="exercise-input"
              type="text"
              required
              maxLength={120}
              value={exercise}
              onChange={(e) => setExercise(e.target.value)}
              placeholder="e.g. Kettlebell Swing, Jump Rope"
              className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Sets stepper */}
            <div>
              <label htmlFor="sets-input" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Sets
              </label>
              <div className="flex h-12 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  aria-label="Decrease sets"
                  onClick={() => stepInt(sets, -1, 1, setSets)}
                  className="flex h-full w-11 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="sets-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  value={sets}
                  onChange={(e) => setSets(e.target.value)}
                  className="h-full w-full bg-transparent text-center text-base font-semibold text-[var(--ink-primary)] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase sets"
                  onClick={() => stepInt(sets, 1, 1, setSets)}
                  className="flex h-full w-11 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Reps stepper */}
            <div>
              <label htmlFor="reps-input" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
                Reps
              </label>
              <div className="flex h-12 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  aria-label="Decrease reps by 5"
                  onClick={() => stepInt(reps, -5, 0, setReps)}
                  className="flex h-full w-11 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="reps-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="0"
                  className="h-full w-full bg-transparent text-center text-base font-semibold text-[var(--ink-primary)] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase reps by 5"
                  onClick={() => stepInt(reps, 5, 0, setReps)}
                  className="flex h-full w-11 items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weight */}
            <div>
              <label
                htmlFor="weight-input"
                className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
              >
                Weight ({unit})
              </label>
              <input
                id="weight-input"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Bodyweight"
                className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] tabular-nums"
              />
            </div>

            {/* Duration */}
            <div>
              <label
                htmlFor="duration-input"
                className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
              >
                Duration (sec)
              </label>
              <input
                id="duration-input"
                type="number"
                inputMode="numeric"
                min={0}
                value={durationSec}
                onChange={(e) => setDurationSec(e.target.value)}
                placeholder="Optional"
                className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="notes-input" className="mb-1 block text-xs font-medium text-[var(--ink-muted)]">
              Notes
            </label>
            <input
              id="notes-input"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional cue, grip, or rest time"
              className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded-xl bg-[var(--accent-forge)] text-base font-semibold text-[var(--accent-forge-ink)] transition-colors hover:bg-[var(--accent-forge-hover)] disabled:opacity-50"
          >
            {submitting ? 'Logging...' : 'Log workout'}
          </button>
        </form>
      </section>

      {/* Selected date summary */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            {performedOn === todayIso
              ? 'Logged today'
              : `Logged on ${formatDisplayDate(performedOn, locale)}`}
          </h2>
          {todayWorkouts.length > 0 && (
            <div className="flex items-center gap-3 text-xs font-medium text-[var(--ink-muted)] tabular-nums">
              <span>{formatNumber(todayTotals.totalReps, locale)} reps</span>
              {todayTotals.totalVolumeKg > 0 && (
                <span>{formatWeight(todayTotals.totalVolumeKg, unit, locale)}</span>
              )}
            </div>
          )}
        </div>

        {todayWorkouts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-5 py-7 text-center">
            <p className="text-sm text-[var(--ink-secondary)]">No sets logged for this day yet.</p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Pick an exercise above to record your first set.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {todayWorkouts.map((w) => {
              const totalReps = w.sets * (w.reps ?? 0);
              const volumeKg = totalReps * (w.weightKg ?? 0);
              const confirming = confirmDeleteId === w.id;

              return (
                <li
                  key={w.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">{w.exercise}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)] tabular-nums">
                        <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-medium">
                          {w.reps !== null
                            ? `${w.sets} × ${w.reps}`
                            : `${w.sets} set${w.sets > 1 ? 's' : ''}`}
                        </span>
                        {w.weightKg !== null && w.weightKg > 0 && (
                          <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-medium text-[var(--accent-forge)]">
                            {formatWeight(w.weightKg, unit, locale)}
                          </span>
                        )}
                        {w.durationSec !== null && w.durationSec > 0 && (
                          <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
                            {formatDuration(w.durationSec)}
                          </span>
                        )}
                        {volumeKg > 0 && (
                          <span className="text-[var(--ink-muted)]">
                            Vol. {formatWeight(volumeKg, unit, locale)}
                          </span>
                        )}
                      </div>
                      {w.notes && <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{w.notes}</p>}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void onDelete(w.id);
                            }}
                            className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 rounded-lg border border-[var(--border-strong)] px-2 text-xs text-[var(--ink-secondary)]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label={`Edit ${w.exercise}`}
                            onClick={() => onEdit(w)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${w.exercise}`}
                            onClick={() => setConfirmDeleteId(w.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
