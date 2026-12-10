import { formatShortDate } from './config';
import type {
  ExerciseRepsPoint,
  PersonalRecord,
  StatsSummary,
  WeeklySessionsPoint,
  WeeklyVolumePoint,
  Workout,
  WorkoutDaily,
} from './types';

function parseIsoUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function toIsoUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Returns the Monday (YYYY-MM-DD) of the ISO week containing `isoDate`. */
export function getWeekStartIso(isoDate: string): string {
  const dt = parseIsoUtc(isoDate);
  const day = dt.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  return toIsoUtc(dt);
}

function addDaysIso(isoDate: string, days: number): string {
  const dt = parseIsoUtc(isoDate);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIsoUtc(dt);
}

function diffDays(laterIso: string, earlierIso: string): number {
  const ms = parseIsoUtc(laterIso).getTime() - parseIsoUtc(earlierIso).getTime();
  return Math.round(ms / (24 * 60 * 60 * 1000));
}

export function computeDayStreaks(
  uniqueDatesDesc: string[],
  todayIso: string,
): { currentDayStreak: number; longestDayStreak: number } {
  if (uniqueDatesDesc.length === 0) {
    return { currentDayStreak: 0, longestDayStreak: 0 };
  }

  const sorted = [...new Set(uniqueDatesDesc)].sort((a, b) => b.localeCompare(a));

  // Longest consecutive-day run across entire history.
  let longest = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (diffDays(sorted[i - 1], sorted[i]) === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  // Active streak counts if the most recent training day is today or yesterday.
  const mostRecent = sorted[0];
  const gapFromToday = diffDays(todayIso, mostRecent);
  let current = 0;
  if (gapFromToday <= 1 && gapFromToday >= 0) {
    current = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (diffDays(sorted[i - 1], sorted[i]) === 1) {
        current += 1;
      } else {
        break;
      }
    }
  }

  return { currentDayStreak: current, longestDayStreak: longest };
}

