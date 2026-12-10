import { describe, expect, it } from 'vitest';
import { displayToKg, kgToDisplay } from '@/lib/config';
import { isValidIsoDate, parseWorkoutId, validateWorkoutInput } from '@/lib/validation';

describe('validation', () => {
  it('accepts valid ISO calendar dates and rejects invalid ones', () => {
    expect(isValidIsoDate('2026-12-07')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('12/07/2026')).toBe(false);
  });

  it('normalizes valid workout inputs', () => {
    const res = validateWorkoutInput({
      performedOn: '2026-12-07',
      exercise: '  Kettlebell   Swing  ',
      sets: 3,
      reps: 20,
      weightKg: 12.256,
      durationSec: null,
      notes: '  Crisp hip hinge  ',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({
        performedOn: '2026-12-07',
        exercise: 'Kettlebell Swing',
        sets: 3,
        reps: 20,
        weightKg: 12.26,
        durationSec: null,
        notes: 'Crisp hip hinge',
      });
    }
  });

  it('rejects missing exercise, invalid sets, and negative metrics', () => {
    expect(validateWorkoutInput({ performedOn: '2026-12-07', exercise: '   ', sets: 1 }).ok).toBe(false);
    expect(validateWorkoutInput({ performedOn: '2026-12-07', exercise: 'Jump Rope', sets: 0 }).ok).toBe(
      false,
    );
    expect(
      validateWorkoutInput({ performedOn: '2026-12-07', exercise: 'Jump Rope', sets: 1, reps: -5 }).ok,
    ).toBe(false);
    expect(
      validateWorkoutInput({ performedOn: '2026-12-07', exercise: 'Swing', sets: 1, weightKg: -2 }).ok,
    ).toBe(false);
  });

  it('parses positive integer workout ids strictly', () => {
    expect(parseWorkoutId('42')).toBe(42);
    expect(parseWorkoutId('0')).toBeNull();
    expect(parseWorkoutId('-3')).toBeNull();
    expect(parseWorkoutId('12abc')).toBeNull();
  });

  it('converts weights cleanly between kg and lb', () => {
    expect(kgToDisplay(12, 'kg')).toBe(12);
    expect(kgToDisplay(12, 'lb')).toBeCloseTo(26.5, 1);
    expect(displayToKg(26.455, 'lb')).toBeCloseTo(12, 1);
  });
});
