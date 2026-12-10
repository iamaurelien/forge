export type WeightUnit = 'kg' | 'lb';

export interface Workout {
  id: number;
  performedOn: string; // YYYY-MM-DD
  exercise: string;
  sets: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  notes: string | null;
  createdAt: string;
}

export interface WorkoutInput {
  performedOn: string;
  exercise: string;
  sets: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  notes: string | null;
}

export interface WorkoutDaily {
  performedOn: string;
  exercise: string;
  totalReps: number;
  volumeKg: number;
}

export interface RecentExercise {
  exercise: string;
  lastPerformedOn: string;
  lastSets: number;
  lastReps: number | null;
  lastWeightKg: number | null;
  lastDurationSec: number | null;
  sessionCount: number;
}

export interface WeeklyVolumePoint {
  weekStart: string; // YYYY-MM-DD (Monday)
  label: string;
  volumeKg: number;
  totalReps: number;
}

export interface WeeklySessionsPoint {
  weekStart: string; // YYYY-MM-DD (Monday)
  label: string;
  sessions: number;
  entries: number;
}

export interface ExerciseRepsPoint {
  exercise: string;
  totalReps: number;
  volumeKg: number;
  entries: number;
}

export interface PersonalRecord {
  exercise: string;
  maxRepsInEntry: number | null;
  maxWeightKg: number | null;
  maxVolumeKg: number | null;
  maxDurationSec: number | null;
  bestDate: string;
  totalEntries: number;
}

export interface StatsSummary {
  totalEntries: number;
  totalActiveDays: number;
  sessionsThisWeek: number;
  volumeThisWeekKg: number;
  repsThisWeek: number;
  currentDayStreak: number;
  longestDayStreak: number;
  weeklyVolume: WeeklyVolumePoint[];
  weeklySessions: WeeklySessionsPoint[];
  repsByExercise: ExerciseRepsPoint[];
  personalRecords: PersonalRecord[];
}

export interface PublicAppConfig {
  appName: string;
  locale: string;
  timeZone: string;
  defaultUnit: WeightUnit;
  defaultWeeklyGoal: number;
  version: string;
}

export interface UserPreferences {
  unit: WeightUnit;
  weeklyGoal: number;
}

export interface HealthStatus {
  ok: boolean;
  mode: 'neon' | 'demo';
  authRequired: boolean;
}