export function computeStatsSummary(
  workouts: Workout[],
  dailyRollups: WorkoutDaily[],
  todayIso: string,
  locale = 'en-US',
  weekCount = 8,
): StatsSummary {
  const currentWeekStart = getWeekStartIso(todayIso);

  // Build trailing week buckets (oldest -> newest).
  const weekStarts: string[] = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    weekStarts.push(addDaysIso(currentWeekStart, -i * 7));
  }

  const weeklyVolumeMap = new Map<string, WeeklyVolumePoint>();
  const weeklySessionDates = new Map<string, Set<string>>();
  const weeklyEntryCounts = new Map<string, number>();

  for (const ws of weekStarts) {
    weeklyVolumeMap.set(ws, {
      weekStart: ws,
      label: formatShortDate(ws, locale),
      volumeKg: 0,
      totalReps: 0,
    });
    weeklySessionDates.set(ws, new Set<string>());
    weeklyEntryCounts.set(ws, 0);
  }

  const allDates = new Set<string>();
  const exerciseMap = new Map<string, ExerciseRepsPoint>();
  const prMap = new Map<string, PersonalRecord>();

  for (const w of workouts) {
    allDates.add(w.performedOn);
    const ws = getWeekStartIso(w.performedOn);
    if (weeklySessionDates.has(ws)) {
      weeklySessionDates.get(ws)?.add(w.performedOn);
      weeklyEntryCounts.set(ws, (weeklyEntryCounts.get(ws) ?? 0) + 1);
    }

    const entryReps = w.sets * (w.reps ?? 0);
    const entryVolume = Math.round(entryReps * (w.weightKg ?? 0) * 100) / 100;

    // Exercise breakdown
    const exKey = w.exercise.trim().toLowerCase();
    const existingEx = exerciseMap.get(exKey);
    if (existingEx) {
      existingEx.totalReps += entryReps;
      existingEx.volumeKg = Math.round((existingEx.volumeKg + entryVolume) * 100) / 100;
      existingEx.entries += 1;
    } else {
      exerciseMap.set(exKey, {
        exercise: w.exercise,
        totalReps: entryReps,
        volumeKg: entryVolume,
        entries: 1,
      });
    }

    // Personal records per exercise
    const existingPr = prMap.get(exKey);
    if (!existingPr) {
      prMap.set(exKey, {
        exercise: w.exercise,
        maxRepsInEntry: entryReps > 0 ? entryReps : null,
        maxWeightKg: w.weightKg !== null && w.weightKg > 0 ? w.weightKg : null,
        maxVolumeKg: entryVolume > 0 ? entryVolume : null,
        maxDurationSec: w.durationSec !== null && w.durationSec > 0 ? w.durationSec : null,
        bestDate: w.performedOn,
        totalEntries: 1,
      });
    } else {
      existingPr.totalEntries += 1;
      let improved = false;
      if (entryReps > 0 && (existingPr.maxRepsInEntry === null || entryReps > existingPr.maxRepsInEntry)) {
        existingPr.maxRepsInEntry = entryReps;
        improved = true;
      }
      if (
        w.weightKg !== null &&
        w.weightKg > 0 &&
        (existingPr.maxWeightKg === null || w.weightKg > existingPr.maxWeightKg)
      ) {
        existingPr.maxWeightKg = w.weightKg;
        improved = true;
      }
      if (entryVolume > 0 && (existingPr.maxVolumeKg === null || entryVolume > existingPr.maxVolumeKg)) {
        existingPr.maxVolumeKg = entryVolume;
        improved = true;
      }
      if (
        w.durationSec !== null &&
        w.durationSec > 0 &&
        (existingPr.maxDurationSec === null || w.durationSec > existingPr.maxDurationSec)
      ) {
        existingPr.maxDurationSec = w.durationSec;
        improved = true;
      }
      if (improved && w.performedOn > existingPr.bestDate) {
        existingPr.bestDate = w.performedOn;
      }
    }
  }

  // Use dailyRollups (from public.workout_daily) as canonical source for weekly volume & reps.
  for (const row of dailyRollups) {
    const ws = getWeekStartIso(row.performedOn);
    const bucket = weeklyVolumeMap.get(ws);
    if (bucket) {
      bucket.volumeKg = Math.round((bucket.volumeKg + row.volumeKg) * 100) / 100;
      bucket.totalReps += row.totalReps;
    }
  }

  const weeklyVolume = weekStarts.map(
    (ws) =>
      weeklyVolumeMap.get(ws) ?? {
        weekStart: ws,
        label: formatShortDate(ws, locale),
        volumeKg: 0,
        totalReps: 0,
      },
  );
  const weeklySessions: WeeklySessionsPoint[] = weekStarts.map((ws) => ({
    weekStart: ws,
    label: formatShortDate(ws, locale),
    sessions: weeklySessionDates.get(ws)?.size ?? 0,
    entries: weeklyEntryCounts.get(ws) ?? 0,
  }));

  const currentVolumeBucket = weeklyVolumeMap.get(currentWeekStart);
  const sessionsThisWeek = weeklySessionDates.get(currentWeekStart)?.size ?? 0;

  const { currentDayStreak, longestDayStreak } = computeDayStreaks(Array.from(allDates), todayIso);

  const repsByExercise = Array.from(exerciseMap.values())
    .sort((a, b) => b.totalReps - a.totalReps || b.volumeKg - a.volumeKg)
    .slice(0, 8);

  const personalRecords = Array.from(prMap.values()).sort(
    (a, b) =>
      (b.maxVolumeKg ?? 0) - (a.maxVolumeKg ?? 0) ||
      (b.maxRepsInEntry ?? 0) - (a.maxRepsInEntry ?? 0) ||
      a.exercise.localeCompare(b.exercise),
  );

  return {
    totalEntries: workouts.length,
    totalActiveDays: allDates.size,
    sessionsThisWeek,
    volumeThisWeekKg: currentVolumeBucket?.volumeKg ?? 0,
    repsThisWeek: currentVolumeBucket?.totalReps ?? 0,
    currentDayStreak,
    longestDayStreak,
    weeklyVolume,
    weeklySessions,
    repsByExercise,
    personalRecords,
  };
}
