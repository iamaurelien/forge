import type { Workout } from './types';

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  isLogged: boolean;
  isToday: boolean;
}

export type CalendarCell = { kind: 'blank'; id: string } | { kind: 'day'; day: CalendarDay };

export interface CalendarMonth {
  year: number;
  month: number; // 1-12
  days: CalendarDay[];
  /** Blank cells before day 1, Monday-first week. */
  leadingBlanks: number;
  /** Full grid cells (blanks first, then days), Monday-first. */
  cells: CalendarCell[];
}

export function getLoggedDateSet(workouts: Pick<Workout, 'performedOn'>[]): Set<string> {
  return new Set(workouts.map((w) => w.performedOn));
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function buildCalendarMonth(
  year: number,
  month: number,
  loggedDates: ReadonlySet<string>,
  todayIso: string,
): CalendarMonth {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0 = Sunday
  const leadingBlanks = (firstWeekday + 6) % 7; // Monday first

  const days: CalendarDay[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const date = toIsoDate(year, month, day);
    days.push({
      date,
      dayOfMonth: day,
      isLogged: loggedDates.has(date),
      isToday: date === todayIso,
    });
  }
  const cells: CalendarCell[] = [
    ...Array.from({ length: leadingBlanks }, (_, i) => ({
      kind: 'blank' as const,
      id: `blank-${toIsoDate(year, month, 1)}-${i}`,
    })),
    ...days.map((day) => ({ kind: 'day' as const, day })),
  ];
  return { year, month, days, leadingBlanks, cells };
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function parseIsoMonth(isoDate: string): { year: number; month: number } {
  const [y, m] = isoDate.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) {
    const now = new Date();
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  }
  return { year: y, month: m };
}

/** Weekday labels (Mon-Sun) for a locale, derived from a known Monday. */
export function getWeekdayLabels(locale: string): string[] {
  const monday = new Date(Date.UTC(2024, 0, 1, 12)); // 2024-01-01 was a Monday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getTime() + i * 86_400_000);
    try {
      return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(d);
    } catch {
      return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i] ?? '';
    }
  });
}

export function formatMonthTitle(year: number, month: number, locale: string): string {
  const d = new Date(Date.UTC(year, month - 1, 15, 12));
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
  } catch {
    return `${year}-${String(month).padStart(2, '0')}`;
  }
}
