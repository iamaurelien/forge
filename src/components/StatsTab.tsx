'use client';

import { Award, Flame } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate, formatDuration, formatNumber, formatWeight, kgToDisplay } from '@/lib/config';
import type { StatsSummary, WeightUnit } from '@/lib/types';

interface StatsTabProps {
  stats: StatsSummary | null;
  unit: WeightUnit;
  weeklyGoal: number;
  locale: string;
  onJumpToLog: () => void;
}

export function StatsTab({ stats, unit, weeklyGoal, locale, onJumpToLog }: StatsTabProps) {
  if (!stats || stats.totalEntries === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-6 py-12 text-center">
        <h2 className="text-base font-semibold text-[var(--ink-primary)]">No stats yet</h2>
        <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
          Log your first workout to track weekly volume, streaks, and personal records.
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

  const goalPercent = Math.min(100, Math.round((stats.sessionsThisWeek / Math.max(weeklyGoal, 1)) * 100));

  const volumeData = stats.weeklyVolume.map((point) => ({
    label: point.label,
    volume: kgToDisplay(point.volumeKg, unit),
    reps: point.totalReps,
  }));

  const repsData = stats.repsByExercise.map((item) => ({
    exercise: item.exercise.length > 18 ? `${item.exercise.slice(0, 17)}…` : item.exercise,
    fullName: item.exercise,
    reps: item.totalReps,
  }));

  return (
    <div className="space-y-5">
      {/* KPI summary grid */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">This week</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
            {stats.sessionsThisWeek}
            <span className="text-sm font-normal text-[var(--ink-muted)]"> / {weeklyGoal}</span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent-forge)] transition-all"
              style={{ width: `${goalPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--ink-muted)]">Active streak</p>
            <Flame className="h-4 w-4 text-[var(--accent-forge)]" />
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
            {stats.currentDayStreak}
            <span className="ml-1 text-sm font-normal text-[var(--ink-muted)]">
              day{stats.currentDayStreak === 1 ? '' : 's'}
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            Best: {stats.longestDayStreak} day{stats.longestDayStreak === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Weekly volume</p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
            {formatWeight(stats.volumeThisWeekKg, unit, locale)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {formatNumber(stats.repsThisWeek, locale)} reps this week
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--ink-muted)]">Training days</p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
            {formatNumber(stats.totalActiveDays, locale)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {formatNumber(stats.totalEntries, locale)} logged entries
          </p>
        </div>
      </section>

      {/* Weekly volume chart */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Weekly volume ({unit})</h2>
          <span className="text-xs text-[var(--ink-muted)]">Last 8 weeks</span>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={volumeData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a323b" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#8e9aa6', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={{ fill: '#8e9aa6', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  backgroundColor: '#1a1f24',
                  border: '1px solid #394450',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f1f3f5',
                }}
                formatter={(value) => [`${formatNumber(Number(value ?? 0), locale)} ${unit}`, 'Volume']}
              />
              <Bar dataKey="volume" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Sessions per week chart */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Sessions per week</h2>
          <span className="text-xs text-[var(--ink-muted)]">Goal: {weeklyGoal}/wk</span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.weeklySessions} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a323b" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#8e9aa6', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#8e9aa6', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  backgroundColor: '#1a1f24',
                  border: '1px solid #394450',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#f1f3f5',
                }}
                formatter={(value) => [Number(value ?? 0), 'Sessions']}
              />
              <ReferenceLine y={weeklyGoal} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity={0.75} />
              <Bar dataKey="sessions" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Reps by exercise */}
      {repsData.length > 0 && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Reps by exercise</h2>
            <span className="text-xs text-[var(--ink-muted)]">All time</span>
          </div>
          <div style={{ height: `${Math.max(160, repsData.length * 36)}px` }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={repsData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a323b" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#8e9aa6', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="exercise"
                  width={120}
                  tick={{ fill: '#c5ced6', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#1a1f24',
                    border: '1px solid #394450',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f1f3f5',
                  }}
                  formatter={(value) => [formatNumber(Number(value ?? 0), locale), 'Total reps']}
                />
                <Bar dataKey="reps" fill="#f59e0b" radius={[0, 6, 6, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Personal records */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Award className="h-4 w-4 text-[var(--accent-forge)]" />
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Personal records</h2>
        </div>

        <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {stats.personalRecords.map((pr) => (
            <li key={pr.exercise} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">{pr.exercise}</p>
                <span className="shrink-0 text-xs text-[var(--ink-muted)] tabular-nums">
                  {formatDisplayDate(pr.bestDate, locale)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs text-[var(--ink-secondary)] tabular-nums">
                {pr.maxRepsInEntry !== null && (
                  <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
                    Best reps: {formatNumber(pr.maxRepsInEntry, locale)}
                  </span>
                )}
                {pr.maxWeightKg !== null && (
                  <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--accent-forge)]">
                    Max weight: {formatWeight(pr.maxWeightKg, unit, locale)}
                  </span>
                )}
                {pr.maxVolumeKg !== null && (
                  <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
                    Best volume: {formatWeight(pr.maxVolumeKg, unit, locale)}
                  </span>
                )}
                {pr.maxDurationSec !== null && (
                  <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5">
                    Longest: {formatDuration(pr.maxDurationSec)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
