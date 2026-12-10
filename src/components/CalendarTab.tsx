'use client';

import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildCalendarMonth,
  formatMonthTitle,
  getLoggedDateSet,
  getWeekdayLabels,
  parseIsoMonth,
  shiftMonth,
} from '@/lib/calendar';
import { formatDisplayDate, formatDuration, formatNumber, formatWeight } from '@/lib/config';
import type { WeightUnit, Workout } from '@/lib/types';

interface CalendarTabProps {
  locale: string;
  unit: WeightUnit;
  workouts: Workout[];
  todayIso: string;
  onJumpToLog: () => void;
}

export function CalendarTab({ locale, unit, workouts, todayIso, onJumpToLog }: CalendarTabProps) {
  const initial = useMemo(() => parseIsoMonth(todayIso), [todayIso]);
  const [cursor, setCursor] = useState(initial);
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const loggedDates = useMemo(() => getLoggedDateSet(workouts), [workouts]);
  const month = useMemo(
    () => buildCalendarMonth(cursor.year, cursor.month, loggedDates, todayIso),
    [cursor, loggedDates, todayIso],
  );
  const weekdayLabels = useMemo(() => getWeekdayLabels(locale), [locale]);

  const selectedWorkouts = useMemo(
    () => workouts.filter((w) => w.performedOn === selectedDate),
    [workouts, selectedDate],
  );
  const activeDaysThisMonth = month.days.filter((d) => d.isLogged).length;
  const isCurrentMonth = cursor.year === initial.year && cursor.month === initial.month;

  function move(delta: number) {
    setCursor((c) => shiftMonth(c.year, c.month, delta));
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-4 pb-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => move(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              {formatMonthTitle(cursor.year, cursor.month, locale)}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {formatNumber(activeDaysThisMonth, locale)} active day{activeDaysThisMonth === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => move(1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center" aria-hidden="true">
          {weekdayLabels.map((label) => (
            <span
              key={label}
              className="py-1 text-[11px] font-semibold tracking-wide text-[var(--ink-muted)] uppercase"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {month.cells.map((cell) => {
            if (cell.kind === 'blank') return <span key={cell.id} />;
            const day = cell.day;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                aria-pressed={selectedDate === day.date}
                aria-label={
                  day.isLogged
                    ? `${formatDisplayDate(day.date, locale)} — workout logged`
                    : formatDisplayDate(day.date, locale)
                }
                className={[
                  'relative flex h-11 flex-col items-center justify-center rounded-xl text-sm transition-colors',
                  day.isLogged
                    ? 'bg-[var(--accent-forge)] font-bold text-[var(--accent-forge-ink)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)]',
                  day.isToday && !day.isLogged ? 'ring-2 ring-[var(--accent-forge)] ring-inset' : '',
                  day.isToday && day.isLogged ? 'ring-2 ring-white/70 ring-inset' : '',
                  selectedDate === day.date ? 'outline-2 outline-offset-1 outline-white/60' : '',
                ].join(' ')}
              >
                <span className="tabular-nums leading-none">{day.dayOfMonth}</span>
                {day.isLogged ? (
                  <Check className="mt-0.5 h-3 w-3 leading-none" strokeWidth={3.5} aria-hidden="true" />
                ) : (
                  <span className="mt-0.5 h-3" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-2 px-1 text-xs text-[var(--ink-muted)]">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-forge)] text-[var(--accent-forge-ink)]">
            <Check className="h-3 w-3" strokeWidth={3.5} />
          </span>
          <span>Workout logged</span>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                setCursor(initial);
                setSelectedDate(todayIso);
              }}
              className="ml-auto font-semibold text-[var(--accent-forge)] hover:underline"
            >
              Back to today
            </button>
          )}
        </div>
      </section>

      <section aria-live="polite" className="space-y-2">
        <h3 className="px-1 text-sm font-semibold text-[var(--ink-primary)]">
          {formatDisplayDate(selectedDate, locale)}
          {selectedDate === todayIso ? ' · Today' : ''}
        </h3>
        {selectedWorkouts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-5 py-8 text-center">
            <p className="text-sm text-[var(--ink-muted)]">No workout logged this day.</p>
            <button
              type="button"
              onClick={onJumpToLog}
              className="mt-4 h-11 rounded-xl bg-[var(--accent-forge)] px-5 text-sm font-semibold text-[var(--accent-forge-ink)] hover:bg-[var(--accent-forge-hover)]"
            >
              Log a workout
            </button>
          </div>
        ) : (
          selectedWorkouts.map((w) => (
            <article
              key={w.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-sm font-semibold text-[var(--ink-primary)]">{w.exercise}</h4>
                <span className="tabular-nums shrink-0 text-sm text-[var(--ink-secondary)]">
                  {w.sets}×{w.reps ?? '—'}
                  {w.weightKg != null ? ` · ${formatWeight(w.weightKg, unit, locale)}` : ''}
                  {w.durationSec != null ? ` · ${formatDuration(w.durationSec)}` : ''}
                </span>
              </div>
              {w.notes && <p className="mt-1 text-xs text-[var(--ink-muted)]">{w.notes}</p>}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
