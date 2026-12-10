'use client';

import { Pencil, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDisplayDate, formatDuration, formatNumber, formatWeight } from '@/lib/config';
import type { WeightUnit, Workout } from '@/lib/types';

interface HistoryTabProps {
  locale: string;
  unit: WeightUnit;
  workouts: Workout[];
  onEdit: (workout: Workout) => void;
  onDelete: (id: number) => Promise<void>;
  onJumpToLog: () => void;
}

interface DayGroup {
  date: string;
  entries: Workout[];
  totalReps: number;
  totalVolumeKg: number;
}

export function HistoryTab({ locale, unit, workouts, onEdit, onDelete, onJumpToLog }: HistoryTabProps) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const grouped = useMemo<DayGroup[]>(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? workouts.filter(
          (w) =>
            w.exercise.toLowerCase().includes(needle) ||
            (w.notes ? w.notes.toLowerCase().includes(needle) : false),
        )
      : workouts;

    const byDate = new Map<string, DayGroup>();
    for (const w of filtered) {
      const reps = w.sets * (w.reps ?? 0);
      const vol = reps * (w.weightKg ?? 0);
      const existing = byDate.get(w.performedOn);
      if (existing) {
        existing.entries.push(w);
        existing.totalReps += reps;
        existing.totalVolumeKg += vol;
      } else {
        byDate.set(w.performedOn, {
          date: w.performedOn,
          entries: [w],
          totalReps: reps,
          totalVolumeKg: vol,
        });
      }
    }

    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [workouts, query]);

  if (workouts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-6 py-12 text-center">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">No training history yet</h2>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          Every set you record appears here grouped by day for quick editing.
        </p>
        <button
          type="button"
          onClick={onJumpToLog}
          className="mt-5 h-11 rounded-xl bg-[var(--accent-forge)] px-5 text-sm font-semibold text-[var(--accent-forge-ink)] hover:bg-[var(--accent-forge-hover)]"
        >
          Log first workout
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Search filter */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by exercise or note"
          aria-label="Filter workout history"
          className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-10 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear filter"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-8 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">No entries match “{query}”.</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 text-sm font-medium text-[var(--accent-forge)] hover:underline"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.date} className="space-y-2">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {formatDisplayDate(group.date, locale)}
                </h2>
                <div className="flex items-center gap-3 text-xs text-[var(--ink-muted)] tabular-nums">
                  <span>{formatNumber(group.totalReps, locale)} reps</span>
                  {group.totalVolumeKg > 0 && <span>{formatWeight(group.totalVolumeKg, unit, locale)}</span>}
                </div>
              </div>

              <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {group.entries.map((w) => {
                  const totalReps = w.sets * (w.reps ?? 0);
                  const volumeKg = totalReps * (w.weightKg ?? 0);
                  const confirming = confirmDeleteId === w.id;

                  return (
                    <li key={w.id} className="px-4 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                            {w.exercise}
                          </p>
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
