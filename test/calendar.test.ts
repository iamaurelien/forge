import { describe, expect, it } from 'vitest';
import { buildCalendarMonth, getLoggedDateSet, shiftMonth } from '@/lib/calendar';
import type { Workout } from '@/lib/types';

function workout(on: string): Workout {
  return {
    id: 1,
    performedOn: on,
    exercise: 'Test',
    sets: 3,
    reps: 10,
    weightKg: null,
    durationSec: null,
    notes: null,
    createdAt: `${on}T12:00:00Z`,
  };
}

describe('calendar helpers (v0.1)', () => {
  it('marks only days with at least one logged workout', () => {
    const logged = getLoggedDateSet([workout('2026-12-07'), workout('2026-12-07'), workout('2026-12-10')]);
    const month = buildCalendarMonth(2026, 12, logged, '2026-12-10');

    expect(month.days).toHaveLength(31);
    expect(month.days.filter((d) => d.isLogged).map((d) => d.date)).toEqual(['2026-12-07', '2026-12-10']);
    expect(month.days.find((d) => d.date === '2026-12-10')?.isToday).toBe(true);
    expect(month.days.find((d) => d.date === '2026-12-08')?.isLogged).toBe(false);
  });

  it('aligns December 2026 (starts on a Tuesday) Monday-first', () => {
    const month = buildCalendarMonth(2026, 12, new Set(), '2026-12-10');
    expect(month.leadingBlanks).toBe(1);
    expect(month.days[0]?.date).toBe('2026-12-01');
  });

  it('shifts months across year boundaries', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});
