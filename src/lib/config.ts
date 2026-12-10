import type { PublicAppConfig, WeightUnit } from './types';

export const APP_VERSION = '0.1.0';
export const KG_TO_LB = 2.20462262185;

export function getPublicConfig(): PublicAppConfig {
  const rawUnit = process.env.NEXT_PUBLIC_DEFAULT_UNITS?.toLowerCase();
  const defaultUnit: WeightUnit = rawUnit === 'lb' ? 'lb' : 'kg';
  const rawGoal = Number.parseInt(process.env.NEXT_PUBLIC_DEFAULT_WEEKLY_GOAL ?? '4', 10);
  const defaultWeeklyGoal = Number.isFinite(rawGoal) && rawGoal >= 1 && rawGoal <= 7 ? rawGoal : 4;

  return {
    appName: process.env.NEXT_PUBLIC_APP_NAME?.trim() || 'Forge',
    locale: process.env.NEXT_PUBLIC_LOCALE?.trim() || 'en-US',
    timeZone: process.env.NEXT_PUBLIC_TIME_ZONE?.trim() || 'UTC',
    defaultUnit,
    defaultWeeklyGoal,
    version: APP_VERSION,
  };
}

export function isDemoMode(): boolean {
  const val = process.env.DEMO_MODE?.trim().toLowerCase();
  return val === '1' || val === 'true';
}

export function isMockEmpty(): boolean {
  const val = process.env.MOCK_EMPTY?.trim().toLowerCase();
  return val === '1' || val === 'true';
}

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  const value = unit === 'lb' ? kg * KG_TO_LB : kg;
  return Math.round(value * 10) / 10;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  const kg = unit === 'lb' ? value / KG_TO_LB : value;
  return Math.round(kg * 100) / 100;
}

export function formatWeight(kg: number, unit: WeightUnit, locale = 'en-US'): string {
  const converted = kgToDisplay(kg, unit);
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: converted % 1 === 0 ? 0 : 1,
  }).format(converted);
  return `${formatted} ${unit}`;
}

export function formatNumber(value: number, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(value));
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}

export function getTodayIsoDate(timeZone = 'UTC', now: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fall back to UTC ISO date if an invalid IANA time zone is configured.
  }
  return now.toISOString().slice(0, 10);
}

export function formatDisplayDate(isoDate: string, locale = 'en-US'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(utcDate);
  } catch {
    return isoDate;
  }
}

export function formatShortDate(isoDate: string, locale = 'en-US'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(utcDate);
  } catch {
    return isoDate.slice(5);
  }
}
