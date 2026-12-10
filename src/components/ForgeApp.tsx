'use client';

import { BarChart3, CalendarCheck, CalendarDays, Dumbbell, RefreshCw, Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTodayIsoDate } from '@/lib/config';
import type {
  PublicAppConfig,
  RecentExercise,
  StatsSummary,
  UserPreferences,
  Workout,
  WorkoutInput,
} from '@/lib/types';
import { CalendarTab } from './CalendarTab';
import { EditWorkoutModal } from './EditWorkoutModal';
import { HistoryTab } from './HistoryTab';
import { SettingsTab } from './SettingsTab';
import { SignInGate } from './SignInGate';
import { StatsTab } from './StatsTab';
import { TodayTab } from './TodayTab';

type TabId = 'today' | 'calendar' | 'history' | 'stats' | 'settings';

const PREFS_STORAGE_KEY = 'forge:preferences:v1';

interface ForgeAppProps {
  config: PublicAppConfig;
}

export function ForgeApp({ config }: ForgeAppProps) {
  const [activeTab, setActiveTab] = useState<TabId>('calendar');
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [mode, setMode] = useState<'neon' | 'demo'>('neon');

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [recentExercises, setRecentExercises] = useState<RecentExercise[]>([]);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>({
    unit: config.defaultUnit,
    weeklyGoal: config.defaultWeeklyGoal,
  });

  const todayIso = useMemo(() => getTodayIsoDate(config.timeZone), [config.timeZone]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<UserPreferences>;
      setPreferences({
        unit: parsed.unit === 'lb' ? 'lb' : 'kg',
        weeklyGoal:
          typeof parsed.weeklyGoal === 'number' && parsed.weeklyGoal >= 1 && parsed.weeklyGoal <= 7
            ? parsed.weeklyGoal
            : config.defaultWeeklyGoal,
      });
    } catch {
      // Ignore invalid localStorage values.
    }
  }, [config.defaultWeeklyGoal]);

  function handleUpdatePreferences(next: UserPreferences) {
    setPreferences(next);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors.
    }
  }

  function showToast(message: string) {
    setToast(message);
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [workoutsRes, statsRes] = await Promise.all([
        fetch('/api/workouts', { cache: 'no-store' }),
        fetch('/api/stats', { cache: 'no-store' }),
      ]);

      if (workoutsRes.status === 401 || statsRes.status === 401) {
        setAuthenticated(false);
        setAuthRequired(true);
        return;
      }

      const workoutsPayload = (await workoutsRes.json()) as {
        workouts?: Workout[];
        recentExercises?: RecentExercise[];
        error?: string;
      };
      const statsPayload = (await statsRes.json()) as {
        stats?: StatsSummary;
        error?: string;
      };

      if (!workoutsRes.ok) {
        throw new Error(workoutsPayload.error || 'Could not load workouts.');
      }
      if (!statsRes.ok) {
        throw new Error(statsPayload.error || 'Could not load stats.');
      }

      setWorkouts(workoutsPayload.workouts ?? []);
      setRecentExercises(workoutsPayload.recentExercises ?? []);
      setStats(statsPayload.stats ?? null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load training data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const checkSessionAndLoad = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = (await res.json()) as {
        authenticated: boolean;
        authRequired: boolean;
        mode: 'neon' | 'demo';
      };
      setAuthenticated(data.authenticated);
      setAuthRequired(data.authRequired);
      setMode(data.mode);
      setAuthChecked(true);
      if (data.authenticated) {
        await fetchAllData();
      } else {
        setLoading(false);
      }
    } catch {
      setAuthChecked(true);
      setLoadError('Could not reach Forge API.');
      setLoading(false);
    }
  }, [fetchAllData]);

  useEffect(() => {
    void checkSessionAndLoad();
  }, [checkSessionAndLoad]);

  async function handleCreateWorkout(input: WorkoutInput) {
    const res = await fetch('/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const payload = (await res.json()) as { workout?: Workout; error?: string };
    if (res.status === 401) {
      setAuthenticated(false);
      throw new Error('Session expired. Sign in again.');
    }
    if (!res.ok) {
      throw new Error(payload.error || 'Could not log workout.');
    }
    await fetchAllData();
    showToast('Workout logged');
  }

  async function handleUpdateWorkout(id: number, input: WorkoutInput) {
    const res = await fetch(`/api/workouts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const payload = (await res.json()) as { workout?: Workout; error?: string };
    if (res.status === 401) {
      setAuthenticated(false);
      throw new Error('Session expired. Sign in again.');
    }
    if (!res.ok) {
      throw new Error(payload.error || 'Could not update workout.');
    }
    await fetchAllData();
    showToast('Changes saved');
  }

  async function handleDeleteWorkout(id: number) {
    const res = await fetch(`/api/workouts/${id}`, { method: 'DELETE' });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      setLoadError(payload.error || 'Could not delete workout.');
      return;
    }
    await fetchAllData();
    showToast('Entry deleted');
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
    setWorkouts([]);
    setRecentExercises([]);
    setStats(null);
  }

  if (!authChecked) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-lg items-center justify-center px-5">
        <p className="text-sm text-[var(--ink-muted)]">Loading {config.appName}...</p>
      </main>
    );
  }

  if (authRequired && !authenticated) {
    return (
      <SignInGate
        appName={config.appName}
        onAuthenticated={() => {
          setAuthenticated(true);
          void fetchAllData();
        }}
      />
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof Dumbbell }> = [
    { id: 'today', label: 'Today', icon: Dumbbell },
    { id: 'calendar', label: 'Calendar', icon: CalendarCheck },
    { id: 'history', label: 'History', icon: CalendarDays },
    { id: 'stats', label: 'Stats', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-lg flex-col">
      {/* Top header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-4 py-3.5 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-3 w-3 rounded-[3px] bg-[var(--accent-forge)]"
              aria-hidden="true"
            />
            <h1 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
              {config.appName}
            </h1>
            {mode === 'demo' && (
              <span className="rounded-md border border-[var(--accent-forge)]/40 bg-[var(--accent-forge)]/10 px-2 py-0.5 text-xs font-medium text-[var(--accent-forge)]">
                Demo
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label="Refresh workouts"
            onClick={() => void fetchAllData()}
            disabled={loading}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-4 pt-5 pb-28">
        {loadError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void fetchAllData()}
              className="shrink-0 rounded-lg bg-red-500/20 px-2.5 py-1 text-xs font-semibold text-red-100 hover:bg-red-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'today' && (
          <TodayTab
            todayIso={todayIso}
            locale={config.locale}
            unit={preferences.unit}
            workouts={workouts}
            recentExercises={recentExercises}
            onCreate={handleCreateWorkout}
            onEdit={(w) => setEditingWorkout(w)}
            onDelete={handleDeleteWorkout}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarTab
            locale={config.locale}
            unit={preferences.unit}
            workouts={workouts}
            todayIso={todayIso}
            onJumpToLog={() => setActiveTab('today')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            locale={config.locale}
            unit={preferences.unit}
            workouts={workouts}
            onEdit={(w) => setEditingWorkout(w)}
            onDelete={handleDeleteWorkout}
            onJumpToLog={() => setActiveTab('today')}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab
            stats={stats}
            unit={preferences.unit}
            weeklyGoal={preferences.weeklyGoal}
            locale={config.locale}
            onJumpToLog={() => setActiveTab('today')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            config={config}
            preferences={preferences}
            mode={mode}
            authRequired={authRequired}
            onUpdatePreferences={handleUpdatePreferences}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Toast confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Bottom navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[var(--accent-forge)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <EditWorkoutModal
        workout={editingWorkout}
        unit={preferences.unit}
        onClose={() => setEditingWorkout(null)}
        onSave={handleUpdateWorkout}
      />
    </div>
  );
}
