import { describe, expect, it } from 'vitest';
import { computeDayStreaks, computeStatsSummary, getWeekStartIso } from '@/lib/stats';
import type { Workout, WorkoutDaily } from '@/lib/types';

describe('stats analytics', () => {
  it('computes Monday-start ISO week boundaries', () => {
    expect(getWeekStartIso('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(getWeekStartIso('2026-12-09')).toBe('2026-12-07'); // Wednesday
    expect(getWeekStartIso('2026-12-13')).toBe('2026-12-07'); // Sunday
  });

  it('computes active and longest day streaks accurately', () => {
    const res = computeDayStreaks(
      ['2026-12-07', '2026-12-06', '2026-12-05', '2026-11-20', '2026-11-19', '2026-11-18', '2026-11-17'],
      '2026-12-07',
    );
    expect(res.currentDayStreak).toBe(3);
    expect(res.longestDayStreak).toBe(4);

    // Gap of 2 days breaks the active streak
    const broken = computeDayStreaks(['2026-12-04', '2026-12-03'], '2026-12-07');
    expect(broken.currentDayStreak).toBe(0);
    expect(broken.longestDayStreak).toBe(2);
  });

  it('aggregates weekly volume, sessions, reps by exercise, and PRs', () => {
    const workouts: Workout[] = [
      {
        id: 1,
        performedOn: '2026-12-07',
        exercise: 'Jump Rope',
        sets: 2,
        reps: 50,
        weightKg: null,
        durationSec: 180,
        notes: null,
        createdAt: '2026-12-07T10:00:00Z',
      },
      {
        id: 2,
        performedOn: '2026-12-07',
        exercise: 'Kettlebell Swing',
        sets: 3,
        reps: 20,
        weightKg: 12,
        durationSec: null,
        notes: null,
        createdAt: '2026-12-07T10:15:00Z',
      },
      {
        id: 3,
        performedOn: '2026-12-06',
        exercise: 'Kettlebell Swing',
        sets: 2,
        reps: 15,
        weightKg: 12,
        durationSec: null,
        notes: null,
        createdAt: '2026-12-06T10:00:00Z',
      },
    ];

    const daily: WorkoutDaily[] = [
      { performedOn: '2026-12-07', exercise: 'Jump Rope', totalReps: 100, volumeKg: 0 },
      { performedOn: '2026-12-07', exercise: 'Kettlebell Swing', totalReps: 60, volumeKg: 720 },
      { performedOn: '2026-12-06', exercise: 'Kettlebell Swing', totalReps: 30, volumeKg: 360 },
    ];

    const stats = computeStatsSummary(workouts, daily, '2026-12-07', 'en-US', 4);

    expect(stats.totalEntries).toBe(3);
    expect(stats.totalActiveDays).toBe(2);
    expect(stats.sessionsThisWeek).toBe(1);
    expect(stats.volumeThisWeekKg).toBe(720);
    expect(stats.repsThisWeek).toBe(160);
    expect(stats.currentDayStreak).toBe(2);
    expect(stats.weeklyVolume).toHaveLength(4);
    expect(stats.weeklySessions).toHaveLength(4);

    const swingPr = stats.personalRecords.find((p) => p.exercise === 'Kettlebell Swing');
    expect(swingPr?.maxRepsInEntry).toBe(60);
    expect(swingPr?.maxWeightKg).toBe(12);
    expect(swingPr?.maxVolumeKg).toBe(720);

    const ropePr = stats.personalRecords.find((p) => p.exercise === 'Jump Rope');
    expect(ropePr?.maxDurationSec).toBe(180);
  });

  it('handles an empty workout history cleanly', () => {
    const stats = computeStatsSummary([], [], '2026-12-07', 'en-US', 8);
    expect(stats.totalEntries).toBe(0);
    expect(stats.currentDayStreak).toBe(0);
    expect(stats.weeklyVolume).toHaveLength(8);
    expect(stats.personalRecords).toEqual([]);
  });
});
